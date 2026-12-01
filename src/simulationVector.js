"use strict";
class SimulationVector {
  constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}
  set(x,y=0,z=0){if(typeof x==='object'){this.x=x.x||0;this.y=x.y||0;this.z=x.z||0;}else{this.x=x||0;this.y=y||0;this.z=z||0;}return this;}
  copy(){return new SimulationVector(this.x,this.y,this.z);}
  add(x,y=0,z=0){if(typeof x==='object'){this.x+=x.x;this.y+=x.y;this.z+=x.z||0;}else{this.x+=x;this.y+=y;this.z+=z;}return this;}
  sub(x,y=0,z=0){if(typeof x==='object'){this.x-=x.x;this.y-=x.y;this.z-=x.z||0;}else{this.x-=x;this.y-=y;this.z-=z;}return this;}
  mult(n){this.x*=n;this.y*=n;this.z*=n;return this;}
  div(n){if(n!==0){this.x/=n;this.y/=n;this.z/=n;}return this;}
  magSq(){return this.x*this.x+this.y*this.y+this.z*this.z;}
  mag(){return Math.sqrt(this.magSq());}
  normalize(){const length=this.mag();if(length!==0)this.mult(1/length);return this;}
  setMag(n){return this.normalize().mult(n);}
  limit(n){const squared=this.magSq();if(squared>n*n)this.div(Math.sqrt(squared)).mult(n);return this;}
  heading(){return Math.atan2(this.y,this.x);}
  dist(v){const x=v.x-this.x,y=v.y-this.y,z=(v.z||0)-this.z;return Math.sqrt(x*x+y*y+z*z);}
  dot(v){return this.x*v.x+this.y*v.y+this.z*(v.z||0);}
  rotate(angle){const x=this.x,c=Math.cos(angle),s=Math.sin(angle);this.x=x*c-this.y*s;this.y=x*s+this.y*c;return this;}
}
