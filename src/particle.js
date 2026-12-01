"use strict";
class Particle extends Vehicle {
  constructor(x,y,kind,team=0,options={}) {
    super(x,y);this.kind=kind;this.team=team;this.angle=options.angle||0;this.power=options.power||1;
    this.type=options.type||null;this.facing=options.facing||1;
    this.effectRadius=options.radius||0;this.ground=kind==='stain'||kind==='fall'||kind==='scorch';
    this.life=kind==='scorch'?10:kind==='firestorm'?1.6:kind==='stain'?6:kind==='fall'?2.4:kind==='spell'?.65:kind==='blood'?.55:kind==='cast'?.3:.32;this.duration=this.life;
    this.previousLife=this.life;this.maxSpeed=0;this.maxForce=0;
    // Géométrie locale déterministe : aucun tirage dans la RNG du combat.
    this.bits=[];const count=kind==='firestorm'?28:kind==='blood'?9:kind==='spell'?14:8;
    for(let i=0;i<count;i++){
      const sample=Math.abs(Math.sin(x*.17+y*.31+i*127.1+this.angle)*43758.5453)%1;
      this.bits.push({angle:this.angle+(kind==='blood'?(sample-.5)*1.9:i/count*Math.PI*2),speed:24+sample*64,size:1.2+sample*2.4,delay:sample*.06});
    }
  }
  applyBehaviors() {this.applyForce(this._force.set(0,0));}
  update(dt) {super.update(dt);this.previousLife=this.life;this.life-=dt;this.alive=this.life>0;}
}
