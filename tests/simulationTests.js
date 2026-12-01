"use strict";
function runSimulationTests(check,assert){
  check('File de priorité A* et réutilisation des tableaux de recherche',()=>{const nav=new Navigation(new BattleMap(Levels[0])),costs=nav.costs;nav.push(7,3);nav.push(3,1);nav.push(9,2);assert(nav.pop()===3&&nav.pop()===9&&nav.pop()===7);nav.findPath(Levels[0].spawn,Levels[0].enemy);assert(nav.costs===costs);});
  check('Un ordre immobile ne recalcule pas le chemin à chaque seconde',()=>{const g=new Game();g.units=[g.commander];g.commander.order={x:1000,y:1080,mode:'move'};g.start();for(let i=0;i<180;i++)g.tick(1/60);assert(g.navigation.searches<=2,'recalculs : '+g.navigation.searches);assert(g.commander.pos.x>500);});
  check('Cadence visuelle indépendante de la physique',()=>{
    const games=[new Game(),new Game()];const starts=games.map(g=>g.commander.animationPhase);
    games.forEach((g,i)=>{g.units=[g.commander];g.settings.animationSpeed=i?2:.5;g.commander.order={x:1000,y:1080,mode:'move'};g.start();});
    for(let step=0;step<120;step++)for(const g of games)g.tick(1/60);
    assert(Math.abs(games[0].commander.pos.x-games[1].commander.pos.x)<.001);
    const phases=games.map((g,i)=>g.commander.animationPhase-starts[i]);assert(Math.abs(phases[1]/phases[0]-4)<.01);
  });
  check('Catalogue complet : forces pures, finies et bornées pour chaque comportement',()=>{
    const g=new Game(),u=g.commander,target=g.enemyCommander,neighbors=g.units;
    const functions=[()=>u.seek(u.pos),()=>u.arrival(u.pos),()=>u.flee(u.pos),()=>u.pursuit(target),()=>u.pursuit(target,true),()=>u.offsetPursuit(target),()=>u.wander(1/60),()=>u.pathFollowing([u.pos,u.pos,target.pos]),()=>u.wallFollowing(g.map),()=>u.flowFollowing(1),()=>u.collisionAvoidance(neighbors),()=>u.separation(neighbors),()=>u.cohesion(neighbors),()=>u.alignment(neighbors),()=>u.flock(neighbors),()=>u.leaderFollowing(target),()=>u.interpose(u,target),()=>u.shadow(target),()=>u.docking(u.pos,1),()=>u.hide(target,g.map.obstacles),()=>u.explore(g.map,1/60),()=>u.boundaries(3200,2200)];
    for(const fn of functions){const f=fn();assert(f instanceof p5.Vector);assert(Number.isFinite(f.x+f.y));assert(f.mag()<=u.maxForce+.001);assert(u.acc.magSq()===0);}
  });
  check('Quatre cartes : chemins de traversée et objectifs accessibles',()=>{
    for(const level of Levels){const map=new BattleMap(level),nav=new Navigation(map);
      assert(nav.findPath(level.spawn,level.enemy).length>0,level.name+' : traversée');
      for(const point of map.points)assert(nav.findPath(level.spawn,point).length>0,level.name+' : '+point.name);
      assert(map.canDeploy(level.spawn.x,level.spawn.y));
    }
  });
  check('Déploiement interdit hors zone, recrutement et identité préservée',()=>{
    const g=new Game(),first=g.units.find(u=>u.team===0&&u.type==='infantry');
    assert(!g.command(2700,1000));assert(g.recruit('infantry',-1));assert(g.recruit('infantry',1));
    assert(g.units.includes(first));assert(g.cost<=g.budget);assert(!g.recruit('mage',100));
  });
  check('Difficultés : fréquence de décision, PV et algorithmes distincts',()=>{
    const a=new Unit(10,10,'infantry',1,'recruit'),b=new Unit(10,10,'infantry',1,'strategist');
    assert(a.maxHp<b.maxHp);assert(a.difficulty.damage<b.difficulty.damage);assert(a.difficulty.think>b.difficulty.think);assert(a.difficulty.tactical===0&&b.difficulty.tactical===2);
  });
  check('Contre de classe, armure et dégâts de zone',()=>{
    const g=new Game(),a=new Unit(200,200,'infantry',0),b=new Unit(220,200,'cavalry',1);a.attack(g,b);
    assert(Math.abs((b.maxHp-b.hp)-20*1.45*(1-b.base.armor))<.001);
    const projectile=new Projectile(new Unit(200,200,'mage',0),b,g);assert(projectile instanceof Vehicle&&projectile.magic);
  });
  check('Combat simulé : projectiles, zone, pertes et fin de bataille',()=>{
    for(const difficulty of Object.keys(Config.difficulties)){
      const g=new Game();g.difficulty=difficulty;g.loadLevel(0);g.units=[g.commander,g.enemyCommander];
      g.commander.pos.set(420,1100);g.enemyCommander.pos.set(650,1100);
      for(let i=0;i<5;i++){g.units.push(new Unit(440,930+i*45,i%2?'mage':'archer',0,difficulty));g.units.push(new Unit(630,930+i*45,i%2?'infantry':'archer',1,difficulty));}
      g.grid.rebuild(g.units);g.start();let projectilesSeen=false;
      for(let step=0;step<2400&&g.phase==='battle';step++){g.tick(1/60);if(g.projectiles.length)projectilesSeen=true;}
      assert(projectilesSeen,'aucun projectile');assert(g.units.some(u=>!u.alive),'aucune perte');assert(g.units.some(u=>u.hp<u.maxHp));
    }
  });
  check('Siege : seule la destruction du chateau decide victoire et defaite, prime unique',()=>{
    const original=localStorage.getItem('bannieres-save-v1');
    try{
      localStorage.removeItem('bannieres-save-v1');
      for(let index=0;index<4;index++){
        const g=new Game();g.loadLevel(index);g.start();g.enemyCommander.alive=false;g.commander.alive=false;
        for(const p of g.map.points){p.owner=0;p.control=1;}for(const u of g.units)if(u.team)u.alive=false;
        g.updateObjectives(1/60);assert(g.phase==='battle','ancienne condition encore active');
        g.castles[1].takeDamage(1e9,true,g);g.updateObjectives(1/60);assert(g.phase==='victory','victoire carte '+index);assert(g.result.reward===g.level.reward);
        g.loadLevel(index);g.start();g.castles[1].takeDamage(1e9,true,g);g.updateObjectives(1/60);assert(g.result.reward===0,'prime repetee');
      }
      const g=new Game();g.start();g.commander.alive=false;g.updateObjectives(1/60);assert(g.phase==='battle');g.castles[0].takeDamage(1e9,true,g);g.updateObjectives(1/60);assert(g.phase==='defeat');
    }finally{if(original===null)localStorage.removeItem('bannieres-save-v1');else localStorage.setItem('bannieres-save-v1',original);}
  });
  check('Curseurs de PV : ratio préservé et nouvelles unités cohérentes',()=>{
    const g=new Game(),u=g.commander;u.hp=u.maxHp*.4;g.settings.health=2;g.applyStatSettings();assert(Math.abs(u.hp/u.maxHp-.4)<.001);assert(u.maxHp===1200);
    g.recruit('infantry',1);assert(g.units.filter(u=>u.team===0&&u.type==='infantry').every(u=>u.maxHp===340));
  });
  check('Simulation 20 secondes par carte : intégration, collisions, valeurs finies',()=>{
    for(let index=0;index<4;index++){
      const g=new Game();g.loadLevel(index);g.start();
      for(let step=0;step<1200;step++){
        const before=new Map(g.units.map(u=>[u.id,u.integrations]));g.tick(1/60);
        for(const u of g.units){assert(Number.isFinite(u.pos.x+u.pos.y+u.hp+u.stamina));assert(u.acc.magSq()<.0001);assert(u.integrations-before.get(u.id)<=1);assert(!g.map.isBlocked(u.pos.x,u.pos.y,u.radius),index+' contact '+u.type);}
      }
    }
  });
  check('Traversée réelle de chaque carte par steering et A*, sans téléportation',()=>{
    for(let index=0;index<4;index++){
      const g=new Game();g.loadLevel(index);g.units=[g.commander];g.level={...g.level,goal:'commander'};
      g.commander.order={...g.level.enemy,mode:'move'};g.start();
      for(let step=0;step<7200;step++)g.tick(1/60);
      const distance=Math.hypot(g.commander.pos.x-g.level.enemy.x,g.commander.pos.y-g.level.enemy.y);
      assert(distance<140,g.level.name+' : arrêt à '+Math.round(distance)+' px de l’arrivée ('+Math.round(g.commander.pos.x)+','+Math.round(g.commander.pos.y)+')');
    }
  });
}
