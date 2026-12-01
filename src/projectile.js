"use strict";
class Projectile extends Vehicle {
  constructor(source,target,game) {
    super(source.pos.x,source.pos.y);this.source=source;this.team=source.team;this.magic=source.type==='mage';this.target=target;
    this.maxSpeed=game.developer.get(this.magic?'projectile.magicSpeed':'projectile.arrowSpeed',this.magic?310:440);this.maxForce=2400;this.radius=4;this.life=2.5;this.age=0;
    const travel=Math.hypot(target.pos.x-this.pos.x,target.pos.y-this.pos.y)/this.maxSpeed;
    const spread=(1-game.weather.accuracy*game.developer.get('projectile.accuracy',1))*(this.magic?90:180);
    this.aim=createVector(target.pos.x+target.vel.x*travel+(game.random()-.5)*spread,target.pos.y+target.vel.y*travel+(game.random()-.5)*spread);
    this.damage=source instanceof Castle?game.castleStat(source,'damage'):game.unitStat(source,'damage');this.life=Math.max(2.5,travel+1);
    if(target.type===source.base.strong)this.damage*=1.45;
    this.vel.set(this.aim.x-this.pos.x,this.aim.y-this.pos.y).setMag(this.maxSpeed);
  }
  applyBehaviors() {this.applyForce(this.seek(this.aim));}
  update(dt,game) {
    this.maxSpeed=game.developer.get(this.magic?'projectile.magicSpeed':'projectile.arrowSpeed',this.magic?310:440);
    super.update(dt);this.life-=dt;this.age+=dt;
    let hit=null;
    for(const unit of game.grid.query(this.pos.x,this.pos.y,this.magic?27:20,game.projectileQuery))if(unit.team!==this.team&&unit.alive){hit=unit;break;}
    if(!hit)for(const castle of game.castles)if(castle.alive&&castle.team!==this.team&&(castle.pos.x-this.pos.x)**2+(castle.pos.y-this.pos.y)**2<=castle.radius**2){hit=castle;break;}
    if(hit){
      if(this.magic){const radius=game.developer.get('projectile.magicRadius',62);for(const unit of game.grid.query(this.pos.x,this.pos.y,radius,game.splashQuery))if(unit.team!==this.team)unit.takeDamage(this.damage*.8,true,game,this.source);for(const castle of game.castles)if(castle.alive&&castle.team!==this.team&&Math.hypot(castle.pos.x-this.pos.x,castle.pos.y-this.pos.y)<=radius+castle.radius)castle.takeDamage(this.damage*.8,true,game,this.source);}
      else hit.takeDamage(this.damage,false,game,this.source);
      if(this.magic)game.effect(this.pos.x,this.pos.y,'spell',hit.team,{angle:this.heading});this.alive=false;
    }else if(this.life<=0||(this.pos.x-this.aim.x)**2+(this.pos.y-this.aim.y)**2<14**2||game.map.isBlocked(this.pos.x,this.pos.y,0,true)){
      game.effect(this.pos.x,this.pos.y,'miss',this.team,{angle:this.heading});this.alive=false;
    }
  }
}
