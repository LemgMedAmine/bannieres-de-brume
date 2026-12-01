"use strict";
class DragonHeart extends Vehicle {
  constructor(x,y){super(x,y);this.team=0;this.radius=Config.dragon.pickupRadius;this.maxSpeed=0;this.maxForce=0;this.age=0;this.previousAge=0;}
  update(dt){super.update(dt);this.previousAge=this.age;this.age+=dt;}
}
