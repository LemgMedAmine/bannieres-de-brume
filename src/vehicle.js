"use strict";
class Vehicle {
  static debug = false;
  static nextId = 1;
  get motionKey(){return this.simulationKey??this.id;}
  steer(key,fallback){return this.steering?.[key]??fallback;}
  constructor(x, y) {
    this.id = Vehicle.nextId++;
    this.pos = createVector(x, y); this.previousPos = createVector(x,y); this.vel = createVector(); this.acc = createVector();
    this.maxSpeed = 100; this.maxForce = 260; this.mass = 1; this.radius = 12;
    this.heading = 0; this.integrations = 0; this.alive = true;
    this._force = createVector(); this._sum = createVector(); this.lastForce = createVector();
  }
  forceTo(x, y, arrival = false, slowRadius = 90) {
    const dx = x - this.pos.x, dy = y - this.pos.y, d = Math.hypot(dx, dy);
    const speed = arrival ? this.maxSpeed * Math.min(1, d / Math.max(1, slowRadius*this.steer('arrivalRadiusScale',1))) : this.maxSpeed;
    return this._force.set(d > 0.001 ? dx / d * speed - this.vel.x : -this.vel.x,
      d > 0.001 ? dy / d * speed - this.vel.y : -this.vel.y).mult(this.steer('response',4)).limit(this.maxForce);
  }
  seek(target) { return this.forceTo(target.x, target.y); }
  arrival(target, radius = 90) { return this.forceTo(target.x, target.y, true, radius); }
  flee(target) {
    const dx = this.pos.x - target.x, dy = this.pos.y - target.y, d = Math.hypot(dx, dy);
    return this._force.set(d > 0.001 ? dx / d * this.maxSpeed - this.vel.x : this.maxSpeed,
      d > 0.001 ? dy / d * this.maxSpeed - this.vel.y : 0).mult(4).limit(this.maxForce);
  }
  pursuit(target, evade = false, offsetX = 0, offsetY = 0, predictionLimit = 1.2) {
    const distance = Math.hypot(target.pos.x - this.pos.x, target.pos.y - this.pos.y);
    const prediction = Math.min(predictionLimit*this.steer('predictionScale',1), distance / Math.max(1, this.maxSpeed + target.vel.mag()));
    const x = target.pos.x + target.vel.x * prediction + offsetX;
    const y = target.pos.y + target.vel.y * prediction + offsetY;
    if (!Number.isFinite(x + y)) return this.arrival(target.pos);
    return evade ? this.flee({ x, y }) : this.forceTo(x, y, true, 45);
  }
  wander(dt) {
    this.wanderAngle = (this.wanderAngle || 0) + Math.sin(this.motionKey * 41 + (this.wanderClock = (this.wanderClock || 0) + dt) * this.steer('wanderFrequency',2)) * dt*this.steer('wanderJitter',1);
    const h = this.vel.magSq() > 1 ? this.vel.heading() : this.heading;
    return this._force.set(Math.cos(h) * this.steer('wanderDistance',55) + Math.cos(this.wanderAngle) * this.steer('wanderRadius',35),
      Math.sin(h) * this.steer('wanderDistance',55) + Math.sin(this.wanderAngle) * this.steer('wanderRadius',35)).mult(this.steer('wanderWeight',1)).limit(this.maxForce);
  }
  boundaries(width, height, margin = 35) {
    let x = 0, y = 0;
    if (this.pos.x < margin) x = this.maxForce;
    if (this.pos.x > width - margin) x = -this.maxForce;
    if (this.pos.y < margin) y = this.maxForce;
    if (this.pos.y > height - margin) y = -this.maxForce;
    return this._force.set(x, y).limit(this.maxForce);
  }
  separation(neighbors) {
    let x = 0, y = 0;
    for (const other of neighbors) {
      if (other === this || !other.alive) continue;
      const dx = this.pos.x - other.pos.x, dy = this.pos.y - other.pos.y, d2 = dx * dx + dy * dy;
      const r = (this.radius + other.radius) * 1.65;
      if (d2 < r * r && d2 > 0.001) { x += dx / d2 * 1300; y += dy / d2 * 1300; }
      else if (d2 <= 0.001) { x += this.motionKey < other.motionKey ? -100 : 100; y += 40; }
    }
    return this._force.set(x, y).limit(this.maxForce);
  }
  flock(neighbors) {
    let x = 0, y = 0, vx = 0, vy = 0, n = 0;
    for (const other of neighbors) {
      if (other !== this && other.team === this.team && other.alive) {
        x += other.pos.x; y += other.pos.y; vx += other.vel.x; vy += other.vel.y; n++;
      }
    }
    if (!n) return this._force.set(0, 0);
    return this._force.set((x / n - this.pos.x) * 0.2 + (vx / n - this.vel.x),
      (y / n - this.pos.y) * 0.2 + (vy / n - this.vel.y)).limit(this.maxForce);
  }
  collisionAvoidance(neighbors) {
    let x = 0, y = 0;
    for (const other of neighbors) {
      if (other === this || !other.alive) continue;
      const rx = other.pos.x - this.pos.x, ry = other.pos.y - this.pos.y;
      const vx = other.vel.x - this.vel.x, vy = other.vel.y - this.vel.y;
      const speed2 = vx * vx + vy * vy;
      const t = speed2 > 0.001 ? -(rx * vx + ry * vy) / speed2 : -1;
      if (t > 0 && t < 0.7) {
        const px = rx + vx * t, py = ry + vy * t;
        if (px * px + py * py < (this.radius + other.radius + 8) ** 2) { x -= px * 12; y -= py * 12; }
      }
    }
    return this._force.set(x, y).limit(this.maxForce);
  }
  offsetPursuit(target,offset={x:-90,y:35},predictionLimit=1.2) {return this.pursuit(target,false,offset.x,offset.y,predictionLimit);}
  cohesion(neighbors) {
    let x=0,y=0,n=0;for(const o of neighbors)if(o!==this&&o.team===this.team&&o.alive){x+=o.pos.x;y+=o.pos.y;n++;}
    return n?this.forceTo(x/n,y/n,true,100):this._force.set(0,0);
  }
  alignment(neighbors) {
    let x=0,y=0,n=0;for(const o of neighbors)if(o!==this&&o.team===this.team&&o.alive){x+=o.vel.x;y+=o.vel.y;n++;}
    return n?this._force.set(x/n-this.vel.x,y/n-this.vel.y).mult(3).limit(this.maxForce):this._force.set(0,0);
  }
  pathFollowing(path,radius=35) {
    if(!path||path.length<2)return path?.length?this.arrival(path[0]):this._force.set(0,0);
    const px=this.pos.x+this.vel.x*.5,py=this.pos.y+this.vel.y*.5;let best=Infinity,tx=0,ty=0;
    for(let i=0;i<path.length-1;i++){
      const a=path[i],b=path[i+1],dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy;if(len2<.001)continue;
      const t=Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/len2));const x=a.x+dx*t,y=a.y+dy*t,d2=(x-px)**2+(y-py)**2;
      if(d2<best){best=d2;const ahead=Math.min(1,t+55/Math.sqrt(len2));tx=a.x+dx*ahead;ty=a.y+dy*ahead;}
    }
    return best>radius*radius?this.forceTo(tx,ty):this._force.set(0,0);
  }
  wallFollowing(map,distance=60){
    let best=Infinity,tx=this.pos.x,ty=this.pos.y;
    for(const [x,y,w,h]of map.level.walls){
      const edges=[[x,y,x+w,y],[x+w,y,x+w,y+h],[x+w,y+h,x,y+h],[x,y+h,x,y]];
      for(const [ax,ay,bx,by]of edges){const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;if(l2<1)continue;
        const t=Math.max(0,Math.min(1,((this.pos.x-ax)*dx+(this.pos.y-ay)*dy)/l2)),nx=ax+dx*t,ny=ay+dy*t;
        const d2=(this.pos.x-nx)**2+(this.pos.y-ny)**2;if(d2<best){best=d2;const d=Math.sqrt(l2);tx=nx+dx/d*90+dy/d*distance;ty=ny+dy/d*90-dx/d*distance;}
      }
    }
    return best<500**2?this.forceTo(tx,ty,true,60):this._force.set(0,0);
  }
  flowFollowing(time=0){const a=Math.sin(this.pos.y/260+time*.1)*.8;return this._force.set(Math.cos(a)*this.maxSpeed-this.vel.x,Math.sin(a)*this.maxSpeed-this.vel.y).mult(4).limit(this.maxForce);}
  leaderClearance(leader,side=1){
    if(!leader||leader===this)return this._force.set(0,0);
    const h=leader.travelHeading??leader.heading,nx=-Math.sin(h),ny=Math.cos(h),lateral=(this.pos.x-leader.pos.x)*nx+(this.pos.y-leader.pos.y)*ny;
    const safe=side*(leader.radius+this.radius+38),distance=safe-lateral;
    // Arrival vers le bord du couloir, sans deplacer le leader ou le suiveur.
    return this.forceTo(this.pos.x+nx*distance,this.pos.y+ny*distance,true,35);
  }
  leaderAvoidance(leader,goal,side=1){
    if(!leader||leader===this||!goal)return this._force.set(0,0);
    const gx=goal.x-this.pos.x,gy=goal.y-this.pos.y,length=Math.hypot(gx,gy);
    if(length<12)return this._force.set(0,0);
    const dx=gx/length,dy=gy/length,nx=-dy,ny=dx,time=Math.min(.55,Math.hypot(leader.pos.x-this.pos.x,leader.pos.y-this.pos.y)/Math.max(35,this.maxSpeed));
    const cx=leader.pos.x+leader.vel.x*time,cy=leader.pos.y+leader.vel.y*time,rx=cx-this.pos.x,ry=cy-this.pos.y;
    const along=rx*dx+ry*dy,lateral=rx*nx+ry*ny,r=leader.radius+this.radius+22;
    if(along< -r||along>Math.min(length,Math.max(100,this.vel.mag()*.9))+r||Math.abs(lateral)>r+8)return this._force.set(0,0);
    // Seek tangent : continuer l'assaut en passant sur un cote du commandant.
    return this.forceTo(cx+dx*r*.65+nx*side*(r+20),cy+dy*r*.65+ny*side*(r+20));
  }
  leaderFollowing(leader,offset={x:-100,y:0},clearanceSide=0) {
    if(!leader||leader===this)return this._force.set(0,0);
    if(clearanceSide)return this.leaderClearance(leader,clearanceSide);
    return this.offsetPursuit(leader,offset,.35);
  }
  interpose(a,b) {
    if(!a||!b)return this._force.set(0,0);
    const x=(a.pos.x+b.pos.x)/2,y=(a.pos.y+b.pos.y)/2,t=Math.min(1,Math.hypot(x-this.pos.x,y-this.pos.y)/Math.max(1,this.maxSpeed));
    return this.forceTo(x+(a.vel.x+b.vel.x)*t/2,y+(a.vel.y+b.vel.y)*t/2,true);
  }
  shadow(target) {return this._force.set(this.offsetPursuit(target,{x:-110,y:45})).add(target.vel.x*.35,target.vel.y*.35).limit(this.maxForce);}
  docking(target,heading=0){
    const d2=(target.x-this.pos.x)**2+(target.y-this.pos.y)**2;
    if(d2<15**2)return this._force.set(-this.vel.x*5,-this.vel.y*5).limit(this.maxForce);
    const behind={x:target.x-Math.cos(heading)*65,y:target.y-Math.sin(heading)*65};
    return this.arrival(d2<90**2?target:behind,70);
  }
  hide(threat,obstacles){
    if(!threat)return this._force.set(0,0);let best=Infinity,x=0,y=0;
    for(const o of obstacles){const dx=o.pos.x-threat.pos.x,dy=o.pos.y-threat.pos.y,d=Math.max(1,Math.hypot(dx,dy));const hx=o.pos.x+dx/d*(o.radius+this.radius+25),hy=o.pos.y+dy/d*(o.radius+this.radius+25),d2=(hx-this.pos.x)**2+(hy-this.pos.y)**2;if(d2<best){best=d2;x=hx;y=hy;}}
    return best<Infinity?this.forceTo(x,y,true):this.flee(threat.pos);
  }
  explore(map,dt){
    if(!this.forageGoal||(this.forageGoal.x-this.pos.x)**2+(this.forageGoal.y-this.pos.y)**2<50**2){this.forageIndex=(this.forageIndex||0)+1;this.forageGoal=map.nearestFree(100+((this.id*317+this.forageIndex*641)%(map.width-200)),150+((this.id*173+this.forageIndex*479)%(map.height-300)));}
    const force=this.seek(this.forageGoal);return force.add(Math.sin(dt+this.id)*2,0).limit(this.maxForce);
  }
  applyForce(force) {
    if (!Number.isFinite(force.x + force.y)) return;
    this.acc.x += force.x / Math.max(0.001, this.mass); this.acc.y += force.y / Math.max(0.001, this.mass);
  }
  applyBehaviors() { this.applyForce(this._sum.set(0, 0)); }
  update(dt) {
    this.previousPos.set(this.pos);
    this.lastForce.set(this.acc);
    this.vel.x += this.acc.x * dt; this.vel.y += this.acc.y * dt;
    this.vel.limit(this.maxSpeed);
    this.pos.x += this.vel.x * dt; this.pos.y += this.vel.y * dt;
    this.acc.set(0, 0); this.integrations++;
    if (this.vel.magSq() > 0.5) this.heading = this.vel.heading();
    if (!Number.isFinite(this.pos.x + this.pos.y)) { this.pos.set(100, 100); this.vel.set(0, 0); }
  }
  show(renderer) {
    push(); renderer.entity(this); pop();
  }
}
