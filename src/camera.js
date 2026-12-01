"use strict";
class Camera extends Vehicle {
  constructor(){super(850,680);this.zoom=1.05;this.locked=false;this.maxSpeed=1500;this.maxForce=7000;this.viewport={w:1000,h:700};this.pan={x:0,y:0};this.world={...Config.world};}
  project(point){return {x:(point.x-this.pos.x)*this.zoom+this.viewport.w/2,y:(point.y*.62-this.pos.y)*this.zoom+this.viewport.h/2};}
  unproject(x,y){return {x:(x-this.viewport.w/2)/this.zoom+this.pos.x,y:((y-this.viewport.h/2)/this.zoom+this.pos.y)/.62};}
  get minZoom(){if(this.allowOverview)return Math.min(this.viewport.w/this.world.width,this.viewport.h/(this.world.height*.62));return Math.max(.35,(this.viewport.w+1)/this.world.width,(this.viewport.h+1)/(this.world.height*.62));}
  constrain(){
    this.zoom=Math.max(this.minZoom,Math.min(Math.max(2.2,this.minZoom),this.zoom));
    const hx=this.viewport.w/(2*this.zoom),hy=this.viewport.h/(2*this.zoom),x=hx>this.world.width/2?this.world.width/2:Math.max(hx,Math.min(this.world.width-hx,this.pos.x)),y=hy>this.world.height*.31?this.world.height*.31:Math.max(hy,Math.min(this.world.height*.62-hy,this.pos.y));
    if(x!==this.pos.x){this.pos.x=x;this.vel.x=0;}if(y!==this.pos.y){this.pos.y=y;this.vel.y=0;}
  }
  setZoom(value){this.zoom=value;this.constrain();}
  center(point){this.pos.set(point.x,point.y*.62);this.vel.set(0,0);this.constrain();}
  deploymentView(point,units=null){
    if(units?.some(u=>u.team===0&&u.alive)){const allies=units.filter(u=>u.team===0&&u.alive),xs=allies.map(u=>u.pos.x),ys=allies.map(u=>u.pos.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);this.zoom=Math.max(this.minZoom,Math.min(1.05,this.viewport.w/(x1-x0+180),this.viewport.h/((y1-y0+180)*.62)));this.center({x:(x0+x1)/2,y:(y0+y1)/2});return;}
    this.zoom=Math.max(this.minZoom,Math.min(1.05,this.viewport.w/650));this.center(point);
    this.pos.x+=Math.min(160,Math.max(0,(this.viewport.w/this.zoom-850)/2));this.constrain();
  }
  applyBehaviors(game){
    this._sum.set(0,0);
    if(!game.commander.alive)this.locked=false;
    if(this.locked)this._sum.add(this.forceTo(game.commander.pos.x,game.commander.pos.y*.62,true,130));
    else this._sum.set((this.pan.x*1050/this.zoom-this.vel.x)*9,(this.pan.y*1050/this.zoom-this.vel.y)*9).limit(this.maxForce);
    this.applyForce(this._sum);
  }
  update(dt){super.update(dt);this.constrain();}
  zoomBy(delta){this.setZoom(this.zoom*delta);}
}
