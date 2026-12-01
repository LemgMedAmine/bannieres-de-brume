"use strict";
function runSiegeDeveloperTests(check,assert){
  check('Quatre cartes : deux chateaux solides, accessibles et drake propre au biome',()=>{
    const g=new Game(),elements=['ocean','mountain','cloud','frost'];
    for(let i=0;i<4;i++){g.loadLevel(i);assert(g.level.goal==='castle'&&g.level.drake===elements[i]&&g.dragon.element===elements[i]);assert(g.castles.length===2&&g.castles.every(c=>c instanceof Vehicle&&c.hp===c.maxHp&&c.alive));
      for(const c of g.castles){assert(g.map.isBlocked(c.pos.x,c.pos.y));c.contactPoint(g.commander.pos,c._force,60);const goal=g.map.nearestFree(c._force.x,c._force.y,14);assert(g.navigation.findPath(g.commander.pos,goal).length>0,'chateau inaccessible carte '+i);}
    }
  });
  check('Clic de siege accepte les chateaux adverses, refuse allies et deploiement',()=>{
    const g=new Game();assert(!g.attackCommand(g.castles[1]));g.start();assert(!g.attackCommand(g.castles[0]));assert(g.attackCommand(g.castles[1]));assert(g.commander.order.targetId===g.castles[1].id);
    g.commander.alive=false;g.selected.clear();const u=g.units.find(u=>u.alive&&!u.team);g.selected.add(u.id);assert(g.attackCommand(g.castles[1]));assert(g.charge(),'charge impossible sans commandant');assert(g.toggleCharge()&&!g.chargeMode&&g.units.filter(u=>!u.team&&u.alive).every(u=>u.order.mode==='hold'));
  });
  check('Cinq classes : approche du mur puis degats reels sur le chateau',()=>{
    for(const type of Object.keys(Config.units)){
      const g=new Game(),castle=g.castles[1];g.developer.enabled=true;g.developer.set('castle1.damage',0);g.dragon.alive=false;
      const p=g.map.nearestFree(castle.pos.x-420,castle.pos.y,30),u=new Unit(p.x,p.y,type,0);g.units=[u];g.commander=u;g.grid.rebuild(g.units);g.select(type);g.weather.set('cloudy');g.start();assert(g.attackCommand(castle));
      for(let i=0;i<1500;i++)g.tick(1/60);assert(castle.hp<castle.maxHp,type+' ne touche pas le chateau '+JSON.stringify({distance:u.pos.dist(castle.pos),state:u.state,goal:[u.goal.x,u.goal.y],pos:[u.pos.x,u.pos.y],castle:[castle.pos.x,castle.pos.y],phase:g.phase}));assert(!g.map.isBlocked(u.pos.x,u.pos.y,u.radius),'entree dans la muraille');
    }
  });
  check('Defenses du chateau : acquisition, projectile et degats repliques',()=>{
    const g=new Game(),c=g.castles[0],p=g.map.nearestFree(c.pos.x+200,c.pos.y,20),u=new Unit(p.x,p.y,'infantry',1);g.units=[u];g.grid.rebuild(g.units);c.attackTimer=0;c.decide(g,.01);assert(g.projectiles.length===1);
    const projectile=g.projectiles[0];for(let i=0;i<120&&projectile.alive;i++){projectile.applyBehaviors();projectile.update(1/60,g);}assert(u.hp<u.maxHp,'tir de defense bloque dans le chateau source');
  });
  check('Feu du dragon et magie endommagent les murs ; aucune projection de sang du chateau',()=>{
    const g=new Game(),c=g.castles[1],p=new DragonFireball(g.dragon,c.pos,true,g);g.grid.rebuild([]);p.explode(g);assert(c.hp<c.maxHp);assert(!g.effects.some(e=>e.kind==='blood'));
    const before=c.hp;c.takeDamage(100,false,g);assert(Math.abs(before-c.hp-100*(1-Config.castle.armor))<.001);c.takeDamage(1e9,true,g);assert(!c.alive&&c.hp===0);
  });
  check('Mode developpeur : validation, bornes et export import sans cle inconnue',()=>{
    const d=new DeveloperSettings();assert(!d.set('unknown',42));assert(!d.set('unit.archer.hp',NaN));assert(d.set('unit.archer.hp',1e20)&&d.values['unit.archer.hp']===10000);assert(d.set('dragon.chance',-1)&&d.values['dragon.chance']===0);
    const data=d.export(),other=new DeveloperSettings();assert(other.import(data)&&other.values['unit.archer.hp']===10000);assert(!other.import({version:3,values:{}}));assert(!other.import(null));
  });
  check('Modificateurs de classe et de camp : hp vitesse detection degats armure cadence endurance',()=>{
    const g=new Game(),u=g.units.find(u=>!u.team&&u.type==='archer'),enemy=g.units.find(u=>u.team&&u.type==='archer');g.developer.enabled=true;
    for(const [key,value]of Object.entries({hp:400,damage:90,speed:170,sight:900,range:500,cooldown:.3,armor:.5,stamina:180}))g.developer.set('unit.archer.'+key,value);
    g.developer.set('team0.health',2);g.developer.set('team0.damage',3);u.hp=u.maxHp*.4;g.applyStatSettings();assert(u.maxHp===800&&Math.abs(u.hp/u.maxHp-.4)<.001);assert(enemy.maxHp===400);
    assert(g.unitStat(u,'speed')===170&&g.unitStat(u,'sight')===900&&g.unitStat(u,'range')===500&&g.unitStat(u,'damage')===270&&g.unitStat(u,'armor')===.5&&g.unitStat(u,'stamina')===180);
    u.attack(g,enemy);assert(u.attackTimer===.3&&g.projectiles.at(-1).damage===270);g.developer.enabled=false;g.applyStatSettings();assert(u.maxHp===Config.units.archer.hp&&Math.abs(u.hp/u.maxHp-.4)<.001);
  });
  check('HP des chateaux : ratio conserve et champs individuels independants',()=>{
    const g=new Game(),c=g.castles[0],enemy=g.castles[1];c.hp=c.maxHp*.3;g.developer.enabled=true;g.developer.set('castle0.hp',40000);g.developer.set('castle0.damage',120);g.developer.set('castle0.range',900);g.applyStatSettings();assert(c.maxHp===40000&&Math.abs(c.hp/c.maxHp-.3)<.001&&enemy.maxHp===12000);assert(g.castleStat(c,'damage')===120&&g.castleStat(c,'range')===900);
  });
  check('Modificateurs dragon et projectiles appliques aux vraies instances',()=>{
    const g=new Game();g.developer.enabled=true;g.developer.set('dragon.speed',150);g.developer.set('dragon.sight',1200);g.developer.set('dragon.fireRadius',600);g.developer.set('dragon.fireSpeed',1100);g.developer.set('dragon.castTime',.4);g.developer.set('projectile.arrowSpeed',1000);g.developer.set('projectile.magicRadius',200);g.applyStatSettings();
    g.dragon.applyBehaviors(g,1/60);assert(g.dragon.maxSpeed===150&&g.dragonStat('sight')===1200);g.dragon.commandFire(2300,1500,g);assert(g.dragon.castTime===.4);const p=new DragonFireball(g.dragon,{x:2300,y:1500},true,g);assert(p.maxSpeed===1100&&p.blastRadius===600);
    const u=g.units.find(u=>u.type==='archer'),e=g.enemyCommander,arrow=new Projectile(u,e,g);assert(arrow.maxSpeed===1000);
    g.developer.set('dragon.chance',0);g.dragon.bound=false;g.dragon.castTime=0;g.dragon.thinkTimer=0;g.dragon.attackTimer=0;g.dragon.pos.set(u.pos);g.grid.rebuild([u]);g.random=()=>0;g.dragon.decide(g,.1);assert(g.dragon.castTime===0,'probabilite zero ignoree');
  });
  check('Les unites futures et les changements de carte gardent les reglages actifs',()=>{
    const g=new Game();g.developer.enabled=true;g.developer.set('unit.infantry.hp',500);g.developer.set('castle1.hp',25000);g.loadLevel(1);assert(g.units.filter(u=>u.type==='infantry').every(u=>u.maxHp===500)&&g.castles[1].maxHp===25000);
    g.roster.infantry--;g.syncRoster();g.roster.infantry++;g.syncRoster();assert(g.units.filter(u=>u.type==='infantry').every(u=>u.maxHp===500));
  });
}
