"use strict";
class AdaptiveEnemy {
  constructor(){this.timer=0;this.tactic='Garde des accès';this.observed=[];this.goal=createVector();}
  update(game,dt){
    this.timer-=dt;if(this.timer>0)return;this.timer=game.param('ai.defenseTime',1.8);const castle=game.castles[1],observed=this.observed;observed.length=0;let cx=0,cy=0,ranged=0;
    const enemies=game.units.filter(u=>u.alive&&u.team===1);
    for(const u of game.units)if(u.alive&&u.team===0&&enemies.some(e=>(e.pos.x-u.pos.x)**2+(e.pos.y-u.pos.y)**2<(game.unitStat(e,'sight')*game.weather.sight)**2)){observed.push(u);cx+=u.pos.x;cy+=u.pos.y;if(u.base.range>100)ranged++;}
    cx/=Math.max(1,observed.length);cy/=Math.max(1,observed.length);let spread=0;for(const u of observed)spread+=Math.hypot(u.pos.x-cx,u.pos.y-cy);spread/=Math.max(1,observed.length);
    const compact=observed.length>game.param('ai.compactCount',12)&&spread<game.param('ai.compactRadius',230),rangeHeavy=ranged>observed.length*.5,counter=game.time>game.param('ai.counterTime',85)&&enemies.length>game.units.filter(u=>u.alive&&!u.team).length*1.2;
    this.tactic=counter?'Contre-attaque':compact?'Mages contre rangs serrés':rangeHeavy?'Cavalerie contre tireurs':cy>castle.pos.y+200?'Couverture du flanc sud':'Garde du flanc nord';
    for(const [i,u]of enemies.entries()){
      let gx,gy;
      if(counter){game.castles[0].contactPoint(u.pos,this.goal,180+(i%5)*35,(i%7-3)*.12);gx=this.goal.x;gy=this.goal.y;}
      else {const angle=Math.PI+(i%15-7)*.12,r=u.type==='cavalry'?420:u.base.range>100?200:330;gx=castle.pos.x+Math.cos(angle)*r;gy=castle.pos.y+Math.sin(angle)*r+(observed.length?Math.max(-170,Math.min(170,(cy-castle.pos.y)*.3)):220);}
      const p=game.map.nearestFree(gx,gy,u.radius);if(!u.order||(u.order.x-p.x)**2+(u.order.y-p.y)**2>100**2){u.order={...p,mode:counter?'charge':'hold'};u.followFormation=false;u.path=[];u.pathIndex=0;u.pathTimer=0;}
      let preferred=null,best=Infinity;for(const other of observed){let score=(u.pos.x-other.pos.x)**2+(u.pos.y-other.pos.y)**2;if(other.type===u.base.strong||rangeHeavy&&u.type==='cavalry'&&other.base.range>100)score*=.3;if(compact&&u.type==='mage')score*=.5+Math.hypot(other.pos.x-cx,other.pos.y-cy)/300;if(score<best){best=score;preferred=other;}}u.preferredTargetId=preferred?.id??null;
    }
  }
}
