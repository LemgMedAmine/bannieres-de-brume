"use strict";
class CommandMarker extends Vehicle {
  constructor(x,y,valid=true,kind='move'){super(x,y);this.valid=valid;this.kind=kind;this.duration=.85;this.life=this.duration;this.maxSpeed=0;this.maxForce=0;}
  applyBehaviors(){this.applyForce(this._force.set(0,0));}
  update(dt){super.update(dt);this.life-=dt;this.alive=this.life>0;}
}
