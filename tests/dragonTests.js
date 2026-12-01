"use strict";
function runDragonTests(check,assert){
  check('Cent soldats et un commandant par camp sur les quatre cartes',()=>{
    const g=new Game();for(let i=0;i<4;i++){g.loadLevel(i);assert(g.armySize===100&&g.cost<=g.budget);for(const team of [0,1]){assert(g.units.filter(u=>u.team===team&&u.type!=='commander').length===100);assert(g.units.filter(u=>u.team===team&&u.type==='commander').length===1);}assert(g.units.length===202);}
  });
  check('Recrutement : limite 100 et composition de cent cavaliers finançable',()=>{
    const g=new Game();assert(!g.recruit('infantry',1));assert(g.recruit('infantry',-1));assert(g.recruit('infantry',1));assert(!g.recruit('archer',.5));
    g.roster={infantry:0,archer:0,mage:0,cavalry:100};g.loadLevel(0);assert(g.armySize===100&&g.roster.cavalry===100&&g.cost<=g.budget);
    assert(g.units.filter(u=>!u.team).every(u=>g.map.canDeploy(u.pos.x,u.pos.y)));
  });
  check('Dragon : vrai Wander, force bornee, integration unique et vol dans les limites',()=>{
    const g=new Game(),d=g.dragon,start=d.pos.copy();let calls=0;const wander=d.wander.bind(d);d.wander=dt=>{calls++;return wander(dt);};
    for(let i=0;i<7200;i++){d.applyBehaviors(g,1/60);assert(d.acc.mag()<=d.maxForce+.001);d.update(1/60);assert(d.acc.magSq()===0&&d.vel.mag()<=d.maxSpeed+.001);assert(d.pos.x>=0&&d.pos.y>=0&&d.pos.x<=g.map.width&&d.pos.y<=g.map.height);}
    assert(d instanceof Vehicle&&calls===7200&&d.integrations===7200&&d.pos.dist(start)>100);
  });
  check('Dragon sauvage : choix aleatoire dans les deux camps, preparation puis projectile',()=>{
    for(const sample of [0,.99]){
      const g=new Game(),d=g.dragon,a=new Unit(2010,1600,'infantry',0),b=new Unit(2025,1600,'archer',1);g.units=[a,b];g.grid.rebuild(g.units);d.pos.set(2000,1600);d.attackTimer=0;d.thinkTimer=0;
      const values=[.2,0,sample];g.random=()=>values.length?values.shift():.2;d.decide(g,0);assert(d.castTime===.7&&d.aim.x===(sample===0?a.pos.x:b.pos.x));
      assert(g.projectiles.length===0);d.decide(g,.8);assert(g.projectiles.length===1&&g.projectiles[0] instanceof DragonFireball&&!g.projectiles[0].empowered);
    }
  });
  check('Dragon : aucun souffle sans detection, morts exclus et probabilite respectee',()=>{
    const g=new Game(),d=g.dragon;d.pos.set(2400,1600);d.attackTimer=0;d.thinkTimer=0;g.grid.rebuild([]);d.decide(g,1);assert(d.castTime===0&&g.projectiles.length===0);
    const u=new Unit(2420,1600,'infantry',0);u.alive=false;g.grid.rebuild([u]);d.thinkTimer=0;d.decide(g,1);assert(d.castTime===0);
    u.alive=true;g.grid.rebuild([u]);g.random=()=>.99;d.thinkTimer=0;d.decide(g,1);assert(d.castTime===0);
  });
  check('Coeur sur terrain libre, hors camp et accessible sur chaque carte',()=>{
    const g=new Game();for(let i=0;i<4;i++){g.loadLevel(i);const h=g.dragonHeart,p=h.pos,d=g.level.deploy;assert(h instanceof Vehicle&&h.alive&&!g.map.isBlocked(p.x,p.y,30));assert(!(p.x>=d.x&&p.x<=d.x+d.w&&p.y>=d.y&&p.y<=d.y+d.h));assert(g.navigation.findPath(g.commander.pos,p).length>0);}
  });
  check('Coeur : tout soldat allie le recupere en bataille, jamais ennemi ou deploiement',()=>{
    const g=new Game(),h=g.dragonHeart,soldier=g.units.find(u=>u.type==='archer'&&!u.team),enemy=g.enemyCommander;enemy.pos.set(h.pos);
    assert(!g.collectDragonHeart());g.start();assert(!g.collectDragonHeart());soldier.pos.set(h.pos);
    g.dragon.castTime=.4;g.projectiles.push(new DragonFireball(g.dragon,h.pos,false));assert(g.collectDragonHeart());
    assert(!h.alive&&g.dragonBond==='ready'&&g.dragon.bound&&g.dragon.castTime===0&&g.projectiles.every(p=>!p.alive));assert(!g.collectDragonHeart());
    g.dragon.thinkTimer=0;g.dragon.attackTimer=0;g.dragon.decide(g,1);assert(g.dragon.castTime===0);
  });
  check('Pouvoir unique : vise exacte, pas de consommation sur entree invalide ou pause',()=>{
    const g=new Game();assert(!g.dragonFire(2300,1600));g.units.find(u=>u.team===0&&u.type==='infantry').pos.set(g.dragonHeart.pos);g.start();assert(g.collectDragonHeart());
    g.pause();assert(!g.dragonFire(2300,1600)&&g.dragonBond==='ready');g.pause();for(const p of [[NaN,50],[Infinity,20],[-1,30],[5000,200]])assert(!g.dragonFire(...p)&&g.dragonBond==='ready');
    assert(g.dragonFire(2300,1600)&&g.dragonBond==='spent');assert(g.dragon.aim.x===2300&&g.dragon.aim.y===1600);assert(!g.dragonFire(2400,1500));
    g.dragon.decide(g,1.2);assert(g.projectiles.filter(p=>p instanceof DragonFireball&&p.empowered).length===1);
  });
  check('Souffle sauvage blesse les deux camps ; feu lie protege allies et respecte rayon',()=>{
    for(const empowered of [false,true]){
      const g=new Game(),a=new Unit(2000,1600,'commander',0),b=new Unit(2000,1600,'commander',1),far=new Unit(2300,1600,'commander',1),p=new DragonFireball(g.dragon,{x:2000,y:1600},empowered);g.units=[a,b,far];g.grid.rebuild(g.units);
      p.explode(g);assert(b.hp<b.maxHp&&far.hp===far.maxHp);assert(empowered?a.hp===a.maxHp:a.hp<a.maxHp);const hp=b.hp;p.explode(g);assert(b.hp===hp);assert(g.effects.filter(e=>e.kind==='firestorm').length===1&&g.effects.some(e=>e.kind==='scorch'));
    }
  });
  check('Boule geante : trajet physique jusqu au point vise et explosion unique',()=>{
    const g=new Game(),d=g.dragon;d.pos.set(1800,1600);const p=new DragonFireball(d,{x:2300,y:1600},true);g.grid.rebuild([]);let steps=0;
    while(p.alive&&steps<180){const before=p.pos.copy();p.applyBehaviors();p.update(1/60,g);steps++;assert(p.integrations===steps&&p.pos.dist(before)<=p.maxSpeed/60+.01);}
    assert(!p.alive&&p.detonated&&p.pos.dist(p.aim)<21&&steps<180);assert(g.effects.find(e=>e.kind==='firestorm').effectRadius===240);
  });
  check('Pause gele dragon coeur et feu ; changement de carte restaure pacte et armees',()=>{
    const g=new Game();g.start();g.projectiles.push(new DragonFireball(g.dragon,{x:2600,y:1700},false));g.pause();const state=()=>JSON.stringify([g.dragon.pos.x,g.dragon.pos.y,g.dragon.flightPhase,g.dragonHeart.age,g.projectiles[0].age]);const before=state();g.tick(2);assert(before===state());
    g.dragonBond='spent';g.dragonHeart.alive=false;g.loadLevel(1);assert(g.dragonBond==='wild'&&!g.dragon.bound&&g.dragonHeart.alive&&g.projectiles.length===0&&g.armySize===100);
  });
}
