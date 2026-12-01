"use strict";
class Formation {
  constructor() { this.layouts={};this.shapes={all:'line'}; this.spacing=45;this.angle=0;this.shape='line';this.scope='all';this.deploymentFrame={rear:{scale:1,x:0,y:0},circle:{scale:1,x:0,y:0}}; }
  get deploymentScale(){return Math.min(this.deploymentFrame.rear.scale,this.deploymentFrame.circle.scale);}
  members(game,scope=this.scope) { return game.units.filter(u=>u.team===0&&u.type!=='commander'&&u.alive&&(scope==='all'||u.type===scope)); }
  offsets(count,shape=this.shape) {
    const points=[],s=this.spacing;
    for(let i=0;i<count;i++){
      let x=0,y=0;
      if(shape==='line'){const rows=Math.ceil(count/10),cols=Math.ceil(count/rows);x=-95-Math.floor(i/cols)*s;y=(i%cols-(cols-1)/2)*s;}
      else if(shape==='column'){x=-80-i*s;y=0;}
      else if(shape==='wedge'){const row=Math.floor((i+1)/2);x=-85-row*s;y=(i%2?1:-1)*row*s;}
      else if(shape==='circle'){const a=i/Math.max(1,count)*Math.PI*2,r=Math.max(85,count*s/(Math.PI*2));x=Math.cos(a)*r;y=Math.sin(a)*r;}
      const a=this.angle*Math.PI/180;points.push({x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a),centered:shape==='circle'});
    }
    return points;
  }
  apply(game,shape=this.shape,scope=this.scope) {
    this.shape=shape;this.scope=scope;this.shapes[scope]=shape;
    const members=this.members(game,scope),offsets=this.offsets(members.length,shape);
    members.forEach((unit,i)=>{unit.slot=offsets[i];unit.pathTimer=0;});
    this.layouts[scope]=members.map(u=>({...u.slot}));
  }
  custom(game,index,x,y) {
    const unit=this.members(game)[index];if(!unit)return;
    unit.slot={...unit.slot,x,y};unit.pathTimer=0;
    this.layouts[this.scope]=this.members(game).map(u=>({...u.slot}));
  }
  activeCount(game,scope=this.scope){return this.members(game,scope).filter(u=>u.followFormation).length;}
  rearShift(game,members=null){
    let front=-Infinity;
    for(const u of members||game.units)if(u.team===0&&u.type!=='commander'&&u.alive&&!u.slot?.centered&&(members||u.followFormation))front=Math.max(front,u.slot?.x??-100);
    return Number.isFinite(front)?Math.max(0,front+90):0;
  }
  fitToCamp(game,members){
    const rear=members.filter(u=>!u.slot?.centered),circle=members.filter(u=>u.slot?.centered);
    return {rear:this.fitGroupToCamp(game,rear,false),circle:this.fitGroupToCamp(game,circle,true)};
  }
  fitGroupToCamp(game,members,centered){
    if(!members.length)return {scale:1,x:0,y:0};
    const d=game.level.deploy,c=game.commander.pos,h=game.commander.travelHeading;
    const co=Math.cos(h),si=Math.sin(h),shift=centered?0:this.rearShift(game,members);
    const left=d.x+24,right=d.x+d.w-24,top=d.y+24,bottom=d.y+d.h-24;
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(const u of members){
      const s=u.slot||{x:-100,y:0},x=(s.x-shift)*co-s.y*si,y=(s.x-shift)*si+s.y*co;
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    }
    let scale=1;
    if(minX<0)scale=Math.min(scale,(c.x-left)/-minX);
    if(maxX>0)scale=Math.min(scale,(right-c.x)/maxX);
    if(minY<0)scale=Math.min(scale,(c.y-top)/-minY);
    if(maxY>0)scale=Math.min(scale,(bottom-c.y)/maxY);
    if(centered)return {scale:Math.max(0,scale),x:0,y:0};
    // Au bord du camp, décaler le groupe entier pour conserver ses espacements.
    const maxScale=Math.min(1,(right-left)/Math.max(1,maxX-minX),(bottom-top)/Math.max(1,maxY-minY));
    scale=Math.min(maxScale,Math.max(.6,scale));
    const x=Math.max(left-minX*scale,Math.min(right-maxX*scale,c.x));
    const y=Math.max(top-minY*scale,Math.min(bottom-maxY*scale,c.y));
    return {scale,x:x-c.x,y:y-c.y};
  }
  activate(game,scope=this.scope){
    if(!['deployment','battle','paused'].includes(game.phase)||!game.commander.alive)return false;
    const members=this.members(game,scope);if(!members.length){game.message('Aucune troupe dans ce groupe.');return false;}
    if(game.phase==='deployment'){
      const active=this.members(game,'all').filter(u=>u.followFormation&&!members.includes(u));
      const frame=this.fitToCamp(game,[...active,...members]);
      if(Math.min(frame.rear.scale,frame.circle.scale)<.6){
        game.message(frame.circle.scale<.6?'Placez le commandant vers le centre du camp, réduisez l’espacement du cercle ou activez-le en bataille.':'Formation trop étendue pour le camp. Réduisez l’espacement ou activez-la en bataille.');
        return false;
      }
      this.deploymentFrame=frame;
    }
    if(scope==='all')game.chargeMode=false;
    for(const u of members){u.followFormation=true;u.yieldTime=0;u.passageState='libre';u.order=null;u.target=null;u.behaviorOverride=null;u.manualUntil=0;u.path=[];u.pathIndex=0;u.pathTimer=0;u.routeGoal.set(-10000,-10000);}
    game.message('Formation activée : '+members.length+' troupe(s) rejoignent le commandant.'+(game.phase==='deployment'&&this.deploymentScale<.99?' Formation resserrée dans la zone.':''));return true;
  }
  holdPosition(unit){
    unit.followFormation=false;unit.yieldTime=0;unit.passageState='libre';
    unit.order={x:unit.pos.x,y:unit.pos.y,mode:'hold'};
    unit.state='tenir';unit.goal.set(unit.pos);unit.path=[];unit.pathIndex=0;unit.pathTimer=0;
  }
  release(game,scope=this.scope){
    for(const u of this.members(game,scope)){this.holdPosition(u);if(game.phase==='deployment')u.facing=game.commander.facing;}
    game.message('Placement libre : les troupes du groupe restent à leur position.');
  }
  target(game,unit,out){
    const s=unit.slot||{x:-100,y:0},frame=s.centered?this.deploymentFrame.circle:this.deploymentFrame.rear;
    const scale=game.phase==='deployment'?frame.scale:1,h=game.commander.travelHeading,co=Math.cos(h),si=Math.sin(h),back=s.x-(s.centered?0:this.rearShift(game));
    let x=game.commander.pos.x+(back*co-s.y*si)*scale,y=game.commander.pos.y+(back*si+s.y*co)*scale;
    if(game.phase==='deployment'){
      x+=frame.x;y+=frame.y;
      const d=game.level.deploy;x=Math.max(d.x+22,Math.min(d.x+d.w-22,x));y=Math.max(d.y+22,Math.min(d.y+d.h-22,y));
      if(game.map.isBlocked(x,y,unit.radius)){const free=game.deploymentSpot(x,y,unit.radius,false);if(free){x=free.x;y=free.y;}}
    }else if(game.map.isBlocked(x,y,unit.radius)){const free=game.map.nearestFree(x,y,unit.radius);x=free.x;y=free.y;}
    return out.set(x,y);
  }
}
