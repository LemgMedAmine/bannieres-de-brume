"use strict";
class Dragon extends Vehicle {
  constructor(x,y){
    super(x,y);this.team=2;this.radius=55;this.maxSpeed=96;this.maxForce=110;this.heading=.4;this.vel.set(35,15);
    this.flightPhase=0;this.previousFlightPhase=0;this.facing=1;this.state='errance';this.bound=false;
    this.thinkTimer=1;this.attackTimer=3;this.castTime=0;this.previousCastTime=0;this.castDuration=.7;
    this.aim=createVector(x,y);this.empowered=false;this.candidates=[];
    this.roamGoal=createVector(x,y);this.roamTimer=0;this.roamIndex=0;
  }
  bind(){this.bound=true;this.team=0;this.castTime=0;this.state='lie';}
  commandFire(x,y,game){this.aim.set(x,y);this.empowered=true;this.castDuration=game?game.dragonStat('castTime'):1.1;this.castTime=this.castDuration;this.previousCastTime=this.castDuration;this.state='incantation';}
  decide(game,dt){
    this.attackTimer=Math.max(0,this.attackTimer-dt);this.thinkTimer-=dt;this.previousCastTime=this.castTime;
    if(this.castTime>0){
      this.castTime=Math.max(0,this.castTime-dt);
      if(this.castTime===0){game.projectiles.push(new DragonFireball(this,this.aim,this.empowered,game));this.attackTimer=game.dragonStat('cooldown')*(.7+game.random()*.6);this.state=this.bound?'lie':'errance';}
      return;
    }
    if(this.bound||this.thinkTimer>0||this.attackTimer>0)return;
    this.thinkTimer=.8+game.random()*.9;
    const nearby=game.grid.query(this.pos.x,this.pos.y,game.dragonStat('sight'),this.candidates);
    // Tirage uniforme parmi tous les soldats vivants, sans préférence de camp.
    if(!nearby.length||game.random()>=game.dragonStat('chance'))return;
    const target=nearby[Math.floor(game.random()*nearby.length)];
    this.aim.set(target.pos);this.empowered=false;this.castDuration=game.dragonStat('wildCastTime');this.castTime=this.castDuration;this.previousCastTime=this.castDuration;this.state='souffle';
  }
  applyBehaviors(game,dt){
    // Le dragon vole : les reliefs au sol ne bloquent pas son errance.
    this.maxSpeed=game.dragonStat('speed');this.maxForce=game.dragonStat('force');this.wingRate=game.dragonStat('wingRate');
    this._sum.set(this.wander(dt));
    this.roamTimer-=dt;
    if(this.roamTimer<=0||this.pos.dist(this.roamGoal)<160){
      const routes=[[.27,.32],[.68,.28],[.77,.70],[.35,.74],[.5,.5]],point=routes[this.roamIndex++%routes.length];
      this.roamGoal.set(game.map.width*point[0],game.map.height*point[1]);this.roamTimer=this.steer('dragonRoamTime',20)+game.random()*10;
    }
    this._sum.add(this.arrival(this.roamGoal,180).mult(this.steer('dragonRoamWeight',.8)));
    if(this.castTime>0)this._sum.add(this._force.set(-this.vel.x*2,-this.vel.y*2));
    this._sum.add(this.boundaries(game.map.width,game.map.height,300).mult(this.steer('dragonBoundaryWeight',3)));
    this.applyForce(this._sum.limit(this.maxForce));
  }
  update(dt){
    super.update(dt);this.previousFlightPhase=this.flightPhase;this.flightPhase=(this.flightPhase+dt*4.2*(this.wingRate??1));
    if(this.flightPhase>Math.PI*200){this.flightPhase-=Math.PI*200;this.previousFlightPhase-=Math.PI*200;}
    const dx=this.castTime>0?this.aim.x-this.pos.x:this.vel.x;if(Math.abs(dx)>4)this.facing=dx<0?-1:1;
  }
}
