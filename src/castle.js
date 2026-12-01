"use strict";
class Castle extends Vehicle {
  constructor(x,y,team,difficulty='tactician'){
    super(x,y);this.team=team;this.type='castle';this.base={...Config.castle,name:team?'Château adverse':'Votre château'};this.difficulty=Config.difficulties[difficulty];
    this.radius=Config.castle.radius;this.maxHp=this.base.hp;this.hp=this.maxHp;this.maxSpeed=0;this.maxForce=0;this.attackTimer=1.4;this.flash=0;this.target=null;this.candidates=[];
  }
  contactPoint(from,out,spacing=4,angleOffset=0){
    const angle=Math.atan2(from.y-this.pos.y,from.x-this.pos.x)+angleOffset,r=this.radius+spacing;
    return out.set(this.pos.x+Math.cos(angle)*r,this.pos.y+Math.sin(angle)*r);
  }
  decide(game,dt){
    this.attackTimer=Math.max(0,this.attackTimer-dt);this.flash=Math.max(0,this.flash-dt);
    const range=game.castleStat(this,'range');let best=null,distance=Infinity;
    for(const u of game.grid.query(this.pos.x,this.pos.y,range+this.radius,this.candidates))if(u.alive&&u.team!==this.team){const d=(u.pos.x-this.pos.x)**2+(u.pos.y-this.pos.y)**2;if(d<distance){best=u;distance=d;}}
    this.target=best;
    if(best&&this.attackTimer<=0&&game.castleStat(this,'damage')>0){game.projectiles.push(new Projectile(this,best,game));this.attackTimer=game.castleStat(this,'cooldown');}
  }
  takeDamage(amount,magic,game,source=null){
    if(!this.alive||!Number.isFinite(amount)||amount<=0)return;
    this.hp=Math.max(0,this.hp-amount*(magic?1:1-game.castleStat(this,'armor')));this.flash=.16;
    const from=source?.pos||this.pos;this.contactPoint(from,this._force,1);
    game.effect(this._force.x,this._force.y,'hit',this.team,{power:1.5});
    if(this.hp===0){this.alive=false;game.effect(this.pos.x,this.pos.y,'firestorm',this.team,{radius:160});game.effect(this.pos.x,this.pos.y,'scorch',this.team,{radius:150});}
  }
}
