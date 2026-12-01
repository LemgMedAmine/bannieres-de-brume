"use strict";
function runMovementTests(check,assert){
  const advance=(g,seconds)=>{for(let i=0;i<seconds*60;i++)g.tick(1/60);};
  check('Placement libre conserve positions et identites sur les quatre cartes',()=>{
    for(let index=0;index<4;index++){
      const g=new Game();g.loadLevel(index);const allies=g.units.filter(u=>!u.team),before=allies.map(u=>[u.id,u.pos.x,u.pos.y]);
      assert(allies.every(u=>g.map.canDeploy(u.pos.x,u.pos.y)&&!u.followFormation),'camp carte '+index);
      assert(allies.every((u,i)=>allies.every((v,j)=>i===j||Math.hypot(u.pos.x-v.pos.x,u.pos.y-v.pos.y)>=u.radius+v.radius)),'contact initial carte '+index);
      advance(g,2);g.start();advance(g,.5);
      assert(allies.every((u,i)=>u.id===before[i][0]&&Math.hypot(u.pos.x-before[i][1],u.pos.y-before[i][2])<.01),'derive carte '+index+' '+Math.max(...allies.map((u,i)=>Math.hypot(u.pos.x-before[i][1],u.pos.y-before[i][2]))));
    }
  });
  check('Configurer et editer une formation ne declenche aucun rassemblement',()=>{
    const g=new Game(),allies=g.units.filter(u=>!u.team),before=allies.map(u=>u.pos.copy());
    g.formation.apply(g,'wedge','infantry');g.formation.custom(g,0,-140,75);advance(g,2);
    assert(g.formation.members(g)[0].slot.x===-140);assert(allies.every((u,i)=>!u.followFormation&&u.pos.dist(before[i])===0));
  });
  check('Rassemblement avant bataille : mouvement physique, camp et combat fige',()=>{
    const g=new Game(),f=g.formation,allies=f.members(g,'all'),enemy=g.units.filter(u=>u.team).map(u=>[u,u.pos.copy(),u.hp]),stamina=allies.map(u=>u.stamina);
    assert(f.activate(g,'all'));const distance=()=>allies.reduce((n,u)=>n+u.pos.dist(f.target(g,u,createVector())),0),initial=distance();
    for(let i=0;i<1800;i++){
      const before=allies.map(u=>[u.pos.copy(),u.integrations]);g.tick(1/60);
      for(let j=0;j<allies.length;j++){const u=allies[j];assert(u.pos.dist(before[j][0])<=u.maxSpeed/60+.1,'teleportation');assert(u.integrations===before[j][1]+1);assert(g.map.canDeploy(u.pos.x,u.pos.y),'sortie de camp');}
    }
    assert(distance()<initial*.38,'distance finale '+distance()+' / '+initial);
    assert(g.time===0&&g.phase==='deployment'&&g.projectiles.length===0&&g.effects.length===0);
    assert(enemy.every(([u,pos,hp])=>u.pos.dist(pos)===0&&u.hp===hp));assert(allies.every((u,i)=>u.hp===u.maxHp&&u.stamina===stamina[i]));
  });
  check('Activation par classe, liberation et ordre individuel independants',()=>{
    const g=new Game(),f=g.formation;f.apply(g,'line','infantry');assert(f.activate(g,'infantry'));
    assert(f.members(g,'all').every(u=>u.followFormation===(u.type==='infantry')));
    const u=f.members(g)[0];g.selected=new Set([u.id]);assert(g.command(700,1000));assert(!u.followFormation&&f.activeCount(g)===g.roster.infantry-1);
    f.release(g,'infantry');const before=f.members(g).map(u=>u.pos.copy());advance(g,2);assert(f.members(g).every((u,i)=>!u.followFormation&&u.pos.dist(before[i])===0));
  });
  check('Ordres de groupe : ecarts conserves, collisions et limites refusees',()=>{
    const g=new Game(),units=g.units.filter(u=>u.type==='mage'&&!u.team);g.select('mage');
    const delta=units[1].pos.copy().sub(units[0].pos);assert(g.command(670,1300));assert(units[1].pos.copy().sub(units[0].pos).dist(delta)<.001);
    const before=units.map(u=>u.pos.copy());assert(!g.command(3000,1000));assert(!g.command(-1,100));assert(!g.command(NaN,100));assert(units.every((u,i)=>u.pos.dist(before[i])===0));
    g.select('commander');const occupied=units[0].pos;assert(!g.command(occupied.x,occupied.y));assert(!g.command(g.level.deploy.x+1,1000));assert(g.orderMarkers.some(m=>m instanceof Vehicle&&!m.valid));
  });
  check('Sans selection le commandant marche au clic sans poursuivre un ennemi',()=>{
    const g=new Game(),c=g.commander,e=g.enemyCommander;g.units=[c,e];e.pos.set(c.pos.x+100,c.pos.y+20);e.order={x:e.pos.x,y:e.pos.y,mode:'hold'};
    g.selected.clear();g.start();assert(g.command(c.pos.x+300,c.pos.y));assert(g.selected.has(c.id));
    const goal={x:c.order.x,y:c.order.y},start=c.pos.x;
    for(let i=0;i<120;i++){g.tick(1/60);assert(c.order.x===goal.x&&c.order.y===goal.y);assert(c.state==='marche'&&c.target===null);}
    assert(c.pos.x>start+65);assert(!c.followFormation);
  });
  check('Formation trop etendue refusee sans activer ni teleporter les troupes',()=>{
    const g=new Game(),before=g.units.map(u=>u.pos.copy());g.formation.spacing=90;g.formation.apply(g,'column','all');
    assert(!g.formation.activate(g));assert(g.units.every((u,i)=>!u.followFormation&&u.pos.dist(before[i])===0));
  });
  check('Une formation garde des places distinctes quand le chef est place au bord du camp',()=>{
    const g=new Game(),f=g.formation,c=g.commander,d=g.level.deploy;
    assert(f.activate(g,'all'));
    assert(g.command(d.x+24,c.pos.y));
    advance(g,.1);
    const goals=f.members(g,'all').map(u=>f.target(g,u,createVector()));
    assert(goals.every(p=>g.map.canDeploy(p.x,p.y)));
    assert(new Set(goals.map(p=>[Math.round(p.x),Math.round(p.y)].join())).size===goals.length);
    assert(f.deploymentScale>=.6&&f.activeCount(g,'all')===g.armySize);
  });
  check('Formation personnalisee suit le commandant puis reste active en bataille',()=>{
    const g=new Game(),u=g.units.find(u=>u.type==='infantry'&&!u.team);g.units=[g.commander,u,g.enemyCommander];
    g.formation.apply(g,'line','infantry');g.formation.custom(g,0,-130,90);assert(g.formation.activate(g));advance(g,15);
    assert(u.pos.dist(createVector(g.commander.pos.x-130,g.commander.pos.y+90))<24);
    g.selected=new Set([g.commander.id]);assert(g.command(800,2100));advance(g,15);assert(u.pos.dist(createVector(670,2190))<24);
    g.start();assert(g.formation.target(g,u,createVector()).dist(createVector(670,2190))<.001&&u.followFormation);
  });
}
