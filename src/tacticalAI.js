"use strict";
class TacticalAI {
  static actions=['Avancer en formation','Contourner au nord','Contourner au sud','Défendre le château','Rassembler et récupérer','Contrer les troupes visibles','Récupérer le cœur','Concentrer le siège'];
  static shapes=['line','wedge','column','circle'];
  constructor(brain){this.brain=brain;this.enabled=true;this.timer=0;this.inputs=new Float64Array(20);this.outputs=new Float64Array(12);this.action=-1;this.shape='line';this.formationActive=false;this.routeStage=0;this.maxProgress=0;this.decisions=0;this.actionCounts=new Uint32Array(8);this.allies=[];this.visible=[];this.center={x:0,y:0};this.goal=createVector();}
  observe(game){
    const own=game.castles[0],foe=game.castles[1],allies=this.allies,visible=this.visible;allies.length=0;visible.length=0;let x=0,y=0,hp=0,stamina=0,ranged=0;
    for(const u of game.units)if(u.alive){if(!u.team){allies.push(u);x+=u.pos.x;y+=u.pos.y;hp+=u.hp/u.maxHp;stamina+=u.stamina/game.unitStat(u,'stamina');if(u.base.range>100)ranged++;}else if(game.isVisible(u))visible.push(u);}
    const n=Math.max(1,allies.length);this.center.x=x/n;this.center.y=y/n;let spread=0,siege=0,threat=0,enemyHp=0,enemyRanged=0,clump=0;
    for(const u of allies){spread+=Math.hypot(u.pos.x-this.center.x,u.pos.y-this.center.y);if(Math.hypot(u.pos.x-foe.pos.x,u.pos.y-foe.pos.y)<game.unitStat(u,'range')+foe.radius+60)siege++;}
    for(const e of visible){if(Math.hypot(e.pos.x-own.pos.x,e.pos.y-own.pos.y)<700)threat++;enemyHp+=e.hp/e.maxHp;if(e.base.range>100)enemyRanged++;let near=0;for(const other of visible)if((e.pos.x-other.pos.x)**2+(e.pos.y-other.pos.y)**2<160**2)near++;clump=Math.max(clump,near);}
    const initial=Math.hypot(game.level.spawn.x-foe.pos.x,game.level.spawn.y-foe.pos.y),progress=Math.max(0,1-Math.hypot(this.center.x-foe.pos.x,this.center.y-foe.pos.y)/Math.max(1,initial));this.maxProgress=Math.max(this.maxProgress,progress);
    const f=this.inputs;f[0]=Math.min(1,game.time/180);f[1]=own.hp/own.maxHp;f[2]=foe.hp/foe.maxHp;f[3]=allies.length/101;f[4]=visible.length/101;f[5]=ranged/n;f[6]=Math.max(0,1-spread/n/600);f[7]=stamina/n;f[8]=Math.min(1,threat/35);f[9]=progress;f[10]=siege/n;f[11]=hp/n;f[12]=game.dragonHeart.alive?1:0;f[13]=game.dragonBond==='ready'?1:0;f[14]=Math.min(1,clump/35);f[15]=game.commander.alive?game.commander.hp/game.commander.maxHp:0;f[16]=enemyRanged/Math.max(1,visible.length);f[17]=enemyHp/Math.max(1,visible.length);f[18]=Math.max(0,1-Math.hypot(game.dragon.pos.x-this.center.x,game.dragon.pos.y-this.center.y)/800);f[19]=Math.min(1,Math.hypot(game.dragonHeart.pos.x-this.center.x,game.dragonHeart.pos.y-this.center.y)/4000);
    return f;
  }
  update(game,dt){
    if(!this.enabled||game.phase!=='battle')return;this.timer-=dt;if(this.timer>0)return;this.timer=game.param('ai.decisionTime',2.5);
    this.outputs.set(this.brain.predict(this.observe(game)));let action=0,shape=8;for(let i=1;i<8;i++)if(this.outputs[i]>this.outputs[action])action=i;for(let i=9;i<12;i++)if(this.outputs[i]>this.outputs[shape])shape=i;
    if(action!==this.action)this.routeStage=0;const changed=action!==this.action||this.shape!==TacticalAI.shapes[shape-8];this.action=action;this.shape=TacticalAI.shapes[shape-8];this.decisions++;this.actionCounts[action]++;
    if(!this.allies.length)return;
    if(action===3)this.defend(game);
    else if(action===5)this.counter(game);
    else if(action===7){this.useFire(game);this.siege(game);}
    else if(action===6&&game.dragonHeart.alive){this.advance(game,0,changed);let scout=null,best=Infinity;for(const u of this.allies){const score=Math.hypot(u.pos.x-game.dragonHeart.pos.x,u.pos.y-game.dragonHeart.pos.y)/(game.unitStat(u,'speed')||1);if(score<best&&u!==game.commander){best=score;scout=u;}}if(scout)this.move(game,scout,game.dragonHeart.pos.x,game.dragonHeart.pos.y);}
    else if(action===4)this.regroup(game,changed);
    else this.advance(game,action===1?-1:action===2?1:0,changed);
  }
  move(game,u,x,y,mode='move'){
    if(u.order?.mode===mode&&(u.order.x-x)**2+(u.order.y-y)**2<70**2&&!u.followFormation)return;
    const p=game.map.nearestFree(x,y,u.radius);u.order={x:p.x,y:p.y,mode};u.followFormation=false;u.target=null;u.behaviorOverride=null;u.manualUntil=0;u.path=[];u.pathIndex=0;u.pathTimer=0;u.thinkTimer=0;
  }
  attack(game,u,target){
    if(!target?.alive)return;if(u.order?.mode==='attack'&&u.order.targetId===target.id&&!u.followFormation)return;
    u.order={x:target.pos.x,y:target.pos.y,mode:'attack',targetId:target.id};u.followFormation=false;u.target=target;u.path=[];u.pathIndex=0;u.pathTimer=0;u.thinkTimer=0;u.manualUntil=0;
  }
  formation(game,force){
    if(!game.commander.alive)return false;
    if(force||!this.formationActive){game.formation.spacing=game.param('ai.formationSpacing',30);game.formation.apply(game,this.shape,'all');game.formation.activate(game,'all');this.formationActive=true;}return true;
  }
  advance(game,flank,changed){
    const c=game.commander,foe=game.castles[1],x=foe.pos.x-460,y=foe.pos.y+210;let gx=x,gy=y;
    if(flank&&Math.hypot(c.pos.x-foe.pos.x,c.pos.y-foe.pos.y)>1300&&this.routeStage===0){gx=game.map.width*.5;gy=flank<0?420:game.map.height-380;if(Math.hypot(c.pos.x-gx,c.pos.y-gy)<220)this.routeStage=1;}
    if(c.alive&&this.formation(game,changed)){this.move(game,c,gx,gy);}
    else for(const [i,u]of this.allies.entries())this.move(game,u,gx+(i%7-3)*30,gy+(Math.floor(i/7)%8-4)*30);
    if(this.visible.length&&Math.hypot(this.center.x-foe.pos.x,this.center.y-foe.pos.y)<900)this.useFire(game);
  }
  counter(game){
    this.formationActive=false;if(!this.visible.length){this.advance(game,0,true);return;}
    for(const u of this.allies){let target=null,best=Infinity;for(const e of this.visible){let score=(u.pos.x-e.pos.x)**2+(u.pos.y-e.pos.y)**2;if(e.type===u.base.strong)score*=.35;score*=.6+e.hp/e.maxHp;if(score<best){best=score;target=e;}}this.attack(game,u,target);}this.useFire(game);
  }
  siege(game){this.formationActive=false;for(const u of this.allies)this.attack(game,u,game.castles[1]);}
  defend(game){
    this.formationActive=false;const c=game.castles[0];for(const [i,u]of this.allies.entries()){const ranged=u.base.range>100;this.move(game,u,c.pos.x+(ranged?210:390)+(i%4)*30,c.pos.y+(Math.floor(i/4)%12-6)*36,'hold');}
  }
  regroup(game,changed){if(this.formation(game,changed))this.move(game,game.commander,this.center.x,this.center.y,'hold');else this.defend(game);}
  useFire(game){
    if(game.dragonBond!=='ready')return;let point=null,best=-1;
    for(const e of this.visible){let score=0;for(const other of this.visible)if((e.pos.x-other.pos.x)**2+(e.pos.y-other.pos.y)**2<(game.dragonStat('fireRadius')*.85)**2)score+=other.base.range>100?2:1;if(score>best){best=score;point=e.pos;}}
    if(point&&best>=game.param('ai.fireThreshold',3))game.dragonFire(point.x,point.y);
    else if(this.inputs[10]>.2)game.dragonFire(game.castles[1].pos.x,game.castles[1].pos.y);
  }
}
