"use strict";
class DuelMode {
  constructor(menu){
    this.menu=menu;this.active=false;this.keys=new Set();this.guard=false;this.accumulator=0;let storage=null;try{storage=window.localStorage;}catch{}this.combat=new DuelCombat(storage);this.renderer=null;this.ready=false;
    this.root=document.getElementById('duelScreen');const by=id=>document.getElementById(id);this.by=by;
    by('homeDuel').addEventListener('click',()=>this.enter());by('duelTab').addEventListener('click',()=>this.enter());by('duelExit').addEventListener('click',()=>this.leave());
    by('duelStart').addEventListener('click',()=>{if(this.combat.finished){this.combat.next();}else this.combat.running=!this.combat.running;this.keys.clear();this.guard=false;this.refresh();});
    by('duelRestart').addEventListener('click',()=>{this.combat.reset();this.keys.clear();this.guard=false;this.refresh();});
    for(const id of ['duelModeSelect','duelHero'])by(id).addEventListener('change',()=>{
      this.combat.mode=by('duelModeSelect').value;this.combat.kit=by('duelHero').value;this.combat.reset();this.keys.clear();this.guard=false;this.refresh();
    });
    by('duelSpeed').addEventListener('change',()=>this.refresh());by('duelResetMemory').addEventListener('click',()=>{for(const k of Object.keys(this.combat.profile))this.combat.profile[k]=0;this.combat.level=1;this.combat.save();this.combat.reset();this.refresh();});
    for(const b of this.root.querySelectorAll('[data-duel-action]'))b.addEventListener('click',()=>{this.combat.action(b.dataset.duelAction);this.refresh();});
    const hold=(node,down,up)=>{node.addEventListener('pointerdown',e=>{e.preventDefault();node.setPointerCapture(e.pointerId);down();});for(const event of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(event,up);};
    hold(by('duelGuard'),()=>{this.guard=true;},()=>{this.guard=false;});
    for(const b of this.root.querySelectorAll('[data-duel-move]'))hold(b,()=>this.keys.add(b.dataset.duelMove),()=>this.keys.delete(b.dataset.duelMove));
    window.addEventListener('keydown',e=>this.key(e,true));window.addEventListener('keyup',e=>this.key(e,false));
    window.addEventListener('blur',()=>this.pause());document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause();});
    by('duelHost').addEventListener('contextmenu',e=>e.preventDefault());
    hold(by('duelHost'),()=>{},()=>{this.guard=false;});
    by('duelHost').addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;if(e.button===2)this.guard=true;else if(e.button===0)this.combat.action('light');});
  }
  enter(){
    if(this.menu.simulation.active)this.menu.simulation.running=false;this.menu.closePanel();this.menu.home=false;
    this.menu.input.keys.clear();this.menu.input.drag=null;this.menu.input.pointers.clear();
    document.body.classList.remove('at-home');document.body.classList.add('duel-mode');this.by('startScreen').hidden=true;
    document.querySelector('.workspace').inert=true;document.querySelector('.topbar').inert=true;this.root.hidden=false;this.active=true;
    if(!this.renderer)this.renderer=new DuelRenderer(this.by('duelHost'),this.combat,()=>{this.ready=true;this.by('duelLoading').hidden=true;this.refresh();},()=>{
      this.by('duelLoading').textContent='Le rendu 3D n’a pas pu démarrer. Activez WebGL / l’accélération graphique dans votre navigateur, puis rechargez.';this.by('duelLoading').setAttribute('role','alert');
    });
    this.keys.clear();this.guard=false;this.accumulator=0;this.refresh();this.by('duelStart').focus({preventScroll:true});
  }
  leave(){this.pause();this.active=false;this.root.hidden=true;document.body.classList.remove('duel-mode');this.combat.save();this.menu.show();}
  pause(){this.keys.clear();this.guard=false;this.combat.running=false;this.combat.autoAdvance=false;if(this.renderer)this.renderer.presentationPaused=true;if(this.active)this.refresh();}
  key(e,down){
    if(!this.active||e.ctrlKey||e.metaKey||e.altKey)return;
    if(!down){this.keys.delete(e.code);return;}
    if(this.menu.ui.dialogs.some(d=>d.open))return;
    if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
    const actions={KeyJ:'light',KeyK:'heavy',Space:'dodge',Digit1:'skill0',Digit2:'skill1',Digit3:'skill2'};
    if(actions[e.code]||['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
    this.keys.add(e.code);if(e.repeat)return;
    if(e.code==='Escape'){this.leave();return;}if(e.code==='KeyP'){if(this.combat.finished)this.combat.autoAdvance=!this.combat.autoAdvance;else this.combat.running=!this.combat.running;this.refresh();return;}
    if(actions[e.code])this.combat.action(actions[e.code]);
  }
  draw(dt){
    if(!this.active||!this.ready)return;const k=this.keys,c=this.combat;
    const i={x:Number(k.has('KeyD')||k.has('ArrowRight'))-Number(k.has('KeyA')||k.has('KeyQ')||k.has('ArrowLeft')),y:Number(k.has('KeyS')||k.has('ArrowDown'))-Number(k.has('KeyW')||k.has('KeyZ')||k.has('ArrowUp'))};
    const speed=c.mode==='training'?Number(this.by('duelSpeed').value):1;this.accumulator+=Math.min(.1,dt)*speed;
    let n=0;while(this.accumulator>=1/60&&n<30){c.tick(1/60,i,this.guard||k.has('ShiftLeft')||k.has('ShiftRight'));this.accumulator-=1/60;n++;}if(n===30)this.accumulator=0;
    if(c.running)this.renderer.presentationPaused=false;this.renderer.draw(dt);
    if(!this.lastRefresh||performance.now()-this.lastRefresh>100){this.refresh();this.lastRefresh=performance.now();}
  }
  refresh(){
    const c=this.combat,p=c.player,b=c.boss,by=this.by;by('duelStart').disabled=!this.ready;
    by('duelStart').textContent=c.finished?'Duel suivant · difficulté +1':c.running?'Pause · P':c.time?'Reprendre le duel':'Commencer le duel';
    for(const [prefix,f]of [['duelPlayer',p],['duelBoss',b]]){
      by(prefix+'Name').textContent=f.spec.name;by(prefix+'Hp').textContent=Math.ceil(f.hp)+' / '+f.maxHp+' PV';by(prefix+'Mana').textContent=Math.floor(f.mana)+' / 100 MANA';
      by(prefix+'HpBar').style.width=(f.hp/f.maxHp*100)+'%';by(prefix+'ManaBar').style.width=f.mana+'%';
      by(prefix+'Health').setAttribute('aria-valuenow',Math.ceil(f.hp));by(prefix+'Health').setAttribute('aria-valuemax',f.maxHp);by(prefix+'Magic').setAttribute('aria-valuenow',Math.floor(f.mana));
    }
    by('duelRound').textContent='DUEL '+c.level+' · '+Math.floor(c.time/60)+':'+String(Math.floor(c.time%60)).padStart(2,'0');
    by('duelNotice').textContent=c.notice;by('duelCombo').textContent=c.time<c.comboUntil?c.comboNotice:'';
    by('duelCounter').textContent=c.counter;by('duelPressure').textContent='Difficulté '+c.level+' · pression '+(c.pressure+1)+'/6';
    by('duelMemory').textContent=c.profile.rounds+' duels manuels mémorisés · '+(c.profile.light+c.profile.heavy+c.profile.dodge+c.profile.skill)+' actions observées';
    by('duelSpeed').disabled=c.mode!=='training';by('duelSimulationInfo').hidden=c.mode!=='training';
    this.root.dataset.mode=c.mode;
    for(let n=0;n<3;n++){const node=by('duelSkill'+n);node.querySelector('strong').textContent=p.spec.skills[n];node.querySelector('small').textContent=p.cooldowns[n]>0?Math.ceil(p.cooldowns[n])+' s':[30,45,100][n]+' mana';}
    for(const node of this.root.querySelectorAll('[data-duel-action]')){const a=node.dataset.duelAction;node.disabled=c.mode!=='manual'||!c.running||c.finished||(a.startsWith('skill')&&(p.cooldowns[Number(a.slice(-1))]>0||p.mana<[30,45,100][Number(a.slice(-1))]));}
    by('duelGuard').disabled=c.mode!=='manual'||!c.running;by('duelGuard').setAttribute('aria-pressed',String(p.blocking));
    by('duelHistory').textContent=c.results.slice(-5).map(r=>'D'+r.level+' '+(r.won?'Victoire':'Défaite')+' · '+r.time+' s · '+r.damage+' dégâts').join('  |  ')||'Chaque duel terminé apparaîtra ici.';
  }
}
