"use strict";
class LetterSoldier extends Vehicle {
  constructor(target,index,reduced=false){
    const seed=n=>{const x=Math.sin(n*127.1+42)*43758.5453;return x-Math.floor(x);};
    super(reduced?target.x:seed(index+1)*1100,reduced?target.y:seed(index+839)*390);
    this.target=createVector(target.x,target.y);this.destination=this.target.copy();this.radius=3;this.maxSpeed=240+seed(index+71)*100;this.maxForce=1200;this.type=index%9===0?'archer':'infantry';this.phase=seed(index+2)*8;this.team=target.team;this.index=index;
  }
  applyBehaviors(pointer){
    this._sum.set(this.arrival(this.destination,55));
    if(pointer&&Math.hypot(this.pos.x-pointer.x,this.pos.y-pointer.y)<65)this._sum.add(this.flee(pointer).mult(1.7));
    this.applyForce(this._sum.limit(this.maxForce));
  }
  show(context,atlas,alpha){
    const x=this.previousPos.x+(this.pos.x-this.previousPos.x)*alpha,y=this.previousPos.y+(this.pos.y-this.previousPos.y)*alpha;
    const moving=this.vel.magSq()>25,frame=moving?Math.floor(this.phase)%8:null,image=atlas.getRender(this.type,this.team,frame,.4);
    context.save();context.translate(x,y);if(moving&&this.vel.x<-8)context.scale(-1,1);context.drawImage(image,-6.6,-17.5,13.2,16.4);context.restore();
  }
  update(dt){super.update(dt);this.phase+=dt*this.vel.mag()*.065;}
}
