"use strict";
// Skeletal pose controller. Combat rules and physical motion stay in DuelFighter.
class DuelAnimation {
  constructor(T,entry){
    this.T=T;this.entry=entry;this.fighter=null;this.guard=0;this.contact=0;
    this.v={shoulder:new T.Vector3(),elbow:new T.Vector3(),wrist:new T.Vector3(),target:new T.Vector3(),axis:new T.Vector3(),pole:new T.Vector3(),bend:new T.Vector3(),from:new T.Vector3(),to:new T.Vector3(),rest:new T.Vector3(),raised:new T.Vector3(),strike:new T.Vector3(),blade:new T.Vector3()};
    this.q={world:new T.Quaternion(),parent:new T.Quaternion(),delta:new T.Quaternion(),blade:new T.Quaternion(),rest:new T.Quaternion(),raised:new T.Quaternion(),strike:new T.Quaternion(),shield:new T.Quaternion(),inverseSword:entry.swordGrip.clone().invert(),inverseShield:entry.shieldGrip.clone().invert()};
    this.up=new T.Vector3(0,1,0);this.lastFacing=0;this.lastGround=0;
    this.basePose=Object.values(entry.bonesByName).map(bone=>({bone,position:bone.position.clone(),quaternion:bone.quaternion.clone(),scale:bone.scale.clone()}));
  }
  ease(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
  aim(bone,child,target){
    const v=this.v,q=this.q;bone.getWorldPosition(v.from);child.getWorldPosition(v.to);v.to.sub(v.from).normalize();v.from.subVectors(target,v.from).normalize();
    q.delta.setFromUnitVectors(v.to,v.from);bone.getWorldQuaternion(q.world);q.world.premultiply(q.delta);bone.parent.getWorldQuaternion(q.parent);bone.quaternion.copy(q.parent.invert()).multiply(q.world).normalize();bone.updateWorldMatrix(false,true);
  }
  arm(side,target,orientation){
    const e=this.entry,b=e.bonesByName,v=this.v,upper=b[side+'Arm'],fore=b[side+'ForeArm'],hand=b[side+'Hand'];
    e.root.updateMatrixWorld(true);upper.getWorldPosition(v.shoulder);fore.getWorldPosition(v.elbow);hand.getWorldPosition(v.wrist);
    const l1=v.shoulder.distanceTo(v.elbow),l2=v.elbow.distanceTo(v.wrist);v.target.copy(target);e.root.localToWorld(v.target);v.axis.subVectors(v.target,v.shoulder);
    const distance=Math.max(Math.abs(l1-l2)+.05,Math.min(l1+l2-.1,v.axis.length()));v.axis.normalize();v.target.copy(v.shoulder).addScaledVector(v.axis,distance);
    // These rigs have LeftArm on +X and RightArm on -X. Elbows stay outside.
    v.pole.set(side==='Left'?1:-1,-.2,-.35).transformDirection(e.root.matrixWorld);v.pole.addScaledVector(v.axis,-v.pole.dot(v.axis));if(v.pole.lengthSq()<.00001)v.pole.set(0,0,-1);v.pole.normalize();
    const along=(l1*l1+distance*distance-l2*l2)/(2*distance),height=Math.sqrt(Math.max(0,l1*l1-along*along));v.bend.copy(v.shoulder).addScaledVector(v.axis,along).addScaledVector(v.pole,height);
    this.aim(upper,fore,v.bend);this.aim(fore,hand,v.target);
    const q=this.q;e.root.getWorldQuaternion(q.world);q.world.multiply(orientation);hand.parent.getWorldQuaternion(q.parent);hand.quaternion.copy(q.parent.invert()).multiply(q.world).normalize();hand.updateWorldMatrix(false,true);
  }
  direction(q,x,y,z){this.v.blade.set(x,y,z).normalize();q.setFromUnitVectors(this.up,this.v.blade);}
  pose(f,dt){
    const e=this.entry,T=this.T,b=e.bonesByName,v=this.v,q=this.q,a=f.attack,fresh=this.fighter!==f;
    // Three's mixer skips writing unchanged tracks. Restore the last animation
    // sample before sampling again so procedural arm rotations never feed back
    // into the next frame (especially during pause or on constant bone tracks).
    for(const p of this.basePose){p.bone.position.copy(p.position);p.bone.quaternion.copy(p.quaternion);p.bone.scale.copy(p.scale);}
    const moving=f.alive&&!a&&!f.blocking&&f.stun<=0&&f.vel.mag()>12;
    const body=!f.alive?'death':moving?'walk_loop':'idle';
    e.fighter=f;e.attack=a;
    if(fresh){e.mixer.stopAllAction();this.fighter=f;this.lastFacing=f.facing;this.guard=Number(f.blocking);this.lastGround=0;}
    if(fresh||e.state!==body){
      const next=e.actions.get(body)||e.actions.get('idle');if(e.current&&e.current!==next)e.current.fadeOut(.12);
      next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();if(fresh)next.setEffectiveWeight(1);else next.fadeIn(.12);
      next.setLoop(body==='death'?T.LoopOnce:T.LoopRepeat,body==='death'?1:Infinity);next.clampWhenFinished=body==='death';e.current=next;e.state=body;
    }
    e.current.timeScale=moving?Math.max(.45,Math.min(1.8,f.vel.mag()/110)):1;e.mixer.update(dt);
    for(const p of this.basePose){p.position.copy(p.bone.position);p.quaternion.copy(p.bone.quaternion);p.scale.copy(p.bone.scale);}
    const turn=Math.atan2(Math.sin(f.facing-this.lastFacing),Math.cos(f.facing-this.lastFacing));this.lastFacing+=turn*(fresh?1:1-Math.exp(-dt*18));
    e.root.visible=true;e.root.position.set(f.pos.x,0,f.pos.y);e.root.rotation.set(0,this.lastFacing,0);e.root.updateMatrixWorld(true);
    if(f.alive){
      const floor=Math.min(b.LeftFoot.getWorldPosition(v.from).y,b.RightFoot.getWorldPosition(v.to).y,b.LeftToeBase.getWorldPosition(v.from).y,b.RightToeBase.getWorldPosition(v.to).y);
      this.lastGround=3-floor;e.root.position.y=this.lastGround;e.root.updateMatrixWorld(true);
    }else{e.root.position.y=this.lastGround;e.root.updateMatrixWorld(true);return;}
    this.guard+=(Number(f.blocking)-this.guard)*(1-Math.exp(-dt*18));
    b.RightArm.getWorldPosition(v.from);e.root.worldToLocal(v.from);const sy=v.from.y,sx=v.from.x;
    v.rest.set(sx-8,sy-20,22);this.direction(q.rest,-.12,.65,.75);v.raised.copy(v.rest);v.strike.copy(v.rest);q.raised.copy(q.rest);q.strike.copy(q.rest);
    this.contact=0;
    if(a){
      const heavy=a.kind==='heavy'||a.kind==='ultimate',thrust=a.stage===3||a.kind==='skill1',back=a.stage===2;
      if(thrust){v.raised.set(sx-10,sy-23,6);v.strike.set(sx+7,sy-15,49);this.direction(q.raised,0,.08,1);this.direction(q.strike,0,.03,1);}
      else if(heavy){v.raised.set(sx-12,sy+20,4);v.strike.set(sx+4,sy-26,37);this.direction(q.raised,-.1,.8,-.6);this.direction(q.strike,.1,-.38,.92);}
      else if(back){v.raised.set(sx+14,sy+4,24);v.strike.set(sx-16,sy-16,35);this.direction(q.raised,.9,.4,.12);this.direction(q.strike,-.55,-.1,.83);}
      else{v.raised.set(sx-17,sy+10,10);v.strike.set(sx+9,sy-15,34);this.direction(q.raised,-.2,.96,-.18);this.direction(q.strike,.55,-.12,.83);}
      if(a.elapsed<=a.windup){const u=a.elapsed/a.windup;if(u<.45){const t=this.ease(u/.45);v.rest.lerp(v.raised,t);q.rest.slerp(q.raised,t);}else{const t=this.ease((u-.45)/.55);v.rest.copy(v.raised).lerp(v.strike,t);q.rest.copy(q.raised).slerp(q.strike,t);}this.contact=Math.min(1,u);}
      else{const t=this.ease((a.elapsed-a.windup)/(a.duration-a.windup));v.rest.lerpVectors(v.strike,v.rest,t);q.rest.slerp(q.strike,1-t);this.contact=1;}
    }
    q.blade.copy(q.rest).multiply(q.inverseSword);this.arm('Right',v.rest,q.blade);
    b.LeftArm.getWorldPosition(v.from);e.root.worldToLocal(v.from);const ly=v.from.y,lx=v.from.x;
    v.rest.set(lx+7-this.guard*13,ly-24+this.guard*14,25+this.guard*12);q.shield.setFromEuler(new T.Euler(.06,.45-this.guard*.32,.04)).multiply(q.inverseShield);this.arm('Left',v.rest,q.shield);
    e.root.updateMatrixWorld(true);e.attack=a;e.fighter=f;
  }
}
