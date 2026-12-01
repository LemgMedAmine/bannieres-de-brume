"use strict";
class Game {
  constructor(options={}) {
    this.training=options.training===true;this.scenario=options.scenario?ScenarioSettings.read(options.scenario):null;this.autoAI=null;this.adaptiveEnemy=null;
    this.settings={speed:1,damage:1,health:1,sight:1,force:1,separation:1.4,cohesion:1,fatigue:1,timeScale:1,animationSpeed:1.35,weatherIntensity:1};this.visualQuality='auto';
    this.developer=new DeveloperSettings();this.developer.baseline={...this.settings};if(this.developer.enabled)this.developer.applyGlobals(this);
    this.difficulty=this.scenario?.difficulty||options.difficulty||'tactician';this.levelIndex=0;this.roster={infantry:40,archer:30,mage:15,cavalry:15,...options.roster,...this.scenario?.roster};
    this.formation=new Formation();this.units=[];this.projectiles=[];this.effects=[];this.orderMarkers=[];this.selected=new Set();
    this.grid=new SpatialGrid();this.projectileQuery=[];this.splashQuery=[];this.phase='deployment';this.time=0;
    if(this.training){this.developer.enabled=false;for(const s of this.developer.specs)if(s.group==='global')this.settings[s.key.slice(7)]=s.value;}
    this.saved=this.training?{completed:[],wins:0}:this.readSave();this.seed=(options.seed??24681357)>>>0;this.events=[];this.loadLevel(options.levelIndex??0);
  }
  random(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296;}
  param(key,fallback){return this.scenario?.parameters[key]??fallback;}
  readSave() {
    try{const save=JSON.parse(localStorage.getItem('bannieres-save-v1')||'{}');return {completed:Array.isArray(save.completed)?[...new Set(save.completed.filter(id=>Levels.some(l=>l.id===id)))]:[],wins:Number.isFinite(save.wins)?Math.max(0,Math.floor(save.wins)):0};}
    catch{return {completed:[],wins:0};}
  }
  save(){if(this.training)return;try{localStorage.setItem('bannieres-save-v1',JSON.stringify(this.saved));}catch{this.message('Sauvegarde indisponible : stockage navigateur bloqué.');}}
  unitStat(u,key){
    let value=this.developer.get('unit.'+u.type+'.'+key,u.base[key]);
    if(key==='hp')value*=this.settings.health*(u.team?u.difficulty.hp:1)*this.developer.get('team'+u.team+'.health',1);
    if(key==='damage')value*=this.settings.damage*(u.team?u.difficulty.damage:1)*this.developer.get('team'+u.team+'.damage',1);
    if(key==='speed'||key==='sight')value*=this.settings[key]*this.developer.get('team'+u.team+'.'+key,1);
    if(key==='cooldown')value*=this.developer.get('team'+u.team+'.cooldown',1);
    return value;
  }
  castleStat(c,key){
    let value=this.developer.get('castle'+c.team+'.'+key,c.base[key]);
    if(key==='hp')value*=this.settings.health*this.developer.get('team'+c.team+'.health',1);
    if(key==='damage')value*=this.settings.damage*this.developer.get('team'+c.team+'.damage',1);
    return value;
  }
  dragonStat(key){return this.developer.get('dragon.'+key,Config.dragon[key]);}
  applyStatSettings(){
    for(const u of this.units){const ratio=u.hp/Math.max(1,u.maxHp);u.maxHp=this.unitStat(u,'hp');u.hp=u.maxHp*ratio;u.stamina=Math.min(u.stamina,this.unitStat(u,'stamina'));u.maxSpeed=this.unitStat(u,'speed')*this.weather.speed;u.vel.limit(u.maxSpeed);u.thinkTimer=0;u.attackTimer=Math.min(u.attackTimer,this.unitStat(u,'cooldown'));}
    for(const c of this.castles||[]){const ratio=c.hp/Math.max(1,c.maxHp);c.maxHp=this.castleStat(c,'hp');c.hp=c.maxHp*ratio;c.attackTimer=Math.min(c.attackTimer,this.castleStat(c,'cooldown'));}
    if(this.dragon){this.dragon.maxSpeed=this.dragonStat('speed');this.dragon.maxForce=this.dragonStat('force');this.dragon.vel.limit(this.dragon.maxSpeed);}
  }
  get budget(){return Math.max(4000,this.level.budget)+this.saved.completed.reduce((n,id)=>n+(Levels.find(l=>l.id===id)?.reward||0),0);}
  get cost(){return Object.entries(this.roster).reduce((n,[type,count])=>n+Config.units[type].cost*count,0);}
  get armySize(){return Object.values(this.roster).reduce((n,c)=>n+c,0);}
  loadLevel(index) {
    this.levelIndex=Math.max(0,Math.min(Levels.length-1,index));this.level=this.scenario?.level||Levels[this.levelIndex];
    this.scenarioSeed=this.seed;
    this.autoAI=null;if(this.level.challenge&&!this.scenario)this.difficulty='adaptive';
    this.map=new BattleMap(this.level);this.weather=new Weather(this.level.weather);this.castles=[];
    for(const team of [0,1]){const origin=team?this.level.enemy:this.level.spawn,chosen=this.scenario?.level.castles[team],p=this.map.nearestFree(chosen?.x??origin.x+(team?250:-240),chosen?.y??origin.y-480,Config.castle.radius+35),castle=new Castle(p.x,p.y,team,this.difficulty);if(this.level.castleHp){castle.base.hp=this.level.castleHp[team];castle.maxHp=castle.hp=castle.base.hp;}this.castles.push(castle);this.map.structures=this.castles;}
    this.navigation=new Navigation(this.map);
    this.units=[];this.projectiles=[];this.effects=[];this.orderMarkers=[];this.time=0;this.holdTime=0;this.phase='deployment';this.chargeMode=false;this.selected.clear();this.result=null;this.events=[];
    while(this.cost>this.budget){const type=Object.keys(this.roster).reverse().find(t=>this.roster[t]>0);if(!type)break;this.roster[type]--;}
    const spawn=this.map.nearestFree(this.level.spawn.x,this.level.spawn.y);
    this.commander=new Unit(spawn.x,spawn.y,'commander',0,this.difficulty);this.commander.order={x:spawn.x,y:spawn.y,mode:'hold'};this.units.push(this.commander);
    this.syncRoster();this.spawnEnemy();this.applyStatSettings();this.formation.apply(this);this.grid.rebuild(this.units);this.selected.add(this.commander.id);
    this.dragon=new Dragon(this.scenario?.level.dragonSpawn.x??this.map.width*.5,this.scenario?.level.dragonSpawn.y??this.map.height*.5);this.dragon.element=this.level.drake;this.dragonBond='wild';this.dragonHeart=this.spawnDragonHeart();this.applyStatSettings();
    if(this.scenario)ScenarioSettings.configure(this);
    this.adaptiveEnemy=this.level.challenge?new AdaptiveEnemy():null;
    if(this.training||this.level.challenge){for(const [i,u]of this.units.entries()){u.simulationKey=i+3;u.thinkTimer=(u.motionKey%9)*.04;u.yieldSide=u.motionKey%2?1:-1;}this.dragon.simulationKey=205;}
    this.message(this.level.briefing);
    if(this.onLoad)this.onLoad();
  }
  syncRoster() {
    for(const type of Object.keys(this.roster)){
      const current=this.units.filter(u=>u.team===0&&u.type===type&&u.alive),desired=this.roster[type];
      if(current.length>desired){const remove=new Set(current.slice(desired));this.units=this.units.filter(u=>!remove.has(u));for(const u of remove)this.selected.delete(u.id);}
      for(let i=current.length;i<desired;i++){
        const idx=this.units.filter(u=>u.team===0).length-1;
        const pos=this.deploymentSpot(this.level.spawn.x-220+(idx%7)*60,this.level.spawn.y+(Math.floor(idx/7)-1.5)*90,type==='cavalry'?17:11);
        if(!pos){this.roster[type]=i;this.message('La zone ne contient plus de place libre pour cette troupe.');break;}
        const unit=new Unit(pos.x,pos.y,type,0,this.difficulty);unit.order={x:pos.x,y:pos.y,mode:'hold'};this.units.push(unit);
      }
    }
    this.applyStatSettings();const members=this.formation.members(this,'all'),offsets=this.formation.offsets(members.length);
    members.forEach((u,i)=>{if(!u.slot)u.slot=offsets[i];});this.grid.rebuild(this.units);
  }
  deploymentSpot(x,y,radius=16,checkUnits=true){
    const d=this.level.deploy;x=Math.max(d.x+24,Math.min(d.x+d.w-24,x));y=Math.max(d.y+24,Math.min(d.y+d.h-24,y));
    const valid=(px,py)=>this.map.canDeploy(px,py)&&!this.map.isBlocked(px,py,radius+29)&&px>=d.x+radius&&px<=d.x+d.w-radius&&py>=d.y+radius&&py<=d.y+d.h-radius&&(!checkUnits||!this.units.some(u=>u.team===0&&u.alive&&(u.pos.x-px)**2+(u.pos.y-py)**2<Math.max(u.radius+radius+20,(u.radius+radius)*1.65+1)**2));
    if(valid(x,y))return {x,y};
    for(let r=26;r<1200;r+=26)for(let i=0;i<24;i++){const px=x+Math.cos(i*Math.PI/12)*r,py=y+Math.sin(i*Math.PI/12)*r;if(valid(px,py))return {x:px,y:py};}
    return null;
  }
  recruit(type,delta) {
    if(this.phase!=='deployment'||!Object.hasOwn(this.roster,type))return false;
    const next=this.roster[type]+delta;
    if(!Number.isInteger(delta)||next<0||next>Config.maxArmy||this.armySize+delta>Config.maxArmy||this.cost+Config.units[type].cost*delta>this.budget)return false;
    this.roster[type]=next;this.syncRoster();return true;
  }
  spawnEnemy() {
    const pos=this.map.nearestFree(this.level.enemy.x,this.level.enemy.y);
    this.enemyCommander=new Unit(pos.x,pos.y,'commander',1,this.difficulty);this.units.push(this.enemyCommander);
    let index=0;const roster=this.enemyRoster();
    for(const [type,count] of Object.entries(roster))for(let i=0;i<count;i++){
      const p=this.map.nearestFree(pos.x+100+Math.floor(index/9)*47,pos.y+(index%9-4)*46);
      this.units.push(new Unit(p.x,p.y,type,1,this.difficulty));index++;
    }
  }
  enemyRoster(){
    if(this.scenario)return {...this.level.enemyRoster};
    const entries=Object.entries(this.level.enemyRoster),total=entries.reduce((n,[,count])=>n+count,0),roster={};let assigned=0;
    for(const [type,count]of entries){roster[type]=Math.floor(count/total*Config.maxArmy);assigned+=roster[type];}
    for(let i=0;assigned<Config.maxArmy;i++,assigned++)roster[entries[i%entries.length][0]]++;
    return roster;
  }
  spawnDragonHeart(){
    if(this.scenario){const p=this.map.nearestFree(this.level.heart.x,this.level.heart.y,30);return new DragonHeart(p.x,p.y);}
    const d=this.level.deploy;
    for(let i=0;i<32;i++){
      const p=this.map.nearestFree(this.map.width*(.34+this.random()*.24),this.map.height*(.22+this.random()*.56),30);
      if(p.x>=d.x&&p.x<=d.x+d.w&&p.y>=d.y&&p.y<=d.y+d.h)continue;
      if(!this.map.isBlocked(p.x,p.y,30)&&this.navigation.findPath(this.commander.pos,p).length)return new DragonHeart(p.x,p.y);
    }
    // Repli garanti sur un chemin praticable de la carte, hors du camp si possible.
    const route=this.navigation.findPath(this.commander.pos,this.enemyCommander.pos),p=route[Math.floor(route.length*.4)]||this.level.spawn;
    const free=this.map.nearestFree(p.x,p.y,30);return new DragonHeart(free.x,free.y);
  }
  collectDragonHeart(){
    if(this.phase!=='battle'||!this.dragonHeart.alive)return false;
    const heart=this.dragonHeart;
    if(!this.units.some(u=>u.alive&&u.team===0&&(u.pos.x-heart.pos.x)**2+(u.pos.y-heart.pos.y)**2<=(u.radius+this.dragonStat('pickupRadius'))**2))return false;
    heart.alive=false;this.dragonBond='ready';this.dragon.bind();
    for(const p of this.projectiles)if(p instanceof DragonFireball&&!p.empowered)p.alive=false;
    this.effect(heart.pos.x,heart.pos.y,'cast',0);this.message('Cœur du dragon récupéré ! Visez le terrain avec la souris et appuyez sur R : un seul feu géant par bataille.');return true;
  }
  dragonFire(x,y){
    if(this.phase!=='battle'||this.dragonBond!=='ready'||!this.dragon.alive)return false;
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>this.map.width||y>this.map.height){this.message('Visez un point sur la carte pour lancer le feu du dragon.');return false;}
    this.dragonBond='spent';this.dragon.commandFire(x,y,this);this.mark(x,y,true,'fire');
    this.message('Feu du dragon ! La boule de feu géante frappe la zone visée. Pouvoir consommé pour cette bataille.');return true;
  }
  start() {
    if(this.phase!=='deployment')return false;
    if(this.armySize===0){this.message('Recrutez au moins une troupe.');return false;}
    this.phase='battle';for(const u of this.units)if(u.followFormation){u.pathTimer=0;u.routeGoal.set(-10000,-10000);}this.message('Bannières levées. Cliquez sur le terrain pour donner une destination.');return true;
  }
  pause(){if(this.phase==='battle')this.phase='paused';else if(this.phase==='paused')this.phase='battle';}
  command(x,y,mode='move') {
    if(!Number.isFinite(x+y)||x<0||y<0||x>this.map.width||y>this.map.height){this.message('Choisissez un emplacement sur le terrain.');return false;}
    if(!['deployment','battle','paused'].includes(this.phase))return false;
    let units=this.units.filter(u=>this.selected.has(u.id)&&u.team===0&&u.alive);
    if(!units.length&&this.commander.alive){this.select('commander');units=[this.commander];}
    if(!units.length)return false;
    const cx=units.reduce((n,u)=>n+u.pos.x,0)/units.length,cy=units.reduce((n,u)=>n+u.pos.y,0)/units.length;
    const destinations=units.map(u=>({u,x:x+u.pos.x-cx,y:y+u.pos.y-cy}));
    if(this.phase==='deployment'){
      if(!this.canPlace(destinations)){this.mark(x,y,false);this.message('Placement refusé : restez dans la zone alliée, hors des obstacles et des autres troupes.');return false;}
      for(const p of destinations){p.u.pos.set(p.x,p.y);p.u.previousPos.set(p.u.pos);p.u.vel.set(0,0);p.u.acc.set(0,0);p.u.followFormation=false;if(p.u!==this.commander)p.u.facing=this.commander.facing;p.u.order={x:p.x,y:p.y,mode:'hold'};p.u.path=[];p.u.pathIndex=0;p.u.pathTimer=0;}
      this.grid.rebuild(this.units);this.mark(x,y);this.message(`${units.length} unité(s) placée(s). Activez une formation pour les rassembler.`);return true;
    }
    if(this.phase!=='battle'&&this.phase!=='paused')return false;
    for(const p of destinations){const free=this.map.nearestFree(p.x,p.y,p.u.radius);p.u.order={...free,mode};p.u.followFormation=false;p.u.behaviorOverride=null;p.u.manualUntil=0;p.u.target=null;p.u.path=[];p.u.pathIndex=0;p.u.routeGoal.set(-10000,-10000);p.u.pathTimer=0;}
    this.mark(x,y);
    this.message(mode==='hold'?'Position défensive établie.':'Ordre de marche transmis.');return true;
  }
  charge(){
    if(!['deployment','battle','paused'].includes(this.phase))return false;
    const units=this.units.filter(u=>u.team===0&&u.alive);
    if(!units.length||!this.castles[1].alive)return false;
    if(this.phase==='deployment'&&!this.start())return false;
    this.chargeMode=true;
    for(let i=0;i<units.length;i++){
      const u=units[i],castle=this.castles[1];castle.contactPoint(u.pos,u._force,60+(i%4)*15,(i%7-3)*.12);const goal=this.map.nearestFree(u._force.x,u._force.y,u.radius);
      u.order={...goal,mode:'charge'};u.followFormation=false;u.yieldTime=0;u.passageState='libre';u.behaviorOverride=null;u.manualUntil=0;u.target=null;u.path=[];u.pathIndex=0;u.pathTimer=0;u.thinkTimer=0;u.routeGoal.set(-10000,-10000);
    }
    this.message('Charge générale ! '+units.length+' unité(s) avancent et attaquent les ennemis rencontrés.');return true;
  }
  toggleCharge(){
    if(!this.chargeMode)return this.charge();
    if(!['battle','paused'].includes(this.phase))return false;
    const c=this.commander;
    if(!c.alive){this.chargeMode=false;for(const u of this.units)if(!u.team&&u.alive){u.order={x:u.pos.x,y:u.pos.y,mode:'hold'};u.target=null;u.followFormation=false;u.path=[];u.pathIndex=0;}this.message('Commandant tombé : les survivants tiennent leurs positions.');return true;}
    if(c.order?.mode==='charge'){c.order={x:c.pos.x,y:c.pos.y,mode:'hold'};c.target=null;c.path=[];c.pathIndex=0;}
    this.chargeMode=false;
    if(!this.formation.members(this,'all').length){this.message('Charge terminée : le commandant tient sa position.');return true;}
    return this.formation.activate(this,'all');
  }
  canPlace(destinations){
    const selected=new Set(destinations.map(p=>p.u)),d=this.level.deploy;
    return destinations.every(p=>p.x-p.u.radius>=d.x&&p.x+p.u.radius<=d.x+d.w&&p.y-p.u.radius>=d.y&&p.y+p.u.radius<=d.y+d.h&&this.map.canDeploy(p.x,p.y)&&!this.units.some(u=>u.team===0&&u.alive&&!selected.has(u)&&(u.pos.x-p.x)**2+(u.pos.y-p.y)**2<(u.radius+p.u.radius+2)**2));
  }
  attackCommand(target){
    if(!['battle','paused'].includes(this.phase)){this.message('Lancez la bataille pour attaquer un ennemi.');return false;}
    if(!target?.alive||target.team!==1||!this.units.includes(target)&&!this.castles.includes(target)||!this.isVisible(target))return false;
    let units=this.units.filter(u=>this.selected.has(u.id)&&u.team===0&&u.alive);
    if(!units.length&&this.commander.alive){this.select('commander');units=[this.commander];}
    if(!units.length)return false;
    for(const u of units){u.followFormation=false;u.behaviorOverride=null;u.manualUntil=0;u.order={x:target.pos.x,y:target.pos.y,mode:'attack',targetId:target.id};u.target=target;u.path=[];u.pathIndex=0;u.pathTimer=0;u.thinkTimer=0;u.routeGoal.set(-10000,-10000);}
    this.mark(target.pos.x,target.pos.y,true,'attack');this.message('Attaque ciblée : '+units.length+' unité(s) poursuivent '+target.base.name.toLowerCase()+'.');return true;
  }
  mark(x,y,valid=true,kind='move'){this.orderMarkers.push(new CommandMarker(x,y,valid,kind));if(this.orderMarkers.length>8)this.orderMarkers.shift();}
  rally(){if(!this.commander.alive){this.message('Le commandant est tombé. Sélectionnez les survivants pour poursuivre le siège.');return false;}return this.formation.activate(this,'all');}
  select(type='all') {
    if(type==='commander'&&!this.commander.alive)return;
    this.selected.clear();for(const u of this.units)if(u.team===0&&u.alive&&(type==='all'||u.type===type))this.selected.add(u.id);
  }
  onUnitDeath(unit){
    this.selected.delete(unit.id);
    if(unit!==this.commander)return;
    for(const u of this.units){
      if(u.team!==0||!u.alive)continue;
      if(u.followFormation)this.formation.holdPosition(u);
      else{u.yieldTime=0;u.passageState='libre';}
    }
    if(!this.selected.size)this.select();
    this.message('Le commandant est tombé. Vous pouvez donner des ordres aux survivants.');
  }
  isVisible(unit) {
    if(unit===this.dragon||unit instanceof Castle||unit.team===0||Vehicle.debug)return true;
    return this.units.some(u=>u.team===0&&u.alive&&(unit.pos.x-u.pos.x)**2+(unit.pos.y-u.pos.y)**2<(this.unitStat(u,'sight')*this.weather.sight)**2);
  }
  findTarget(id){return this.units.find(u=>u.id===id)||this.castles.find(c=>c.id===id);}
  attackLine(source,target){if(target instanceof Castle){target.contactPoint(source.pos,source._force,5);return this.map.lineClear(source.pos,source._force);}return this.map.lineClear(source.pos,target.pos);}
  effect(x,y,kind,team=0,options={}){
    if(this.training)return;
    this.onSound?.(kind,x,y);
    this.effects.push(new Particle(x,y,kind,team,options));
    if(this.effects.length>180)this.effects.splice(0,this.effects.length-180);
  }
  tick(dt) {
    if(this.phase==='deployment'||this.phase==='battle'){
      for(const marker of this.orderMarkers){marker.applyBehaviors();marker.update(dt);}this.orderMarkers=this.orderMarkers.filter(m=>m.alive);
    }
    if(this.phase==='deployment'){
      if(this.dragon?.alive){this.dragon.applyBehaviors(this,dt);this.dragon.update(dt);}
      if(this.dragonHeart?.alive)this.dragonHeart.update(dt);
      const moving=this.units.filter(u=>u.team===0&&u.alive&&u.followFormation);
      if(!moving.length)return;
      this.formation.deploymentFrame=this.formation.fitToCamp(this,moving);this.grid.rebuild(this.units);
      for(const u of moving)u.decide(this,dt);
      for(const u of moving)u.applyBehaviors(this,0);
      const d=this.level.deploy;
      for(const u of moving){u.update(dt,this);const x=Math.max(d.x+u.radius,Math.min(d.x+d.w-u.radius,u.pos.x)),y=Math.max(d.y+u.radius,Math.min(d.y+d.h-u.radius,u.pos.y));if(x!==u.pos.x||y!==u.pos.y){u.pos.set(x,y);u.previousPos.set(x,y);u.vel.set(0,0);}}
      this.grid.rebuild(this.units);return;
    }
    if(this.phase!=='battle')return;
    this.time+=dt;this.grid.rebuild(this.units);
    if(this.autoAI?.enabled)this.autoAI.update(this,dt);
    if(this.adaptiveEnemy)this.adaptiveEnemy.update(this,dt);
    for(const castle of this.castles)if(castle.alive){castle.decide(this,dt);castle.update(dt);}
    for(const u of this.units)if(u.alive)u.decide(this,dt);
    for(const u of this.units)if(u.alive)u.applyBehaviors(this,dt);
    for(const u of this.units)if(u.alive)u.update(dt,this);
    this.grid.rebuild(this.units);
    if(this.dragonHeart.alive){this.dragonHeart.update(dt);this.collectDragonHeart();}
    if(this.dragon.alive){this.dragon.decide(this,dt);this.dragon.applyBehaviors(this,dt);this.dragon.update(dt);}
    for(const p of this.projectiles)if(p.alive){p.applyBehaviors(this);p.update(dt,this);}
    for(const p of this.effects)if(p.alive){p.applyBehaviors(this);p.update(dt,this);}
    this.projectiles=this.projectiles.filter(p=>p.alive);if(this.projectiles.length>400)this.projectiles.splice(0,this.projectiles.length-400);
    this.effects=this.effects.filter(p=>p.alive);if(this.effects.length>180)this.effects.splice(0,this.effects.length-180);
    this.updateObjectives(dt);
  }
  updateObjectives(dt) {
    for(const point of this.map.points){
      let friendly=0,enemy=0;
      for(const u of this.units)if(u.alive&&(u.pos.x-point.x)**2+(u.pos.y-point.y)**2<125**2){if(u.team===0)friendly++;else enemy++;}
      if(friendly&&!enemy)point.control=Math.min(1,point.control+dt*.16);
      if(enemy&&!friendly)point.control=Math.max(-1,point.control-dt*.16);
      point.owner=point.control>=1?0:point.control<=-1?1:Math.abs(point.control)<.05?-1:point.owner;
    }
    const captured=this.map.points.every(p=>p.owner===0);
    const contested=this.units.some(u=>u.team===1&&u.alive&&this.map.points.some(p=>(p.x-u.pos.x)**2+(p.y-u.pos.y)**2<125**2));
    if(this.level.goal==='hold')this.holdTime=captured&&!contested?this.holdTime+dt:0;
    if(!this.castles[0].alive){this.finish(false);return;}
    if(!this.castles[1].alive)this.finish(true);
  }
  finish(won) {
    if(this.phase!=='battle')return;
    this.phase=won?'victory':'defeat';
    const fresh=won&&!this.saved.completed.includes(this.level.id);
    if(won){this.saved.wins++;if(fresh)this.saved.completed.push(this.level.id);this.save();}
    this.result={won,fresh,reward:fresh?this.level.reward:0,survivors:this.units.filter(u=>u.team===0&&u.alive).length};
    this.message(won?'Victoire ! Le château adverse est détruit.':'Votre château est détruit. La bataille est perdue.');
  }
  message(text){if(this.training)return;this.events.unshift({text,time:this.time});if(this.events.length>30)this.events.pop();if(this.onMessage)this.onMessage(text);}
}
