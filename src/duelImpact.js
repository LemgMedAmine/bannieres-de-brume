"use strict";
class DuelImpact extends Vehicle {
  constructor(x,y,damage=0,parry=false){
    super(x,y);this.life=parry?.35:.5;this.damage=damage;this.parry=parry;this.maxSpeed=0;
  }
  update(dt){super.update(dt);this.life-=dt;this.alive=this.life>0;}
}
