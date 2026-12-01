"use strict";
class DuelCombat {
  constructor(storage=null){
    this.storage=storage;this.profile={light:0,heavy:0,guard:0,dodge:0,skill:0,left:0,right:0,forward:0,back:0,rounds:0};
    try{const p=JSON.parse(storage?.getItem('bannieres-duel-v1'));if(p)for(const k of Object.keys(this.profile))if(Number.isFinite(p[k]))this.profile[k]=Math.max(0,Math.min(100000,p[k]));}catch{}
    this.mode='manual';this.kit='aelis';this.level=1;this.results=[];this.seed=9517;this.reset();
  }
  random(){this.seed=(this.seed*1664525+1013904223)>>>0;return this.seed/4294967296;}
  reset(){
    this.player=new DuelFighter(this.kit,0);this.boss=new DuelFighter('boss',1,this.level);this.time=0;this.running=false;this.finished=false;this.resultWait=0;this.autoAdvance=false;
    this.think=[0,0];this.intents=[{x:0,y:0},{x:0,y:0}];this.events=[];this.notice='Les armées attendent votre signal.';this.counter='Analyse de votre style…';this.comboNotice='';this.comboUntil=0;this.sample=0;this.pressure=0;
  }
  save(){try{this.storage?.setItem('bannieres-duel-v1',JSON.stringify(this.profile));}catch{this.notice='Apprentissage actif pour cette session (sauvegarde indisponible).';}}
  action(kind){
    if(!this.running||this.finished||this.mode!=='manual')return false;let ok=false;
    if(kind==='light'||kind==='heavy')ok=this.player.startAttack(kind);
    if(kind==='dodge'){const i=this.manualIntent||{x:0,y:0},o=this.boss,p=this.player;ok=p.evade(i.x||i.y?i.x:p.pos.x-o.pos.x,i.x||i.y?i.y:p.pos.y-o.pos.y);}
    if(kind.startsWith('skill'))ok=this.player.skill(Number(kind.slice(-1)));
    if(ok){const k=kind.startsWith('skill')?'skill':kind;this.profile[k]=Math.min(100000,this.profile[k]+1);}return ok;
  }
  ai(f,o,index,dt){
    this.think[index]-=dt;if(this.think[index]>0)return this.intents[index];
    const tier=Math.min(12,this.level-1+this.pressure),reaction=Math.max(.15,.56-tier*.027);this.think[index]=reaction;
    const p=this.profile,total=p.light+p.heavy+p.guard+p.dodge+p.skill+1,guardBias=p.guard/total,lightBias=p.light/total;
    // Learned retreat/dodge preference enables a short pursuit prediction.
    const chase=index===1&&(p.dodge>p.heavy+3||p.back>p.forward+4)?.32:0;
    const dx=o.pos.x+o.vel.x*chase-f.pos.x,dy=o.pos.y+o.vel.y*chase-f.pos.y,d=Math.hypot(dx,dy)||1,nx=dx/d,ny=dy/d;
    let x=nx*(d>93?1:d<65?-.8:0),y=ny*(d>93?1:d<65?-.8:0);
    if(index===1&&d<160){const side=p.left>p.right?1:-1; x+=-ny*side*.5;y+=nx*side*.5;this.counter=guardBias>.25?'Brise-garde : punit les gardes prolongées':lightBias>.4?'Parade : anticipe les chaînes légères':p.dodge>p.heavy+3?'Poursuite : coupe vos retraites':'Pression : alterne feintes et contres';}
    f.blocking=false;
    if(o.attack&&d<145&&this.random()<.42+tier*.025){
      if(o.attack.kind==='heavy'||o.attack.kind==='ultimate')f.evade(-ny,nx);
      else f.blocking=true;
    }else if(index===1&&d<150&&lightBias>.4&&!f.attack&&this.random()<.35){
      f.blocking=true;
    }else if(d<133&&!f.attack){
      if(f.mana>=100)f.skill(2);
      else if(f.mana>=30&&index===1&&o.blocking)f.skill(0);
      else if(f.mana>=45&&this.random()<.35)f.skill(1);
      else if(f.kit==='aelis'&&f.mana>=30&&f.hp<f.maxHp*.55)f.skill(0);
      else if(f.kit==='kael'&&f.mana>=30&&this.random()<.25)f.skill(0);
      else f.startAttack(o.blocking&&guardBias>.18||this.random()<.22?'heavy':'light');
    }else if(f.attack?.kind==='light'&&f.attack.elapsed>.26)f.queued=true;
    this.intents[index]={x,y};return this.intents[index];
  }
  resolve(f,o){
    const a=f.attack;if(!a||a.hit||a.elapsed<a.windup)return;a.hit=true;
    const range=a.kind==='ultimate'?195:a.kind==='skill1'?175:138,d=Math.hypot(f.pos.x-o.pos.x,f.pos.y-o.pos.y);
    if(d>range||!o.alive||!f.alive)return;
    if(o.dodge>0){this.notice='Esquive !';return;}
    let damage=a.kind==='light'?[0,24,30,48][a.stage]:a.kind==='heavy'?63:a.kind==='ultimate'?142:76;
    if(f.team)damage*=1+Math.min(20,this.level-1)*.025;if(f.buff>0&&f.kit==='kael')damage*=1.3;
    const unblockable=a.kind==='heavy'||a.kind==='skill0'&&f.team||a.kind==='ultimate';
    const blocked=o.blocking,parry=blocked&&o.guardTime<.22&&!unblockable;
    if(parry){damage=0;f.stun=.65;o.mana=Math.min(100,o.mana+14);this.notice='Parade parfaite ! Ripostez.';}
    else if(o.blocking){damage*=unblockable?.72:.14;this.notice=unblockable?'Garde brisée !':'Coup absorbé par le bouclier';if(unblockable){o.stun=.4;o.blocking=false;}}
    else this.notice=a.stage===3?'Combo : taille · revers · estoc !':a.kind==='ultimate'?'Compétence ultime !':'L’acier a frappé';
    if(o.buff>0&&o.kit==='aelis')damage*=.45;
    damage=Math.min(o.hp,Math.round(damage));o.hp=Math.max(0,o.hp-damage);o.flash=.18;f.damageDone+=damage;o.damageTaken+=damage;
    f.mana=Math.min(100,f.mana+damage*.25);o.mana=Math.min(100,o.mana+damage*.32);
    if(damage>0){o.stun=Math.max(o.stun,.12);const impact=new DuelImpact((o.pos.x+f.pos.x)/2,(o.pos.y+f.pos.y)/2,damage);impact.blocked=blocked;this.events.push(impact);}
    else this.events.push(new DuelImpact(o.pos.x,o.pos.y,0,true));
    if(a.stage===3){this.comboNotice='TAILLE · REVERS · ESTOC';this.comboUntil=this.time+1.4;}
    if(o.hp<=0){o.alive=false;o.blocking=false;o.attack=null;this.finish(f.team===0);}
  }
  finish(won){
    if(this.finished)return;this.finished=true;this.running=false;this.autoAdvance=this.mode==='training';this.resultWait=0;this.player.blocking=false;this.boss.blocking=false;
    this.notice=won?'Victoire ! Votre bannière s’élève.':'Varkhan remporte le duel. Étudiez sa prochaine attaque.';
    this.results.push({level:this.level,won,time:Math.round(this.time),damage:Math.round(this.player.damageDone),mode:this.mode});if(this.results.length>24)this.results.shift();
    if(this.mode==='manual'){this.profile.rounds++;this.save();}
  }
  next(){this.level=Math.min(99,this.level+1);this.reset();this.running=true;}
  tick(dt,intent={x:0,y:0},guard=false){
    if(this.finished){if(this.autoAdvance){this.resultWait+=dt;if(this.mode==='training'&&this.resultWait>2)this.next();}return;}
    if(!this.running)return;this.time+=dt;this.pressure=Math.min(5,Math.floor(this.time/25));this.manualIntent=intent;
    const p=this.player,b=this.boss;p.facing=Math.atan2(b.pos.x-p.pos.x,b.pos.y-p.pos.y);b.facing=Math.atan2(p.pos.x-b.pos.x,p.pos.y-b.pos.y);
    let pi=intent;if(this.mode!=='manual')pi=this.ai(p,b,0,dt);else{
      p.blocking=guard&&!p.attack&&p.dodge<=0&&p.stun<=0;
      this.sample+=dt;if(this.sample>=.25){this.sample=0;if(p.blocking)this.profile.guard++;if(intent.x<0)this.profile.left++;if(intent.x>0)this.profile.right++;if(intent.y<0)this.profile.forward++;if(intent.y>0)this.profile.back++;}
    }
    const bi=this.ai(b,p,1,dt);
    p.applyBehaviors(pi,b);b.applyBehaviors(bi,p);p.update(dt);b.update(dt);
    this.resolve(p,b);if(!this.finished)this.resolve(b,p);
    for(const f of [p,b])if(f.attack&&f.attack.elapsed>=f.attack.duration){const queued=f.queued;f.attack=null;f.queued=false;if(queued&&f.alive&&!this.finished)f.startAttack('light');}
    for(const e of this.events)e.update(dt);this.events=this.events.filter(e=>e.alive).slice(-24);
    if(this.time>=150)this.finish(p.hp/p.maxHp>b.hp/b.maxHp);
  }
}
