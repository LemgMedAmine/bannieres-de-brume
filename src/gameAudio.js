"use strict";
// Browser audio belongs to the visible game only; headless simulations stay independent.
class GameAudio {
  constructor(menu,duel){
    this.menu=menu;this.duel=duel;this.context=null;this.buffers=new Map();this.sources=new Set();this.loops=new Map();this.cooldowns=new Map();this.seen=new WeakSet();this.fighters=new WeakMap();this.focused=true;this.available=true;
    this.preferences={muted:false,master:.65,effects:.8,music:.32,ambience:.35};
    try{const saved=JSON.parse(localStorage.getItem('bannieres-audio-v1'));for(const key of Object.keys(this.preferences)){if(key==='muted'){if(typeof saved?.[key]==='boolean')this.preferences[key]=saved[key];}else if(Number.isFinite(saved?.[key]))this.preferences[key]=Math.max(0,Math.min(1,saved[key]));}}catch{}
    this.dialog=document.getElementById('audioDialog');
    for(const node of document.querySelectorAll('[data-audio-open]')){node.addEventListener('click',()=>{this.clearInput();this.dialog.showModal();});node.addEventListener('keydown',e=>{if(['Space','Enter'].includes(e.code))e.stopPropagation();});}
    for(const key of Object.keys(this.preferences)){
      const node=document.getElementById('audio-'+key);node[key==='muted'?'checked':'value']=key==='muted'?this.preferences[key]:Math.round(this.preferences[key]*100);
      node.addEventListener('input',()=>{this.preferences[key]=key==='muted'?node.checked:Number(node.value)/100;this.save();this.applyVolumes();this.refresh();});
    }
    document.addEventListener('pointerdown',()=>{this.focused=true;this.unlock();},{capture:true,passive:true});
    document.addEventListener('keydown',e=>{if(!e.repeat){this.unlock();}},{capture:true});
    document.addEventListener('click',e=>{if(e.target.closest('button:not(:disabled),summary'))this.play('ui',{volume:.45});});
    window.addEventListener('blur',()=>{this.focused=false;this.silence();});window.addEventListener('focus',()=>{this.focused=true;});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.silence();});
    menu.game.onSound=(kind,x,y)=>this.tactical(kind,x,y);this.refresh();
  }
  clearInput(){this.menu.input.keys.clear();this.duel.keys.clear();this.duel.guard=false;this.menu.input.drag=null;this.menu.input.pointers.clear();}
  save(){try{localStorage.setItem('bannieres-audio-v1',JSON.stringify(this.preferences));}catch{}}
  refresh(){
    for(const key of ['master','effects','music','ambience'])document.getElementById('audio-value-'+key).textContent=Math.round(this.preferences[key]*100)+' %';
    for(const node of document.querySelectorAll('[data-audio-open]')){node.setAttribute('aria-label',this.preferences.muted?'Réglages audio · son coupé':'Réglages audio');node.textContent=this.preferences.muted?'♪ ×':'♪';}
    document.getElementById('audioStatus').textContent=!this.available?'Audio indisponible dans ce navigateur.':this.loadFailed?'Certains sons n’ont pas pu être chargés. Rechargez la page pour réessayer.':this.preferences.muted?'Son coupé. Vos volumes sont conservés.':'Musiques médiévales et bruitages d’armes · après votre première interaction.';
  }
  unlock(){
    if(!this.available)return;
    try{
      if(!this.context){
        const Context=window.AudioContext||window.webkitAudioContext;if(!Context){this.available=false;this.refresh();return;}
        this.context=new Context();this.master=this.context.createGain();this.master.connect(this.context.destination);
        this.channels={};for(const name of ['effects','music','ambience']){const gain=this.context.createGain();gain.connect(this.master);this.channels[name]=gain;}
        this.applyVolumes();
        const names=['ui','swing','heavy','hit','shield','parry','bow','magic','dodge','step','fire','start','victory','defeat','ambience','music','battleMusic'];
        this.loading=Promise.all(names.map(async name=>{try{const response=await fetch('assets/audio/'+name+(name==='battleMusic'?'.mp3':'.wav')+'?v=medieval2');if(!response.ok)throw new Error('audio');const data=await response.arrayBuffer();this.buffers.set(name,await this.context.decodeAudioData(data));}catch{this.loadFailed=true;}})).then(()=>this.refresh());
      }
      if(this.context.state==='suspended')this.context.resume().catch(()=>{});
    }catch{this.available=false;this.refresh();}
  }
  applyVolumes(){
    if(!this.context)return;const now=this.context.currentTime;
    const master=this.preferences.muted||document.hidden||!this.focused?0:this.preferences.master;
    if(this.lastMaster!==master){this.master.gain.setTargetAtTime(master,now,.025);this.lastMaster=master;}
    for(const name of Object.keys(this.channels))if(this.channels[name].target!==this.preferences[name]){this.channels[name].gain.setTargetAtTime(this.preferences[name],now,.04);this.channels[name].target=this.preferences[name];}
    if(this.preferences.muted||this.preferences.master===0)this.stopEffects();
  }
  stopEffects(){for(const source of this.sources)source.stop();this.sources.clear();}
  silence(){if(!this.context)return;this.master.gain.setTargetAtTime(0,this.context.currentTime,.015);this.lastMaster=0;this.stopEffects();}
  play(name,{volume=1,pan=0,rate=1}={}){
    const c=this.context;if(!c||c.state!=='running'||this.preferences.muted||!this.preferences.master||!this.preferences.effects||document.hidden||!this.focused||!this.buffers.has(name))return false;
    const now=c.currentTime,minGap=name==='step'?.12:name==='ui'?.06:name==='hit'||name==='swing'?.085:.12;
    if(now-(this.cooldowns.get(name)??-10)<minGap||this.sources.size>=18)return false;
    this.cooldowns.set(name,now);const source=c.createBufferSource(),gain=c.createGain();source.buffer=this.buffers.get(name);source.playbackRate.value=rate;gain.gain.value=volume;source.connect(gain);
    const panner=c.createStereoPanner?.();if(panner){panner.pan.value=Math.max(-1,Math.min(1,pan));gain.connect(panner);panner.connect(this.channels.effects);}else gain.connect(this.channels.effects);
    this.sources.add(source);source.onended=()=>{this.sources.delete(source);source.disconnect();gain.disconnect();panner?.disconnect();};source.start();return true;
  }
  loop(name,level){
    if(!this.context||!this.buffers.has(name))return;let entry=this.loops.get(name);
    if(!entry&&level>0){const source=this.context.createBufferSource(),gain=this.context.createGain();source.buffer=this.buffers.get(name);source.loop=true;gain.gain.value=0;source.connect(gain);gain.connect(this.channels[name==='ambience'?'ambience':'music']);source.start();entry={source,gain};this.loops.set(name,entry);}
    if(entry&&entry.level!==level){entry.gain.gain.setTargetAtTime(level,this.context.currentTime,.3);entry.level=level;}
  }
  tactical(kind,x,y){
    if(this.menu.home||this.duel.active||this.menu.simulation.active||this.menu.game.phase!=='battle'||this.menu.ui.dialogs.some(d=>d.open))return;
    const camera=this.menu.ui.camera,p=camera.project({x,y});if(p.x<0||p.x>camera.viewport.w||p.y<0||p.y>camera.viewport.h)return;
    const sound={hit:'hit',cast:'magic',firestorm:'fire',bow:'bow',swing:'swing'}[kind];if(sound)this.play(sound,{pan:p.x/camera.viewport.w*1.5-.75,volume:sound==='fire'?.8:.4});
  }
  observeDuel(){
    const c=this.duel.combat;
    for(const f of [c.player,c.boss]){
      const last=this.fighters.get(f)||{},pan=f.team?.4:-.4;
      if(f.attack&&!this.seen.has(f.attack)){this.seen.add(f.attack);this.play(f.attack.kind==='light'?'swing':f.attack.kind==='heavy'?'heavy':'magic',{pan});}
      if(f.dodge>0&&!last.dodge)this.play('dodge',{pan});
      if(f.buff>0&&!last.buff)this.play('magic',{pan});
      if(f.vel.mag()>20&&f.dodge<=0&&Math.floor(f.walk/3)!==last.step)this.play('step',{volume:.35,pan});
      this.fighters.set(f,{dodge:f.dodge>0,buff:f.buff>0,step:Math.floor(f.walk/3)});
    }
    for(const event of c.events)if(!this.seen.has(event)){this.seen.add(event);this.play(event.parry?'parry':event.blocked?'shield':'hit',{volume:.85});}
  }
  update(){
    const duel=this.duel.active,c=this.duel.combat,game=this.menu.game,modal=this.menu.ui.dialogs.some(d=>d.open),visible=!document.hidden&&this.focused;
    const running=visible&&!modal&&!this.menu.home&&(duel?c.running:this.menu.simulation.active?false:game.phase==='battle');
    if(this.wasRunning&&!running)this.stopEffects();this.wasRunning=running;
    const scene=this.menu.home?'home':duel?'duel':this.menu.simulation.active?'simulation':'battle';
    const session=duel?c.player:game.commander,phase=duel?(c.finished?'result':c.running?'running':'paused'):game.phase;
    if(this.lastSession===session&&this.lastScene===scene){
      if(running&&this.lastPhase!==(duel?'running':'battle'))this.play('start',{volume:.6});
      if(duel&&c.finished&&this.lastPhase!=='result')this.play(c.results.at(-1)?.won?'victory':'defeat');
      if(!duel&&['victory','defeat'].includes(phase)&&phase!==this.lastPhase)this.play(phase);
    }
    this.lastSession=session;this.lastScene=scene;this.lastPhase=phase;
    if(running&&duel)this.observeDuel();
    const battleMusic=!this.menu.home&&!this.menu.simulation.active&&(duel?c.time>0||c.running:['battle','paused'].includes(game.phase));
    this.applyVolumes();this.loop('music',visible&&!battleMusic?(modal?.25:.65):0);this.loop('battleMusic',visible&&battleMusic?(modal?.15:running?.65:.3):0);this.loop('ambience',running?.65:0);
  }
}
