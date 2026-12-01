"use strict";
class MainMenu {
  constructor(game,ui,simulation,input,atlas){
    this.game=game;this.ui=ui;ui.menu=this;this.simulation=simulation;this.input=input;this.atlas=atlas;this.home=false;this.clock=0;this.accumulator=0;this.pointer=null;this.scatterUntil=0;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const by=id=>document.getElementById(id),click=(id,fn)=>by(id).addEventListener('click',fn);
    this.canvas=by('titleCanvas');this.context=this.canvas.getContext('2d');this.soldiers=[];this.createTitle();
    const frames=new Map();for(const type of ['infantry','archer'])for(const frame of [null,0,1,2,3,4,5,6,7]){const image=document.createElement('canvas');image.width=40;image.height=50;const c=image.getContext('2d');c.filter='brightness(1.45)';c.drawImage(atlas.get(type,0,frame),0,0,40,50);c.filter='none';c.globalCompositeOperation='source-atop';c.fillStyle='#efd194';c.globalAlpha=.12;c.fillRect(0,0,40,50);frames.set(type+frame,image);}this.titleAtlas={getRender:(type,team,frame)=>frames.get(type+frame)};
    this.backdrop();window.addEventListener('resize',()=>this.backdrop());document.body.classList.remove('booting');by('startScreen').setAttribute('aria-busy','false');by('homeLoading').hidden=true;
    click('homePlay',()=>this.launch('play'));click('homeSimulation',()=>this.launch('simulation'));click('homeEditor',()=>this.launch('editor'));click('homeCampaign',()=>{this.launch('play');ui.nodes.campaignButton.click();});click('homeHelp',()=>ui.nodes.helpDialog.showModal());click('homeReform',()=>this.scatter());
    by('homeButton').addEventListener('click',e=>{e.preventDefault();this.show();});
    for(const [id,pane]of [['armyPanelButton','army'],['formationPanelButton','formation'],['aiPanelButton','ai']])click(id,()=>this.panel(pane));click('closeCommandPanel',()=>this.closePanel());
    for(const b of document.querySelectorAll('[data-command-tab]'))b.addEventListener('click',()=>this.panel(b.dataset.commandTab,true));
    this.canvas.addEventListener('pointermove',e=>{if(!this.reduced&&e.pointerType==='mouse'){const r=this.canvas.getBoundingClientRect();this.pointer={x:(e.clientX-r.left)/r.width*1100,y:(e.clientY-r.top)/r.height*390};}});this.canvas.addEventListener('pointerleave',()=>{this.pointer=null;});
    this.organizeEditor();this.organizeSimulation();
    const panes=[...document.querySelectorAll('.command-panel>.panel-section')];panes.forEach((p,i)=>p.dataset.commandPane=i===1?'formation':'army');document.querySelector('.command-panel>.resources').dataset.commandPane='army';document.querySelector('.command-panel>.auto-panel').dataset.commandPane='ai';by('battleTab').textContent='Bataille';by('campaignButton').textContent='Cartes';by('homeReform').disabled=this.reduced;
    by('simulationTab').addEventListener('click',()=>{this.closePanel();});
    for(const id of ['startButton','chargeButton','settingsButton','weatherButton','campaignButton','codexButton','helpButton','developerButton','autoToggle','autoReplay','autoWatch'])by(id).addEventListener('click',()=>this.closePanel());
    const route=new URL(location.href).searchParams.get('view');if(['play','simulation','editor'].includes(route))this.launch(route);else this.show();
  }
  createTitle(){
    const mask=document.createElement('canvas');mask.width=1100;mask.height=390;const c=mask.getContext('2d');c.fillStyle='#fff';c.textAlign='center';c.font='bold 137px Georgia';c.fillText('BANNIÈRES',550,160);c.font='bold 157px Georgia';c.fillText('BRUME',550,342);const data=c.getImageData(0,0,1100,390).data;
    for(let y=30;y<365;y+=10)for(let x=35;x<1070;x+=10)if(data[(y*1100+x)*4+3]>170)this.soldiers.push(new LetterSoldier({x,y:y+7,team:y<180?0:0},this.soldiers.length,this.reduced));
    const density=Math.min(2,devicePixelRatio||1);this.canvas.width=1100*density;this.canvas.height=390*density;this.density=density;
  }
  scatter(){if(this.reduced)return;this.scatterUntil=this.clock+1.3;for(const s of this.soldiers)s.destination.set(s.target.x+Math.cos(s.index*2.4)*125,s.target.y+Math.sin(s.index*2.4)*70);}
  tick(dt){
    this.clock+=dt;if(this.scatterUntil&&this.clock>=this.scatterUntil){this.scatterUntil=0;for(const s of this.soldiers)s.destination.set(s.target);}
    for(const s of this.soldiers)s.applyBehaviors(this.pointer);for(const s of this.soldiers)s.update(dt);
  }
  draw(rawDt){
    this.accumulator+=Math.min(.1,rawDt);let n=0;while(this.accumulator>=Config.step&&n<6){this.tick(Config.step);this.accumulator-=Config.step;n++;}if(n===6)this.accumulator=0;
    const c=this.context;c.setTransform(this.density,0,0,this.density,0,0);c.clearRect(0,0,1100,390);c.save();c.imageSmoothingEnabled=true;
    const a=this.accumulator/Config.step;for(const s of this.soldiers)s.show(c,this.titleAtlas,a);c.restore();
  }
  show(){
    for(const d of this.ui.dialogs)if(d.open)d.close();if(this.simulation.active)this.simulation.running=false;this.closePanel();this.home=true;this.pointer=null;document.body.classList.add('at-home');document.getElementById('startScreen').hidden=false;document.querySelector('.workspace').inert=true;document.querySelector('.topbar').inert=true;this.input.keys.clear();this.input.drag=null;this.input.pointers.clear();
    document.getElementById('homePlay').textContent=this.game.phase==='deployment'?'Jouer':'Reprendre la partie';document.getElementById('homePlay').focus({preventScroll:true});this.draw(0);
  }
  launch(mode){
    this.home=false;document.body.classList.remove('at-home');document.getElementById('startScreen').hidden=true;document.querySelector('.workspace').inert=false;document.querySelector('.topbar').inert=false;this.pointer=null;this.accumulator=0;this.input.keys.clear();this.input.drag=null;
    if(mode==='play'){if(this.simulation.active)this.simulation.leave();this.closePanel();document.getElementById('startButton').focus({preventScroll:true});}
    else {if(!this.simulation.active)this.simulation.enter();if(mode==='editor')this.simulation.editor.open();}
  }
  panel(pane,force=false){
    const panel=document.querySelector('.command-panel'),open=document.body.classList.contains('command-open');if(open&&panel.dataset.pane===pane&&!force){this.closePanel();return;}panel.dataset.pane=pane;document.body.classList.add('command-open');
    for(const b of document.querySelectorAll('[data-command-tab]')){const on=b.dataset.commandTab===pane;b.setAttribute('aria-selected',String(on));}
    for(const [id,p]of [['armyPanelButton','army'],['formationPanelButton','formation'],['aiPanelButton','ai']])document.getElementById(id).setAttribute('aria-expanded',String(p===pane));
  }
  closePanel(){document.body.classList.remove('command-open');for(const id of ['armyPanelButton','formationPanelButton','aiPanelButton'])document.getElementById(id).setAttribute('aria-expanded','false');}
  editorTab(name){const d=document.getElementById('scenarioDialog');d.dataset.tab=name;for(const b of d.querySelectorAll('[data-scene-tab]'))b.setAttribute('aria-selected',String(b.dataset.sceneTab===name));d.querySelector('.scene-layout').scrollTop=0;}
  organizeEditor(){
    const d=document.getElementById('scenarioDialog'),layout=d.querySelector('.scene-layout'),map=d.querySelector('.scene-map-column'),metadata=d.querySelector('.scene-metadata'),rosters=d.querySelector('.scene-rosters');
    const tabs=document.createElement('div');tabs.className='scene-view-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Rubriques du niveau');tabs.innerHTML='<button data-scene-tab="map" role="tab">Carte</button><button data-scene-tab="army" role="tab">Armées et règles</button><button data-scene-tab="variables" role="tab">Variables</button>';layout.before(tabs);
    const army=document.createElement('section');army.className='scene-army-pane';const name=document.getElementById('sceneName').closest('label');name.classList.add('scene-name-field');map.prepend(name);army.append(rosters,metadata);layout.append(army);
    const files=document.createElement('details');files.className='scene-file-menu';files.id='sceneFiles';files.innerHTML='<summary>Nouveau niveau / Fichiers</summary>';const toolbar=d.querySelector('.scene-toolbar');toolbar.before(files);files.append(toolbar);
    for(const b of tabs.children)b.addEventListener('click',()=>this.editorTab(b.dataset.sceneTab));this.editorTab('map');
  }
  organizeSimulation(){
    const panel=document.getElementById('simulationSidebar');panel.querySelector(':scope>p').textContent='Observer. Sélectionner. Recommencer.';
    panel.querySelector(':scope>.eyebrow').textContent='LABORATOIRE';document.getElementById('simEditScenario').textContent='Éditer le niveau';document.getElementById('simTest').textContent='Tester ce cerveau';
    const tabs=document.createElement('div');tabs.className='sim-view-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Rubriques de simulation');tabs.innerHTML='<button data-sim-tab="run" role="tab">Session</button><button data-sim-tab="settings" role="tab">Réglages</button><button data-sim-tab="brain" role="tab">Cerveau</button>';panel.querySelector('.sim-metrics').before(tabs);
    const details=[...panel.querySelectorAll(':scope>details')];details.forEach((d,i)=>{d.dataset.simPane=i===0?'settings':'brain';d.open=i===0||i===1;});
    document.querySelector('.sim-scenario-tools').dataset.simPane='settings';
    for(const b of tabs.children)b.addEventListener('click',()=>this.simTab(b.dataset.simTab));this.simTab('run');
  }
  simTab(name){const p=document.getElementById('simulationSidebar');p.dataset.tab=name;for(const b of p.querySelectorAll('[data-sim-tab]'))b.setAttribute('aria-selected',String(b.dataset.simTab===name));}
  backdrop(){
    const canvas=document.getElementById('homeBackdrop'),w=innerWidth,h=innerHeight;canvas.width=w;canvas.height=h;const c=canvas.getContext('2d'),g=c.createRadialGradient(w*.5,h*.42,20,w*.5,h*.5,w*.8);g.addColorStop(0,'#243d40');g.addColorStop(.55,'#12232d');g.addColorStop(1,'#070f19');c.fillStyle=g;c.fillRect(0,0,w,h);c.globalAlpha=.13;const size=Math.min(w*.34,500);c.drawImage(this.atlas.castles[0],-size*.12,h-size*.9,size,size);c.drawImage(this.atlas.castles[1],w-size*.85,h-size*.96,size,size);c.globalAlpha=1;c.strokeStyle='#d9bf8010';c.lineWidth=1;for(let i=-10;i<20;i++){c.beginPath();c.moveTo(w/2,h*.55);c.lineTo(i*w*.13,h);c.stroke();}
  }
}
