"use strict";
function runPassageTests(check,assert){
  const step=(g,seconds)=>{for(let i=0;i<seconds*60;i++)g.tick(1/60);};
  function formationFixture(){
    const g=new Game();g.weather.set('cloudy');g.enemyCommander.base={...g.enemyCommander.base,speed:0,damage:0};
    g.units=g.units.filter(u=>!u.team||u===g.enemyCommander);g.formation.activate(g,'all');step(g,35);g.start();return g;
  }
  check('Forces de passage : vecteurs p5 purs, finis et bornes',()=>{
    const g=new Game(),c=g.commander,u=g.units.find(u=>!u.team&&u!==c);c.vel.set(90,0);u.pos.set(c.pos.x+70,c.pos.y);u.goal.set(c.pos.x+300,c.pos.y);
    const before=[u.pos.x,u.pos.y,u.vel.x,u.vel.y,u.acc.x,u.acc.y,c.pos.x,c.pos.y].join();
    for(const fn of [()=>u.leaderClearance(c,1),()=>u.leaderClearance(c,-1),()=>u.leaderAvoidance(c,u.goal,1),()=>u.leaderFollowing(c,{x:-100,y:0},-1),()=>u.leaderFollowing(c,{x:-100,y:0})]){
      const f=fn();assert(f instanceof p5.Vector&&Number.isFinite(f.x+f.y)&&f.mag()<=u.maxForce+.001);
      assert([u.pos.x,u.pos.y,u.vel.x,u.vel.y,u.acc.x,u.acc.y,c.pos.x,c.pos.y].join()===before);
    }
  });
  check('La ligne, le coin et la colonne restent dans le dos du chef apres rotation',()=>{
    const g=new Game();g.start();
    for(const shape of ['line','wedge','column']){
      g.formation.apply(g,shape,'all');g.formation.activate(g,'all');const slots=JSON.stringify(g.formation.members(g).map(u=>u.slot));
      for(const h of [0,Math.PI/2,Math.PI,-Math.PI/2]){g.commander.travelHeading=h;
        for(const u of g.formation.members(g)){const p=g.formation.target(g,u,createVector());assert((p.x-g.commander.pos.x)*Math.cos(h)+(p.y-g.commander.pos.y)*Math.sin(h)<-55,shape+' : emplacement devant');}
      }
      assert(JSON.stringify(g.formation.members(g).map(u=>u.slot))===slots);
    }
  });
  check('Le cercle reste centré sur le chef au déploiement et après un virage en bataille',()=>{
    const g=new Game(),f=g.formation,c=g.commander;
    g.map.obstacles=[];g.map.structures=[];g.map.blockedRects=[];
    c.pos.set(800,1850);f.apply(g,'circle','all');assert(f.activate(g,'all'));
    const members=f.members(g,'all'),radius=Math.hypot(members[0].slot.x,members[0].slot.y);
    const checkRing=scale=>{
      const targets=members.map(u=>f.target(g,u,createVector()));
      const center=targets.reduce((sum,p)=>sum.add(p),createVector()).div(targets.length);
      assert(center.dist(c.pos)<.001);
      assert(targets.every(p=>Math.abs(p.dist(c.pos)-radius*scale)<.001));
    };
    assert(f.deploymentScale<1);checkRing(f.deploymentScale);
    g.start();c.pos.set(1250,1650);
    for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2]){c.travelHeading=heading;checkRing(1);}
  });
  check('Le cercle par classe conserve son centre quand une autre classe forme ses rangs',()=>{
    const g=new Game(),f=g.formation,c=g.commander;
    g.map.obstacles=[];g.map.structures=[];g.map.blockedRects=[];
    c.pos.set(1200,1650);g.start();
    f.apply(g,'circle','archer');assert(f.activate(g,'archer'));
    f.custom(g,0,200,10);
    f.apply(g,'line','infantry');assert(f.activate(g,'infantry'));
    const [archer]=f.members(g,'archer'),[infantry]=f.members(g,'infantry');
    assert(f.target(g,archer,createVector()).dist(createVector(c.pos.x+200,c.pos.y+10))<.001);
    assert(f.target(g,infantry,createVector()).x===c.pos.x+infantry.slot.x);
  });
  check('Le chef traverse ses rangs, les soldats cedent puis reforment derriere lui',()=>{
    const g=formationFixture(),c=g.commander,members=g.formation.members(g,'all'),start=c.pos.copy();g.select('commander');assert(g.command(230,start.y));
    let yielded=0,minGap=Infinity;
    for(let i=0;i<720;i++){
      const before=new Map(g.units.map(u=>[u.id,{x:u.pos.x,y:u.pos.y,n:u.integrations}]));g.tick(1/60);
      for(const u of members){if(u.passageState==='ecartement')yielded++;minGap=Math.min(minGap,u.pos.dist(c.pos)-u.radius-c.radius);}
      for(const u of g.units){const p=before.get(u.id);assert(u.integrations-p.n<=1);assert(Math.hypot(u.pos.x-p.x,u.pos.y-p.y)<=u.maxSpeed/60+.01);assert(u.acc.magSq()<.001&&!g.map.isBlocked(u.pos.x,u.pos.y,u.radius));}
    }
    assert(yielded>0,'aucun ecartement');assert(c.pos.x<start.x-300,'chef bloque');assert(minGap> -4,'contact minimum '+minGap);
    step(g,20);const h=c.travelHeading;
    assert(members.every(u=>(u.pos.x-c.pos.x)*Math.cos(h)+(u.pos.y-c.pos.y)*Math.sin(h)<-45),'rangs devant le chef');
    assert(members.every(u=>u.yieldTime===0&&u.pos.dist(g.formation.target(g,u,createVector()))<40),'formation non reprise');
  });
  check('En charge les soldats contournent un chef immobile sans ecartement ni rappel',()=>{
    const g=new Game(),c=g.commander,p=g.level.spawn;c.pos.set(900,p.y);c.previousPos.set(c.pos);
    const troops=[-55,0,55].map(y=>new Unit(630,p.y+y,'infantry',0)),e=g.enemyCommander;e.base={...e.base,speed:0,damage:0};g.units=[c,...troops,e];g.weather.set('cloudy');g.charge();
    c.order={x:c.pos.x,y:c.pos.y,mode:'hold'};for(const u of troops)u.order={x:1350,y:p.y,mode:'charge'};
    let contour=0,minGap=Infinity,yielded=false;
    for(let i=0;i<900;i++){g.tick(1/60);for(const u of troops){if(u.passageState==='contournement')contour++;yielded ||= u.yieldTime>0;minGap=Math.min(minGap,u.pos.dist(c.pos)-u.radius-c.radius);}}
    assert(contour>0&&!yielded,'mauvais mode de passage');assert(troops.every(u=>u.pos.x>1100&&!u.followFormation&&u.order.mode==='charge'),'assaut arrete');assert(minGap> -4,'contact minimum '+minGap);assert(c.pos.dist(createVector(900,p.y))<1,'chef repousse');
  });
  check('Sortie de charge restaure suivi derriere chef sans teleportation, pause conservee',()=>{
    const g=new Game();assert(g.toggleCharge()&&g.chargeMode);g.pause();const before=g.units.map(u=>[u.pos.x,u.pos.y]);assert(g.toggleCharge());
    assert(!g.chargeMode&&g.phase==='paused'&&g.formation.members(g,'all').every(u=>u.followFormation));
    assert(g.units.every((u,i)=>u.pos.x===before[i][0]&&u.pos.y===before[i][1]));
  });
  check('Une classe rappelée se reforme pendant que les autres chargent',()=>{
    const g=new Game(),c=g.commander;
    const infantry=new Unit(c.pos.x+70,c.pos.y,'infantry',0);
    const archer=new Unit(c.pos.x+70,c.pos.y+35,'archer',0);
    g.units=[c,infantry,archer,g.enemyCommander];
    assert(g.charge());g.formation.apply(g,'line','infantry');assert(g.formation.activate(g,'infantry'));
    c.vel.set(90,0);g.tick(Config.step);
    assert(g.chargeMode&&archer.order.mode==='charge'&&!archer.followFormation&&archer.yieldTime===0);
    assert(infantry.followFormation&&infantry.passageState==='ecartement'&&infantry.yieldTime>0);
  });
  check('Mort du chef en pause : caméra libre et ordres des survivants',()=>{
    const g=new Game(),c=g.commander,cam=new Camera(),[follower,scout]=g.formation.members(g,'all');
    g.start();assert(g.rally());g.select('commander');g.pause();cam.locked=true;
    g.selected.add(scout.id);g.selected.delete(c.id);assert(g.command(scout.pos.x+100,scout.pos.y));
    const scoutOrder=scout.order;c.takeDamage(c.hp,true,g);
    const frozen=follower.pos.copy();g.tick(1);cam.applyBehaviors(g);
    assert(g.phase==='paused'&&g.time===0&&follower.pos.dist(frozen)===0);
    assert(!cam.locked&&!follower.followFormation&&follower.order.mode==='hold'&&scout.order===scoutOrder);
    g.select('commander');assert(g.selected.size===1&&g.selected.has(scout.id)&&g.command(900,1620));
    g.pause();g.tick(Config.step);assert(g.phase==='battle'&&g.time===Config.step);
  });
  check('En charge un chef croise les soldats en mouvement et ceux-ci continuent assaut',()=>{
    const g=new Game(),c=g.commander,y=g.level.spawn.y;c.pos.set(1000,y);c.previousPos.set(c.pos);
    const troops=[-45,0,45].map(d=>new Unit(630,y+d,'infantry',0)),e=g.enemyCommander;e.base={...e.base,speed:0,damage:0};g.units=[c,...troops,e];g.weather.set('cloudy');g.charge();
    g.select('commander');g.command(350,y);for(const u of troops)u.order={x:1400,y,mode:'charge'};
    let contour=0,minGap=Infinity;
    for(let i=0;i<900;i++){g.tick(1/60);for(const u of troops){if(u.passageState==='contournement')contour++;assert(u.yieldTime===0);minGap=Math.min(minGap,u.pos.dist(c.pos)-u.radius-c.radius);}}
    assert(contour>0&&troops.every(u=>u.pos.x>1150),'assaut bloque');assert(c.pos.x<400,'chef bloque');assert(minGap> -4,'contact minimum '+minGap);
  });
  check('Un cote bouche par un mur fait choisir le cote libre pour le passage',()=>{
    for(const charge of [false,true]){
      const g=new Game(),c=g.commander,y=g.level.spawn.y,u=new Unit(charge?630:820,y-10,'infantry',0),e=g.enemyCommander;
      e.base={...e.base,speed:0,damage:0};g.units=[c,u,e];g.weather.set('cloudy');g.map.blockedRects.push([650,y-70,500,30]);c.pos.set(charge?900:700,y);c.previousPos.set(c.pos);g.start();g.grid.rebuild(g.units);
      if(charge){g.charge();c.order={x:c.pos.x,y,mode:'hold'};u.order={x:1350,y,mode:'charge'};}
      else{c.vel.set(90,0);c.order={x:1100,y,mode:'move'};u.order={x:u.pos.x,y:u.pos.y,mode:'hold'};u.decide(g,1/60);assert(u.yieldSide===1,'ecartement vers le mur');}
      let minGap=Infinity;for(let i=0;i<900;i++){g.tick(1/60);minGap=Math.min(minGap,u.pos.dist(c.pos)-u.radius-c.radius);assert(!g.map.isBlocked(u.pos.x,u.pos.y,u.radius),'mur traverse');}
      assert(minGap> -4,'contact minimum '+minGap);assert(charge?u.pos.x>1150:c.pos.x>1050,'passage bloque');
    }
  });
  check('La charge peut etre desactivee meme si le chef est le dernier allie',()=>{
    const g=new Game();g.units=[g.commander,g.enemyCommander];assert(g.toggleCharge());assert(g.toggleCharge());assert(!g.chargeMode&&g.commander.order.mode==='hold');
  });
}
