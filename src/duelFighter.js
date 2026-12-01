"use strict";
// The arena uses x/y on the ground; the renderer maps y to WebGL z.
class DuelFighter extends Vehicle {
  static kits = {
    aelis:{name:'Aélis · Garde de l’aube',color:'#45d9d0',hp:720,speed:150,skills:['Rempart solaire','Riposte de l’aube','Jugement solaire']},
    kael:{name:'Kaël · Lame de braise',color:'#6bb2ff',hp:640,speed:174,skills:['Lame ardente','Pas de braise','Tempête de braise']},
    boss:{name:'Varkhan · Seigneur des cendres',color:'#ef7958',hp:780,speed:142,skills:['Brise-garde','Onde des cendres','Colère du seigneur']}
  };
  constructor(kit,team,level=1){
    super(team?125:-125,0);this.kit=kit;this.team=team;this.spec=DuelFighter.kits[kit];
    this.maxHp=Math.round(this.spec.hp*(team?1+Math.min(20,level-1)*.055:1));this.hp=this.maxHp;
    this.mana=0;this.maxSpeed=this.spec.speed;this.maxForce=1600;this.radius=23;this.facing=team?-Math.PI/2:Math.PI/2;
    this.attack=null;this.queued=false;this.combo=0;this.comboWindow=0;this.blocking=false;this.guardTime=0;this.stun=0;this.dodge=0;this.dodgeCooldown=0;
    this.cooldowns=[0,0,0];this.buff=0;this.flash=0;this.damageDone=0;this.damageTaken=0;this.walk=0;
  }
  startAttack(kind='light'){
    if(!this.alive||this.stun>0||this.dodge>0)return false;
    if(this.attack){if(kind==='light'&&this.attack.kind==='light'&&this.attack.elapsed>.22){this.queued=true;return true;}return false;}
    if(this.blocking)return false;
    const stage=kind==='light'?(this.comboWindow>0?this.combo%3+1:1):0;
    const heavy=kind==='heavy';this.attack={kind,stage,elapsed:0,windup:heavy?.48:kind==='light'?.19+stage*.035:.43,duration:heavy?.96:kind==='light'?.48+stage*.065:1.05,hit:false};
    if(stage){this.combo=stage;this.comboWindow=.9;}return true;
  }
  skill(index){
    const cost=[30,45,100][index];if(!this.alive||this.attack||this.stun>0||this.dodge>0||this.mana<cost||this.cooldowns[index]>0)return false;
    this.blocking=false;this.mana-=cost;this.cooldowns[index]=[7,10,20][index];
    if(this.kit==='aelis'&&index===0){this.buff=4;this.hp=Math.min(this.maxHp,this.hp+65);return true;}
    if(this.kit==='kael'&&index===1){this.buff=4;this.dodge=.32;this.dodgeCooldown=1;return true;}
    return this.startAttack(['skill0','skill1','ultimate'][index]);
  }
  evade(x,y){
    if(!this.alive||this.dodgeCooldown>0||this.stun>0||this.attack)return false;
    this.dodge=.32;this.dodgeCooldown=1.25;this.blocking=false;
    const d=Math.hypot(x,y)||1;this.evadeDirection={x:x/d,y:y/d};return true;
  }
  applyBehaviors(intent,opponent){
    let x=intent.x||0,y=intent.y||0;const d=Math.hypot(x,y);if(d>1){x/=d;y/=d;}
    let speed=this.maxSpeed*(this.attack?.38:this.blocking?.43:1);
    if(this.stun>0||!this.alive){x=0;y=0;}
    if(this.dodge>0){const e=this.evadeDirection||{x:Math.sin(this.facing),y:Math.cos(this.facing)};x=e.x;y=e.y;speed=410;}
    this.applyForce(this._force.set(x*speed-this.vel.x,y*speed-this.vel.y).mult(14).limit(this.maxForce));
    const dx=this.pos.x-opponent.pos.x,dy=this.pos.y-opponent.pos.y,dist=Math.hypot(dx,dy);
    if(dist<54&&this.alive&&opponent.alive)this.applyForce(this._force.set((dist>.01?dx/dist:this.team?1:-1)*900,(dist>.01?dy/dist:0)*900));
    const r=Math.hypot(this.pos.x,this.pos.y);if(r>370)this.applyForce(this._force.set(-this.pos.x/r*(r-370)*45,-this.pos.y/r*(r-370)*45));
  }
  update(dt){
    super.update(dt);const r=Math.hypot(this.pos.x,this.pos.y);if(r>410){this.pos.mult(410/r);this.vel.mult(.3);}
    for(const key of ['stun','dodge','dodgeCooldown','buff','flash','comboWindow'])this[key]=Math.max(0,this[key]-dt);
    this.cooldowns=this.cooldowns.map(v=>Math.max(0,v-dt));this.walk+=this.vel.mag()*dt*.065;
    this.guardTime=this.blocking?this.guardTime+dt:0;
    if(this.attack)this.attack.elapsed+=dt;
  }
}
