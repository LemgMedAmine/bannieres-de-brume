"use strict";
class BattleMap {
  constructor(level) {
    this.level = level; this.width = Config.world.width; this.height = Config.world.height;
    this.obstacles = [];this.structures=[]; this.blockedRects = [...BattleMap.waterRects(level), ...level.walls];
    for (const [x,y,r] of level.rocks) this.obstacles.push(new Obstacle(x,y,r,'rock'));
    for (const [x,y,count] of level.groves) {
      for (let i = 0; i < count; i++) {
        const a = i * 2.399, d = (30 + Math.sqrt(i) * 46)*(level.scale||1);
        this.obstacles.push(new Obstacle(x + Math.cos(a)*d, y + Math.sin(a)*d, 21 + i%3*4, 'tree'));
      }
    }
    this.points = level.points.map(p => ({ ...p, control: 0, owner: -1 }));
  }
  static waterRects(level){
    let water=level.water.map(r=>r.slice());for(const [bx,by,bw,bh]of level.bridges){const next=[];for(const [x,y,w,h]of water){const l=Math.max(x,bx),t=Math.max(y,by),r=Math.min(x+w,bx+bw),b=Math.min(y+h,by+bh);if(l>=r||t>=b){next.push([x,y,w,h]);continue;}if(t>y)next.push([x,y,w,t-y]);if(b<y+h)next.push([x,b,w,y+h-b]);if(l>x)next.push([x,t,l-x,b-t]);if(r<x+w)next.push([r,t,x+w-r,b-t]);}water=next;}return water;
  }
  isBlocked(x, y, radius = 14,ignoreStructures=false) {
    if (x < radius || y < radius || x > this.width-radius || y > this.height-radius) return true;
    for (const [rx,ry,w,h] of this.blockedRects) if (x > rx-radius && x < rx+w+radius && y > ry-radius && y < ry+h+radius) return true;
    for (const o of this.obstacles) if ((o.pos.x-x)**2 + (o.pos.y-y)**2 < (o.radius+radius)**2) return true;
    if(!ignoreStructures)for(const c of this.structures)if((c.pos.x-x)**2+(c.pos.y-y)**2<(c.radius+radius)**2)return true;
    return false;
  }
  lineClear(a, b, radius = 0) {
    const d = Math.hypot(b.x-a.x,b.y-a.y), n = Math.max(1,Math.ceil(d/18));
    for (let i = 1; i < n; i++) if (this.isBlocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,radius)) return false;
    return true;
  }
  nearestFree(x, y, radius = 16) {
    x = Math.max(30,Math.min(this.width-30,x)); y = Math.max(30,Math.min(this.height-30,y));
    if (!this.isBlocked(x,y,radius)) return { x,y };
    for (let ring=24;ring<900;ring+=24) for (let i=0;i<20;i++) {
      const px=x+Math.cos(i*Math.PI/10)*ring, py=y+Math.sin(i*Math.PI/10)*ring;
      if (!this.isBlocked(px,py,radius)) return {x:px,y:py};
    }
    return {...this.level.spawn};
  }
  avoidance(unit) {
    let fx=0,fy=0;
    const look=0.38, px=unit.pos.x+unit.vel.x*look, py=unit.pos.y+unit.vel.y*look;
    for (let i=0;i<this.obstacles.length+this.structures.length;i++) {
      const o=i<this.obstacles.length?this.obstacles[i]:this.structures[i-this.obstacles.length];
      if(o===unit.target&&o instanceof Castle)continue;
      const dx=px-o.pos.x, dy=py-o.pos.y, d=Math.hypot(dx,dy), r=o.radius+unit.radius+28;
      if (d<r) { fx+=dx/Math.max(1,d)*(r-d)*22; fy+=dy/Math.max(1,d)*(r-d)*22; }
    }
    for (const [x,y,w,h] of this.blockedRects) {
      const cx=Math.max(x,Math.min(x+w,px)), cy=Math.max(y,Math.min(y+h,py));
      const dx=px-cx,dy=py-cy,d=Math.hypot(dx,dy),r=unit.radius+28;
      if (d<r && d>0.001) {fx+=dx/d*(r-d)*24;fy+=dy/d*(r-d)*24;}
    }
    return unit._force.set(fx,fy).limit(unit.maxForce);
  }
  resolve(unit, previousX, previousY) {
    if (!this.isBlocked(unit.pos.x,unit.pos.y,unit.radius)) return;
    // Résolution explicite des contacts, après la locomotion, jamais dans le rendu.
    if (!this.isBlocked(unit.pos.x,previousY,unit.radius)) {unit.pos.y=previousY;unit.vel.y=0;}
    else if (!this.isBlocked(previousX,unit.pos.y,unit.radius)) {unit.pos.x=previousX;unit.vel.x=0;}
    else {unit.pos.set(previousX,previousY);unit.vel.mult(-0.12);}
  }
  canDeploy(x,y) {
    const d=this.level.deploy;
    return x>=d.x && x<=d.x+d.w && y>=d.y && y<=d.y+d.h && !this.isBlocked(x,y,18);
  }
}
