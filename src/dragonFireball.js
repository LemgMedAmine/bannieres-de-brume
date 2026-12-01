"use strict";
class DragonFireball extends Vehicle {
  constructor(source,aim,empowered=false,game=null){
    super(source.pos.x+source.facing*140,source.pos.y);this.source=source;this.aim=createVector(aim.x,aim.y);this.empowered=empowered;this.team=empowered?0:2;
    this.maxSpeed=game?game.dragonStat(empowered?'fireSpeed':'wildSpeed'):empowered?720:430;this.maxForce=3000;this.radius=empowered?30:12;this.blastRadius=game?game.dragonStat(empowered?'fireRadius':'wildRadius'):empowered?Config.dragon.fireRadius:Config.dragon.wildRadius;
    this.age=0;this.previousAge=0;this.duration=Math.hypot(aim.x-this.pos.x,aim.y-this.pos.y)/this.maxSpeed;this.life=this.duration+1;this.detonated=false;this.candidates=[];
    const dx=aim.x-this.pos.x,dy=aim.y-this.pos.y,d=Math.max(.001,Math.hypot(dx,dy));this.vel.set(dx/d*this.maxSpeed,dy/d*this.maxSpeed);
  }
  applyBehaviors(){this.applyForce(this.seek(this.aim));}
  update(dt,game){
    const dx=this.aim.x-this.pos.x,dy=this.aim.y-this.pos.y;super.update(dt);this.previousAge=this.age;this.age+=dt;this.life-=dt;
    const afterX=this.aim.x-this.pos.x,afterY=this.aim.y-this.pos.y;
    if(dx*dx+dy*dy<=(this.maxSpeed*dt+8)**2||dx*afterX+dy*afterY<=0||this.life<=0)this.explode(game);
  }
  explode(game){
    if(this.detonated)return;this.detonated=true;this.alive=false;
    const damage=game.dragonStat(this.empowered?'fireDamage':'wildDamage')*game.settings.damage;
    this.blastRadius=game.dragonStat(this.empowered?'fireRadius':'wildRadius');
    for(const u of game.grid.query(this.aim.x,this.aim.y,this.blastRadius,this.candidates)){
      if(!u.alive||this.empowered&&u.team!==1)continue;
      const distance=Math.hypot(u.pos.x-this.aim.x,u.pos.y-this.aim.y),falloff=1-.35*Math.min(1,distance/this.blastRadius);
      u.takeDamage(damage*falloff,true,game,this.source);
    }
    for(const castle of game.castles)if(castle.alive&&(!this.empowered||castle.team===1)&&Math.hypot(castle.pos.x-this.aim.x,castle.pos.y-this.aim.y)<=this.blastRadius+castle.radius)castle.takeDamage(damage,true,game,this.source);
    game.effect(this.aim.x,this.aim.y,'scorch',this.team,{radius:this.blastRadius});
    game.effect(this.aim.x,this.aim.y,'firestorm',this.team,{radius:this.blastRadius});
  }
}
