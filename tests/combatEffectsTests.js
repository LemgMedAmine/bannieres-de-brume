"use strict";
function runCombatEffectsTests(check,assert){
  check('Effets de combat : degats et cadence conserves pour les cinq classes',()=>{
    for(const type of Object.keys(Config.units)){
      const g=new Game(),a=new Unit(600,1600,type,0),b=new Unit(625,1600,'commander',1),seed=g.seed;
      a.attack(g,b);assert(a.attackAge===0&&a.previousAttackAge===0&&a.attackFacing===1);
      assert(a.attackTimer===a.base.cooldown);
      if(a.base.range<100){assert(b.hp<b.maxHp&&b.hitTime>0);assert(g.effects.some(p=>p.kind==='blood')&&g.effects.some(p=>p.kind==='hit'));assert(g.seed===seed,'RNG modifiee par effets');}
      else assert(g.projectiles.length===1&&b.hp===b.maxHp);
    }
  });
  check('Direction du sang, recul et animation de charge vers la gauche',()=>{
    const g=new Game(),a=new Unit(630,1600,'cavalry',0),b=new Unit(600,1600,'infantry',1);a.runDistance=150;a.attack(g,b);
    assert(a.attackFacing===-1&&a.attackCharged&&a.runDistance===0);assert(Math.abs(b.hitAngle-Math.PI)<.001);
    assert(g.effects.filter(p=>p.kind==='blood').every(p=>p.angle===b.hitAngle));
    const pos=b.pos.copy();b.vel.set(0,0);b.update(1/60,g);assert(b.pos.dist(pos)===0,'Recul visuel modifie la physique');
  });
  check('Projectiles : sang sur touche, poussiere sur rate et explosion magique unique',()=>{
    for(const type of ['archer','mage']){
      const g=new Game(),a=new Unit(600,1600,type,0),b=new Unit(625,1600,'infantry',1),p=new Projectile(a,b,g);
      g.units=[a,b];g.grid.rebuild(g.units);p.pos.set(b.pos);p.update(0,g);
      assert(!p.alive&&b.hp<b.maxHp&&g.effects.some(e=>e.kind==='blood'));
      assert(g.effects.filter(e=>e.kind==='spell').length===(type==='mage'?1:0));
      const miss=new Projectile(a,b,g);g.grid.rebuild([]);miss.pos.set(miss.aim);miss.update(0,g);
      assert(!miss.alive&&g.effects.some(e=>e.kind==='miss'));
    }
  });
  check('Mort : un seul corps, aucun effet ni degat sur cible morte ou degat nul',()=>{
    const g=new Game(),u=new Unit(600,1600,'infantry',1),a=g.commander;
    u.takeDamage(0,false,g,a);assert(g.effects.length===0);u.takeDamage(9999,false,g,a);const count=g.effects.length;
    u.takeDamage(20,false,g,a);assert(!u.alive&&g.effects.length===count);
    assert(g.effects.filter(e=>e.kind==='fall').length===1&&g.effects.find(e=>e.kind==='fall').type==='infantry');
    a.attack(g,u);assert(a.attackAge===1);
  });
  check('Effets : Vehicle, integration unique, duree finie et plafond immediat',()=>{
    const g=new Game();for(let i=0;i<250;i++)g.effect(600,1600,i%2?'stain':'blood',0);
    assert(g.effects.length===180);for(const p of g.effects){assert(p instanceof Vehicle);p.applyBehaviors();p.update(1/60);assert(p.integrations===1&&p.acc.magSq()===0);assert(p.previousLife>p.life);p.update(7);assert(!p.alive);}
  });
  check('Pause et nouveau niveau : horloges et effets de combat coherents',()=>{
    const g=new Game(),a=g.commander,b=g.enemyCommander;b.pos.set(a.pos.x+35,a.pos.y);a.attack(g,b);g.start();g.pause();
    const snapshot=JSON.stringify({age:a.attackAge,hp:b.hp,effects:g.effects.map(p=>p.life)});g.tick(1);
    assert(snapshot===JSON.stringify({age:a.attackAge,hp:b.hp,effects:g.effects.map(p=>p.life)}));
    g.loadLevel(0);assert(g.effects.length===0&&g.projectiles.length===0&&g.commander.attackAge===1);
  });
}
