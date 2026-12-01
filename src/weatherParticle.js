"use strict";
class WeatherParticle extends Vehicle {
  constructor(x,y,kind,index){
    super(x,y);this.kind=kind;this.index=index;this.maxSpeed=1500;this.maxForce=12000;this.radius=1;this.age=0;this.cycle=0;
    this.depth=.4+(index%7)/7;this.seed=(Math.sin(index*127.1+311.7)*43758.5453)%1;this.seed=Math.abs(this.seed);
  }
  configure(kind,layer){
    this.kind=kind;this.age=this.seed*.8;this.cycle=0;this.ripple=kind==='rain'&&this.index%12===0;
    this.pos.set(this.seed*layer.width,((this.index*.61803398875)%1)*layer.height);
    if(this.ripple){const p=layer.camera.unproject(this.pos.x,this.pos.y);this.pos.set(p.x,p.y);}
    this.previousPos.set(this.pos);this.vel.set(0,0);this.acc.set(0,0);this.maxSpeed=this.ripple?0:1500;
    this.applyBehaviors(layer);this.vel.set(this.acc).mult(.125).limit(this.maxSpeed);this.acc.set(0,0);
  }
  applyBehaviors(layer){
    const t=layer.time+this.index*.73;let vx=0,vy=0;
    if(this.kind==='rain'&&!this.ripple){vx=-170*this.depth;vy=630+this.depth*340;}
    else if(this.kind==='snow'){vx=25+Math.sin(t*.8)*26+Math.sin(t*.23)*35;vy=25+this.depth*44;}
    else if(this.kind==='wind'){vx=175+this.depth*135+Math.sin(t*.7)*48;vy=Math.sin(t*.9)*23+9;}
    else if(this.kind==='fog'){vx=9+this.depth*13;vy=Math.sin(t*.08)*2;}
    else if(this.kind==='cloudy'){vx=7+this.depth*9;vy=2;}
    else if(this.kind==='sun'){vx=8+Math.sin(t*.4)*7;vy=-9-this.depth*9;}
    const force=this._force.set((vx-this.vel.x)*8,(vy-this.vel.y)*8).limit(this.maxForce);this.applyForce(force);
  }
  update(dt,layer){
    super.update(dt);this.age+=dt;
    if(this.ripple){
      if(this.age>.8){this.age-=.8;this.cycle++;const x=((this.seed+this.cycle*.381966)%1)*layer.width,y=((this.index*.618+this.cycle*.2718)%1)*layer.height;const p=layer.camera.unproject(x,y);this.pos.set(p.x,p.y);this.previousPos.set(this.pos);}
      return;
    }
    const margin=this.kind==='fog'||this.kind==='cloudy'?700:65;
    if(this.pos.y>layer.height+margin)this.pos.y=-margin;
    if(this.pos.y< -margin)this.pos.y=layer.height+margin;
    if(this.pos.x>layer.width+margin)this.pos.x=-margin;
    if(this.pos.x< -margin)this.pos.x=layer.width+margin;
  }
}
