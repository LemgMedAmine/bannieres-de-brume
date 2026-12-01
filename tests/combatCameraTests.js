"use strict";
function runCombatCameraTests(check,assert){
  const fixture=(type='commander')=>{
    const g=new Game(),p=g.level.spawn,u=new Unit(p.x,p.y,type,0),e=g.enemyCommander;
    e.pos.set(p.x+270,p.y);e.previousPos.set(e.pos);e.base={...e.base,speed:0,damage:0,sight:0};e.order={x:e.pos.x,y:e.pos.y,mode:'hold'};
    g.units=[u,e];g.commander=u;g.grid.rebuild(g.units);g.start();g.select(type);g.weather.set('cloudy');return {g,u,e};
  };
  const step=(g,seconds)=>{for(let i=0;i<seconds*60;i++)g.tick(1/60);};
  check('Orientation initiale des cinq classes : les deux camps se font face',()=>{
    for(const type of Object.keys(Config.units)){assert(new Unit(0,0,type,0).facing===1);assert(new Unit(0,0,type,1).facing===-1);}
  });
  check('Apres rassemblement les rangs regardent dans le sens du chef',()=>{
    const g=new Game(),f=g.formation;assert(f.activate(g,'all'));step(g,35);
    const members=f.members(g,'all');assert(members.every(u=>u.vel.mag()<10),'rassemblement non stabilise');assert(members.every(u=>u.facing===g.commander.facing),'rangs retournes');
    g.commander.facing=-1;g.tick(1/60);assert(members.every(u=>u.facing===-1),'les rangs ne suivent pas le regard du chef');
  });
  check('Garde stable : petites corrections et direction verticale ne retournent pas sprite',()=>{
    const g=new Game(),u=g.commander;u.order={x:u.pos.x,y:u.pos.y,mode:'hold'};
    for(const vx of [-9,9,-15,15]){u.vel.set(vx,0);u.updateFacing(g);assert(u.facing===1);}
    u.order={x:u.pos.x,y:u.pos.y+500,mode:'move'};u.vel.set(-10,80);u.updateFacing(g);assert(u.facing===1);
    u.vel.set(-80,0);u.updateFacing(g);assert(u.facing===-1);
  });
  check('En attaque ou repli le tireur regarde ennemi meme sans avancer vers lui',()=>{
    const g=new Game(),u=new Unit(600,1600,'archer',0),e=new Unit(800,1600,'infantry',1);u.target=e;
    u.state='attaque';u.vel.set(0,0);u.facing=-1;u.updateFacing(g);assert(u.facing===1);
    u.state='repli';u.vel.set(-80,0);u.updateFacing(g);assert(u.facing===1);
    e.pos.x=400;u.updateFacing(g);assert(u.facing===-1);
  });
  check('Placement libre et liberation avant bataille alignent le regard sur le chef',()=>{
    const g=new Game(),u=g.units.find(u=>u.type==='infantry'&&!u.team);g.units=[g.commander,u,g.enemyCommander];g.selected=new Set([u.id]);u.facing=-1;
    assert(g.command(700,1900));assert(u.facing===1);g.formation.apply(g,'line','infantry');assert(g.formation.activate(g));u.facing=-1;g.formation.release(g);assert(u.facing===1);
  });
  check('Charge generale : lance bataille et fait avancer toute armee sans cible visible',()=>{
    const g=new Game(),allies=g.units.filter(u=>!u.team),before=allies.map(u=>u.pos.copy()),selection=[...g.selected];
    assert(g.charge());assert(g.phase==='battle'&&allies.every(u=>u.order.mode==='charge'&&!u.followFormation));step(g,3);
    assert(allies.every((u,i)=>u.pos.dist(before[i])>25));assert([...g.selected].join()===selection.join());
  });
  check('Charge : les troupes acquierent leurs ennemis et infligent des degats separement',()=>{
    const g=new Game(),p=g.level.spawn,c=g.commander,a=new Unit(p.x,p.y-220,'infantry',0),b=new Unit(p.x,p.y+250,'infantry',0),e=g.enemyCommander,f=new Unit(p.x+270,p.y+250,'commander',1);
    e.pos.set(p.x+270,p.y-220);g.units=[c,a,b,e,f];g.weather.set('cloudy');
    for(const u of [e,f]){u.base={...u.base,speed:0,damage:0,sight:0};u.order={x:u.pos.x,y:u.pos.y,mode:'hold'};}
    g.grid.rebuild(g.units);assert(g.charge());const fighters=new Set();
    for(let i=0;i<720;i++){g.tick(1/60);for(const u of [a,b])if(u.state==='attaque')fighters.add(u.id);}
    assert(fighters.size===2&&e.hp<e.maxHp&&f.hp<f.maxHp);assert(a.order.mode==='charge'&&b.order.mode==='charge');
  });
  check('Charge en pause attend reprise, ordre individuel ne detourne pas autres troupes',()=>{
    const g=new Game();g.start();g.pause();const p=g.commander.pos.copy();assert(g.charge());g.tick(1);assert(g.phase==='paused'&&g.time===0&&g.commander.pos.dist(p)===0);
    assert(g.command(p.x+100,p.y));assert(g.commander.order.mode==='move');assert(g.units.filter(u=>!u.team&&u!==g.commander).every(u=>u.order.mode==='charge'));
    g.phase='victory';assert(!g.charge());
  });
  check('Cible explicite : approche puis degats reels pour les cinq classes',()=>{
    for(const type of Object.keys(Config.units)){
      const {g,u,e}=fixture(type),start=u.pos.copy();assert(g.attackCommand(e));step(g,12);
      assert(e.hp<e.maxHp,type+' : aucun degat, distance '+u.pos.dist(e.pos));assert(u.order.targetId===e.id);
      if(u.base.range<100)assert(u.pos.dist(start)>100,type+' : pas de poursuite');
      assert(g.orderMarkers.every(m=>m instanceof Vehicle));
    }
  });
  check('Attaque a distance : tire sans marcher sur la cible',()=>{
    const {g,u,e}=fixture('archer'),start=u.pos.copy();assert(g.attackCommand(e));let projectile=false;
    for(let i=0;i<120;i++){g.tick(1/60);projectile ||= g.projectiles.length>0;}
    assert(projectile&&e.hp<e.maxHp);assert(u.pos.dist(start)<8);assert(u.state==='attaque');
  });
  check('La cible choisie reste prioritaire sur un ennemi plus proche',()=>{
    const {g,u,e}=fixture(),decoy=new Unit(u.pos.x+80,u.pos.y+90,'mage',1);decoy.base={...decoy.base,speed:0,damage:0};g.units.push(decoy);g.grid.rebuild(g.units);
    assert(g.attackCommand(e));for(let i=0;i<120;i++){g.tick(1/60);assert(u.target===e&&u.order.targetId===e.id);}assert(decoy.hp===decoy.maxHp);
  });
  check('Changer de cible puis cliquer le sol remplace immediatement attaque',()=>{
    const {g,u,e}=fixture(),other=new Unit(e.pos.x+50,e.pos.y+90,'infantry',1);g.units.push(other);g.grid.rebuild(g.units);
    assert(g.attackCommand(e));assert(g.attackCommand(other));u.decide(g,1/60);assert(u.target===other);
    assert(g.command(u.pos.x-120,u.pos.y+180));u.decide(g,1/60);assert(u.order.mode==='move'&&u.target===null&&u.state==='marche');
  });
  check('Mort de la cible arrete la poursuite sans ordre obsolete',()=>{
    const {g,u,e}=fixture();assert(g.attackCommand(e));e.alive=false;u.decide(g,1/60);assert(u.order.mode==='hold'&&u.target===null&&u.path.length===0);
  });
  check('Cible hors vision : derniere position connue, sans suivi a travers brouillard',()=>{
    const {g,u,e}=fixture();assert(g.attackCommand(e));const x=e.pos.x;e.pos.x+=1200;g.grid.rebuild(g.units);u.decide(g,1/60);
    assert(!g.isVisible(e)&&u.target===null&&u.goal.x===x&&u.order.x===x);assert(!g.attackCommand(e));
  });
  check('Ordre attaque refuse avant bataille et sur allie, selection vide reprend chef',()=>{
    const g=new Game();assert(!g.attackCommand(g.enemyCommander));g.start();assert(!g.attackCommand(g.commander));
    g.enemyCommander.pos.set(g.commander.pos.x+200,g.commander.pos.y);g.grid.rebuild(g.units);g.selected.clear();assert(g.attackCommand(g.enemyCommander));assert(g.selected.has(g.commander.id));
  });
  check('Camera : aucun vide aux coins, a tous zooms et formats',()=>{
    for(const [w,h]of [[1138,798],[549,1095],[235,658],[760,1536],[2400,700]]){
      const c=new Camera();c.viewport={w,h};
      for(const z of [.01,.35,.74,1.05,2.2])for(const x of [-200,0,Config.world.width,9999])for(const y of [-200,0,Config.world.height,9999]){
        c.zoom=z;c.center({x,y});const a=c.unproject(0,0),b=c.unproject(w,h);
        assert(a.x>=-.001&&a.y>=-.001&&b.x<=Config.world.width+.001&&b.y<=Config.world.height+.001,w+'x'+h+' / '+z);
      }
      c.vel.set(-1500,-1500);c.applyForce(createVector(-5000,-5000));c.update(.1);assert(c.acc.magSq()===0);
    }
  });
  check('Camera : projection inverse et suivi physique borne pres des limites',()=>{
    const {g}=fixture(),c=new Camera();c.viewport={w:760,h:1536};c.locked=true;g.commander.pos.set(35,35);
    for(let i=0;i<180;i++){c.applyBehaviors(g);c.update(1/60);const a=c.unproject(0,0);assert(a.x>=-.001&&a.y>=-.001);}
    const p={x:1512,y:1896},screen=c.project(p),back=c.unproject(screen.x,screen.y);assert(Math.hypot(p.x-back.x,p.y-back.y)<.0001);
  });
  check('Quatre cartes agrandies : limites, passages et camps coherents',()=>{
    for(const level of Levels){const map=new BattleMap(level);assert(map.width===4800&&map.height===3300);assert(level.scale===1.5&&level.enemy.x>map.width*.65);assert(map.canDeploy(level.spawn.x,level.spawn.y));assert(level.points.every(p=>!map.isBlocked(p.x,p.y,15)));}
  });
}
