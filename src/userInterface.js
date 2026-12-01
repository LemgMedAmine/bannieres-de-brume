"use strict";
class UserInterface {
  constructor(game,camera,renderer){
    this.game=game;this.camera=camera;this.renderer=renderer;this.nodes={};this.last={};this.inputs={};this.formationDrag=-1;this.dialogs=[...document.querySelectorAll('dialog')];
    for(const element of document.querySelectorAll('[id]'))this.nodes[element.id]=element;
    this.developerPanel=new DeveloperPanel(game,this);this.autoLab=new AutoLab(game,this,camera);this.buildRoster();this.buildCampaign();this.buildCodex();this.buildSettings();this.bind();this.refreshLevel();this.refresh();
    game.onMessage=text=>this.text('message',text);game.onLoad=()=>{camera.deploymentView(game.commander.pos,game.units);renderer.rebuild();this.refreshLevel();};
  }
  text(id,value){value=String(value);if(this.last[id]!==value){this.nodes[id].textContent=value;this.last[id]=value;}}
  click(id,fn){this.nodes[id].addEventListener('click',fn);}
  buildRoster(){
    for(const [type,count] of Object.entries(this.game.roster)){
      const data=Config.units[type],row=document.createElement('div');row.className='troop-row';
      row.innerHTML=`<canvas width="160" height="198" aria-hidden="true"></canvas><div class="troop-copy"><strong>${data.name}</strong><small>${data.cost} ◈ · ${data.hp} PV</small></div><div class="troop-counter"><button aria-label="Retirer un ${data.name.toLowerCase()}" data-delta="-1">−</button><output id="count-${type}">${count}</output><button aria-label="Recruter un ${data.name.toLowerCase()}" data-delta="1">+</button></div>`;
      row.title=data.description;row.querySelector('canvas').getContext('2d').drawImage(this.renderer.atlas.get(type,0),0,0,160,198);
      const portrait=row.querySelector('canvas');portrait.removeAttribute('aria-hidden');portrait.tabIndex=0;portrait.setAttribute('role','button');portrait.setAttribute('aria-label','Sélectionner les '+data.name.toLowerCase()+'s');
      const choose=()=>{this.game.select(type);this.refresh();};portrait.addEventListener('click',choose);row.querySelector('.troop-copy').addEventListener('click',choose);
      portrait.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();e.stopPropagation();choose();}});
      for(const b of row.querySelectorAll('button'))b.addEventListener('click',()=>{if(!this.game.recruit(type,Number(b.dataset.delta)))this.game.message('Budget, limite d’armée ou phase de bataille incompatible avec ce recrutement.');this.refresh();});
      this.nodes.rosterList.append(row);this.nodes['count-'+type]=row.querySelector('output');
    }
  }
  buildCampaign(){
    this.nodes.campaignGrid.replaceChildren();
    Levels.forEach((level,index)=>{
      const completed=this.game.saved.completed.includes(level.id),button=document.createElement('button');button.className='campaign-card';button.dataset.level=index;
      button.innerHTML=`<div class="campaign-art ${level.id}"><canvas width="800" height="320" aria-hidden="true"></canvas></div><div class="campaign-card-body"><span class="eyebrow">${level.region}</span><h3>${level.name}</h3><p>${level.objective}</p><small>${completed?'✓ VICTOIRE ACQUISE':Config.weather[level.weather].name+' · '+Config.maxArmy+' soldats + commandant'} · Prime : ${level.reward} ◈</small></div>`;
      const preview=button.querySelector('canvas'),ctx=preview.getContext('2d'),world=Config.world;ctx.drawImage(new TerrainPainter(level).create(),0,0,800,320);ctx.fillStyle='#c6ccc3';for(const [x,y,w,h]of level.walls)ctx.fillRect(x/world.width*800,y*320/world.height,w/world.width*800,h*320/world.height);for(const point of level.points){ctx.fillStyle='#f8e7b7';ctx.beginPath();ctx.arc(point.x/world.width*800,point.y*320/world.height,4,0,Math.PI*2);ctx.fill();}
      button.addEventListener('click',()=>{this.game.loadLevel(index);this.nodes.campaignDialog.close();this.refresh();});this.nodes.campaignGrid.append(button);
    });
  }
  buildCodex(){for(const [type,data]of Object.entries(Config.units)){
    const card=document.createElement('article');card.className='codex-card';card.innerHTML=`<canvas width="160" height="198" aria-hidden="true"></canvas><h3>${data.name}</h3><p>${data.description}</p><div class="codex-stats">PV ${data.hp} · Dégâts ${data.damage} · Armure ${Math.round(data.armor*100)} %<br>Vitesse ${data.speed} px/s · Portée ${data.range} px<br>Cadence ${data.cooldown} s · Endurance ${data.stamina}</div>`;
    card.querySelector('canvas').getContext('2d').drawImage(this.renderer.atlas.get(type,0),0,0,160,198);this.nodes.codexGrid.append(card);
  }}
  buildSettings(){
    const qualityLabel=document.createElement('label');qualityLabel.className='field-label';qualityLabel.htmlFor='qualitySelect';qualityLabel.textContent='QUALITÉ ET FLUIDITÉ';
    const quality=document.createElement('select');quality.id='qualitySelect';quality.innerHTML='<option value="auto">Automatique — équilibre</option><option value="fluid">Priorité fluidité</option><option value="high">Qualité maximale</option>';
    this.nodes.weatherDescription.after(qualityLabel,quality);this.nodes.qualitySelect=quality;
    quality.addEventListener('change',()=>{this.game.visualQuality=quality.value;const density=quality.value==='fluid'?1:Math.min(window.devicePixelRatio||1,quality.value==='high'?2:1.5);if(pixelDensity()!==density)pixelDensity(density);});
    for(const [key,w]of Object.entries(Config.weather)){const option=document.createElement('option');option.value=key;option.textContent=w.icon+' '+w.name;this.nodes.weatherSelect.append(option);}
    const specs=[['speed','Vitesse des troupes',.3,2.5,.05],['animationSpeed','Cadence des animations',.5,2.5,.05],['weatherIntensity','Intensité météo visuelle',0,1.5,.05],['damage','Dégâts de combat',.25,3,.05],['health','Points de vie',.25,3,.05],['sight','Rayon de visibilité',.3,2,.05],['force','Force de steering',.2,3,.05],['separation','Séparation',0,3,.1],['cohesion','Cohésion',0,3,.1],['fatigue','Épuisement',0,3,.1],['timeScale','Vitesse de simulation',.25,3,.25]];
    for(const [key,label,min,max,step]of specs){
      const wrap=document.createElement('div');wrap.innerHTML=`<label class="slider-label" for="param-${key}">${label}<output id="value-${key}">×1</output></label><input id="param-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${this.game.settings[key]}">`;
      const input=wrap.querySelector('input'),output=wrap.querySelector('output');this.inputs[key]={input,output};
      input.addEventListener('input',()=>{this.game.settings[key]=Number(input.value);if(this.game.developer.enabled){this.game.developer.set('global.'+key,Number(input.value));this.game.developer.save();}if(key==='health')this.game.applyStatSettings();output.textContent='×'+Number(input.value).toFixed(2);});output.textContent='×'+this.game.settings[key].toFixed(2);this.nodes.parameterSliders.append(wrap);
    }
    const behaviors={normal:'Décision normale',seek:'Seek',flee:'Flee',arrival:'Arrival',pursuit:'Pursuit',evasion:'Evasion',offset:'Offset pursuit',wander:'Wander',path:'Path following',wall:'Wall following',flow:'Flow field',collision:'Collision avoidance',separation:'Separation',cohesion:'Cohesion',alignment:'Alignment',flocking:'Flocking',leader:'Leader following',interpose:'Interpose',shadow:'Shadow',docking:'Docking',hide:'Hide',explore:'Explore / forage',boundaries:'Containment',dithering:'Prioritized dithering'};
    for(const [value,name]of Object.entries(behaviors)){const o=document.createElement('option');o.value=value;o.textContent=name;this.nodes.behaviorSelect.append(o);}
  }
  bind(){
    this.click('campaignButton',()=>{this.buildCampaign();this.nodes.campaignDialog.showModal();});this.click('codexButton',()=>this.nodes.codexDialog.showModal());this.click('helpButton',()=>this.nodes.helpDialog.showModal());
    this.click('battleTab',()=>{this.nodes.settingsDrawer.classList.add('hidden');});
    for(const id of ['settingsButton','weatherButton'])this.click(id,()=>this.nodes.settingsDrawer.classList.toggle('hidden'));
    this.click('closeSettings',()=>this.nodes.settingsDrawer.classList.add('hidden'));
    for(const button of document.querySelectorAll('[data-close]'))button.addEventListener('click',()=>button.closest('dialog').close());
    for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
    this.click('cameraButton',()=>{this.camera.locked=!this.camera.locked;this.refresh();});this.click('zoomIn',()=>this.camera.zoomBy(1.2));this.click('zoomOut',()=>this.camera.zoomBy(1/1.2));
    this.click('selectAll',()=>{this.game.select();this.refresh();});this.click('selectCommander',()=>{this.game.select('commander');this.refresh();});this.click('moveButton',()=>this.setOrderMode(!this.input?.orderMode));this.click('holdButton',()=>this.hold());this.click('rallyButton',()=>{if(this.game.autoAI)this.autoLab.stopAuto();this.game.rally();this.refresh();});
    this.click('activateFormation',()=>{if(this.game.autoAI)this.autoLab.stopAuto();this.game.formation.activate(this.game,this.nodes.formationScope.value);this.refresh();});
    this.click('chargeButton',()=>{if(this.game.autoAI)this.autoLab.stopAuto();this.game.toggleCharge();this.refresh();});
    this.click('dragonAbility',()=>{if(this.game.phase==='battle'&&this.game.dragonBond==='ready'){this.input.dragonAimMode=!this.input.dragonAimMode;this.input.drag=null;this.game.message(this.input.dragonAimMode?'Touchez ou cliquez le point où le dragon doit lancer son feu géant. Échap pour annuler.':'Visée du dragon annulée.');this.nodes.dragonAbility.blur();this.refresh();}});
    this.click('releaseFormation',()=>{this.game.formation.release(this.game,this.nodes.formationScope.value);this.refresh();});
    this.click('startButton',()=>{if(this.game.phase==='deployment')this.game.start();else this.game.pause();this.refresh();});
    this.click('dismissTip',()=>this.nodes.deploymentTip.classList.add('hidden'));
    this.click('retryButton',()=>{this.game.loadLevel(this.game.levelIndex);this.refresh();});this.click('nextButton',()=>{if(this.game.levelIndex<Levels.length-1)this.game.loadLevel(this.game.levelIndex+1);else this.nodes.campaignDialog.showModal();this.refresh();});
    this.nodes.difficulty.addEventListener('change',()=>{this.game.difficulty=this.nodes.difficulty.value;this.game.loadLevel(this.game.levelIndex);this.refresh();});
    this.nodes.weatherSelect.addEventListener('change',()=>{this.game.weather.set(this.nodes.weatherSelect.value);this.refreshWeather();});
    this.nodes.formationScope.addEventListener('change',()=>{const f=this.game.formation;f.scope=this.nodes.formationScope.value;f.shape=f.shapes[f.scope]||f.shapes.all;this.refreshFormation();});
    for(const button of document.querySelectorAll('[data-formation]'))button.addEventListener('click',()=>{if(this.game.autoAI)this.autoLab.stopAuto();this.game.formation.apply(this.game,button.dataset.formation,this.nodes.formationScope.value);this.refreshFormation();this.game.message(this.game.formation.activeCount(this.game)?'Formation modifiée pour le groupe actif.':'Formation préparée. Cliquez sur « Activer la formation » pour rassembler les troupes.');});
    for(const id of ['spacing','angle'])this.nodes[id].addEventListener('input',()=>{this.game.formation[id]=Number(this.nodes[id].value);this.game.formation.apply(this.game);this.refreshFormation();});
    this.click('editFormation',()=>{this.nodes.formationDialog.showModal();this.formationCanvasFrame=this.fitFormationCanvas();this.drawFormation();});
    this.nodes.debugToggle.addEventListener('change',()=>{Vehicle.debug=this.nodes.debugToggle.checked;});
    this.click('resetSettings',()=>{Object.assign(this.game.settings,{speed:1,damage:1,health:1,sight:1,force:1,separation:1.4,cohesion:1,fatigue:1,timeScale:1,animationSpeed:1.35,weatherIntensity:1});if(this.game.developer.enabled){for(const key of Object.keys(this.inputs))this.game.developer.set('global.'+key,this.game.settings[key]);this.game.developer.save();}this.game.applyStatSettings();for(const [key,n]of Object.entries(this.inputs)){n.input.value=this.game.settings[key];n.output.textContent='×'+this.game.settings[key].toFixed(2);}});
    this.click('runChecks',()=>this.runChecks());this.click('exportDebug',()=>this.exportDebug());
    this.click('applyBehavior',()=>{for(const u of this.game.units)if(this.game.selected.has(u.id)&&!u.team){u.behaviorOverride=this.nodes.behaviorSelect.value==='normal'?null:this.nodes.behaviorSelect.value;}this.game.message('Comportement appliqué à la sélection.');});
    this.nodes.minimap.addEventListener('pointerdown',e=>{const r=e.currentTarget.getBoundingClientRect();this.camera.locked=false;this.camera.center({x:(e.clientX-r.left)/r.width*this.game.map.width,y:(e.clientY-r.top)/r.height*this.game.map.height});});
    this.bindFormation();
  }
  hold(){if(this.game.autoAI)this.autoLab.stopAuto();for(const u of this.game.units)if(this.game.selected.has(u.id)&&u.team===0&&u.alive){u.followFormation=false;u.order={x:u.pos.x,y:u.pos.y,mode:'hold'};u.path=[];u.pathIndex=0;u.pathTimer=0;}this.game.message('Tenir la position : les troupes défendent sans poursuivre.');}
  setOrderMode(enabled){if(this.input)this.input.orderMode=enabled;this.nodes.moveButton.classList.toggle('active',enabled);this.nodes.canvasHost.style.cursor=enabled?'crosshair':'';}
  toggleDebug(){Vehicle.debug=!Vehicle.debug;this.nodes.debugToggle.checked=Vehicle.debug;}
  refreshLevel(){
    if(this.input)this.input.dragonAimMode=false;
    const g=this.game;this.text('missionName',g.level.name);this.text('regionLabel',g.level.region);this.text('objectiveLabel',g.level.objective);this.text('message',g.events[0]?.text||g.level.briefing);
    this.nodes.weatherSelect.value=g.weather.kind;this.nodes.difficulty.value=g.difficulty;this.refreshWeather();
    this.nodes.resultPanel.classList.add('hidden');this.nodes.deploymentTip.classList.remove('hidden');
  }
  refreshWeather(){const w=this.game.weather;this.text('weatherName',w.name);this.text('weatherIcon',w.icon);this.text('weatherEffect',w.description.split('.')[0]);this.text('weatherDescription',w.description);}
  refreshFormation(){
    const f=this.game.formation,active=f.activeCount(this.game),total=f.members(this.game).length;
    this.text('spacingValue',f.spacing+' px');this.text('angleValue',f.angle+'°');
    for(const button of document.querySelectorAll('[data-formation]'))button.classList.toggle('active',button.dataset.formation===f.shape);
    const leaderAlive=this.game.commander.alive;
    const chargeStatus=leaderAlive?'Charge active · E pour reprendre la formation':'Charge active · E pour tenir la position';
    this.text('formationStatus',this.game.chargeMode?chargeStatus:!leaderAlive?'Commandant tombé · survivants sous vos ordres':active?'Formation active · '+active+' / '+total+' troupes'+(this.game.phase==='deployment'&&f.deploymentScale<.99?' · resserrée dans le camp':''):'Placement libre · formation en attente');
    this.text('activateFormation',active?'Rassembler le groupe':'Activer la formation');this.nodes.releaseFormation.disabled=active===0;
    this.nodes.activateFormation.disabled=!leaderAlive||!total||!['deployment','battle','paused'].includes(this.game.phase);
  }
  refresh(){
    const g=this.game,deploy=g.phase==='deployment';this.refreshFormation();this.text('budgetValue',g.budget-g.cost);this.text('armyValue',g.armySize);
    for(const [type,count]of Object.entries(g.roster))this.text('count-'+type,count);
    for(const row of this.nodes.rosterList.children){const type=Object.keys(g.roster)[Array.prototype.indexOf.call(this.nodes.rosterList.children,row)];const [minus,plus]=row.querySelectorAll('button');minus.disabled=!deploy||!g.roster[type];plus.disabled=!deploy||g.cost+Config.units[type].cost>g.budget||g.armySize>=Config.maxArmy;}
    const bond=g.dragonBond,aiming=!!this.input?.dragonAimMode;
    this.text('dragonStatus',bond==='wild'?'Cœur du dragon à retrouver':bond==='ready'?'Dragon lié · 1 feu disponible':'Pouvoir du dragon utilisé');
    this.text('dragonHint',bond==='wild'?'Ramassez le cœur rouge sur la carte.':bond==='spent'?'Le dragon reste apaisé.':g.phase==='paused'?'Reprenez la bataille pour lancer le feu.':aiming?'Touchez le point à frapper. Échap : annuler.':'Visez avec la souris, puis R.');
    this.nodes.dragonPanel.dataset.state=bond;this.nodes.dragonAbility.disabled=bond!=='ready'||g.phase!=='battle';this.nodes.dragonAbility.setAttribute('aria-pressed',String(aiming));
    this.nodes.difficulty.disabled=!deploy||!!g.level.challenge;this.text('difficultyDetail',Config.difficulties[g.difficulty].label+' · PV ×'+Config.difficulties[g.difficulty].hp+' · Dégâts ×'+Config.difficulties[g.difficulty].damage);
    this.text('recruitPhase',deploy?'RECRUTEMENT':'ARMÉE ENGAGÉE');this.text('recruitHint',deploy?'Sélectionnez une troupe ou son portrait, puis touchez le terrain ou glissez-la pour la placer.':'Sol : marcher. Ennemi : poursuivre et attaquer automatiquement. Cliquez ou touchez pour donner l’ordre.');
    const phases={deployment:'DÉPLOIEMENT',battle:'BATAILLE',paused:'EN PAUSE',victory:'VICTOIRE',defeat:'DÉFAITE'};this.text('phaseBadge',phases[g.phase]);
    const seconds=Math.floor(g.time);this.text('battleClock',String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'));
    const visibleEnemies=g.units.filter(u=>u.team&&u.alive&&g.isVisible(u)).length;this.text('enemyCount','En vue : '+visibleEnemies);
    const locked=this.camera.locked&&g.commander.alive;
    this.text('cameraLabel',locked?'Commandant verrouillé':'Caméra libre');this.text('zoomValue',Math.round(this.camera.zoom*100)+' %');
    this.nodes.cameraButton.classList.toggle('active',locked);this.nodes.cameraButton.disabled=!g.commander.alive;
    this.nodes.selectCommander.disabled=this.nodes.rallyButton.disabled=!g.commander.alive;
    this.nodes.deploymentTip.classList.toggle('hidden',!deploy||this.nodes.deploymentTip.dataset.dismissed==='true');
    const labels={deployment:'Lancer la bataille',battle:'Mettre en pause',paused:'Reprendre',victory:'Bataille terminée',defeat:'Bataille terminée'};
    if(this.last.start!==labels[g.phase]){this.nodes.startButton.innerHTML=labels[g.phase]+' <span>ESPACE</span>';this.last.start=labels[g.phase];}
    this.nodes.startButton.disabled=['victory','defeat'].includes(g.phase);
    this.nodes.chargeButton.disabled=!['deployment','battle','paused'].includes(g.phase)||!g.units.some(u=>u.team===0&&u.alive);
    this.nodes.chargeButton.title=g.chargeMode?(g.commander.alive?'Charge active — E pour reprendre la formation.':'Charge active — E pour tenir la position.'):deploy?'Charger (E) : lancer la bataille et envoyer toute l’armée attaquer.':'Charger (E) : envoyer les unités alliées à l’attaque.';
    this.nodes.chargeButton.setAttribute('aria-pressed',String(g.chargeMode));this.nodes.chargeButton.classList.toggle('active',g.chargeMode);
    const selected=g.units.filter(u=>g.selected.has(u.id)&&u.alive),single=selected.length===1?selected[0]:null;
    this.text('selectionName',single?single.base.name:selected.length+' unités');this.text('selectionStats',single?Math.ceil(single.hp)+' / '+Math.ceil(single.maxHp)+' PV · END '+Math.round(single.stamina):'Alliés : '+g.units.filter(u=>u.team===0&&u.alive).length+' · '+g.map.points.filter(p=>p.owner===0).length+'/'+g.map.points.length+' positions');
    this.text('fpsValue',Math.round(this.renderer.fps)+' FPS');
    this.text('debugStats','Unités actives : '+g.units.filter(u=>u.alive).length+'\nAffichés : '+this.renderer.stats.drawn+' · Hors écran : '+this.renderer.stats.culled+'\nMétéo : '+this.renderer.weatherLayer.activeCount+' / 320 particules\nRequêtes A* : '+g.navigation.searches+'\nRendu : '+this.renderer.drawMs.toFixed(1)+' ms · '+Math.round(this.renderer.fps)+' FPS\nPas physique : 16,67 ms · IA '+g.difficulty);
    for(const castle of g.castles){this.text('castleHp'+castle.team,Math.ceil(castle.hp)+' / '+Math.ceil(castle.maxHp));this.nodes['castleBar'+castle.team].style.width=(castle.hp/castle.maxHp*100)+'%';}
    this.developerPanel.refreshStatus();
    this.autoLab.refresh();
    if(g.result){this.nodes.resultPanel.classList.remove('hidden');this.text('resultEyebrow',g.result.won?'LES MARCHES SE SOUVIENDRONT':'LA BANNIÈRE S’EST TUE');this.text('resultTitle',g.result.won?'Le terrain est à vous.':'La bataille est perdue.');this.text('resultDescription',g.result.won?`${g.result.survivors} survivant(s). ${g.result.fresh?'Prime permanente : +'+g.result.reward+' or pour les prochaines armées.':'Prime de cette carte déjà acquise.'}`:'Votre château a été détruit. Protégez ses accès et menez le siège adverse.');this.text('nextButton',g.levelIndex<Levels.length-1?'Niveau suivant':'Choisir une carte');}
    this.renderer.minimap(this.nodes.minimap);
  }
  fitFormationCanvas(){
    const members=this.game.formation.members(this.game),centered=members.some(u=>u.slot?.centered);
    if(!centered)return {x:340,scale:.48,centered};
    const extent=Math.max(1,...members.map(u=>Math.max(Math.abs(u.slot?.x??0),Math.abs(u.slot?.y??0))));
    return {x:280,scale:Math.min(.48,170/extent),centered};
  }
  bindFormation(){
    const canvas=this.nodes.formationCanvas;const coords=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*560/r.width,y:(e.clientY-r.top)*380/r.height};};
    canvas.addEventListener('pointerdown',e=>{const p=coords(e),members=this.game.formation.members(this.game);let best=22**2;this.formationDrag=-1;
      const {x,scale}=this.formationCanvasFrame;
      members.forEach((u,i)=>{const s=u.slot||{x:0,y:0},d=(p.x-(x+s.x*scale))**2+(p.y-(190+s.y*scale))**2;if(d<best){best=d;this.formationDrag=i;}});canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{if(this.formationDrag<0)return;const p=coords(e),{x,scale}=this.formationCanvasFrame;this.game.formation.custom(this.game,this.formationDrag,Math.round((Math.max(15,Math.min(545,p.x))-x)/scale),Math.round((Math.max(15,Math.min(365,p.y))-190)/scale));this.drawFormation();});
    canvas.addEventListener('pointerup',()=>{this.formationDrag=-1;this.game.message('Formation personnalisée enregistrée pour ce groupe.');});canvas.addEventListener('pointercancel',()=>{this.formationDrag=-1;});
  }
  drawFormation(){
    const c=this.nodes.formationCanvas.getContext('2d'),f=this.game.formation,members=f.members(this.game);
    const {x:origin,scale,centered}=this.formationCanvasFrame,radius=centered&&members.length>60?4:8;
    c.clearRect(0,0,560,380);c.fillStyle='#11251e';c.fillRect(0,0,560,380);c.strokeStyle='#8ca27a20';
    for(let x=4;x<560;x+=24){c.beginPath();c.moveTo(x,0);c.lineTo(x,380);c.stroke();}
    for(let y=22;y<380;y+=24){c.beginPath();c.moveTo(0,y);c.lineTo(560,y);c.stroke();}
    c.fillStyle='#efd18d';c.font='27px Georgia';c.textAlign='center';c.fillText('♛',origin,199);
    members.forEach((u,i)=>{
      const p=u.slot||{x:0,y:0},x=origin+p.x*scale,y=190+p.y*scale;
      c.fillStyle=u.base.color;c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fill();
      if(radius===8){c.fillStyle='#13281e';c.font='9px monospace';c.fillText(String(i+1),x,y+3);}
    });
    const scope=f.scope==='all'?'Toute l’armée':Config.units[f.scope].name;
    this.text('formationEditorHint',members.length+' emplacements · '+scope+' · '+(centered?'Le commandant est au centre du cercle.':'Les rangs se reforment derrière le commandant.'));
  }
  diagnostics(){const g=this.game,r=this.renderer,c=this.camera;return {date:new Date().toISOString(),level:g.level.id,world:{width:g.map.width,height:g.map.height},phase:g.phase,chargeMode:g.chargeMode,developer:g.developer.export(),castles:g.castles.map(c=>({team:c.team,x:c.pos.x,y:c.pos.y,hp:c.hp,maxHp:c.maxHp,alive:c.alive})),dragon:{bond:g.dragonBond,x:g.dragon.pos.x,y:g.dragon.pos.y,state:g.dragon.state,integrations:g.dragon.integrations,heart:{x:g.dragonHeart.pos.x,y:g.dragonHeart.pos.y,available:g.dragonHeart.alive}},weather:g.weather.kind,difficulty:g.difficulty,settings:{...g.settings},camera:{x:c.pos.x,y:c.pos.y,zoom:c.zoom,minZoom:c.minZoom,locked:c.locked,viewport:{...c.viewport}},fps:r.fps,render:{quality:g.visualQuality,drawMs:r.drawMs,frameMs:r.frameMs,drawn:r.stats.drawn,culled:r.stats.culled,weatherParticles:r.weatherLayer.activeCount},units:g.units.map(u=>({id:u.id,type:u.type,team:u.team,alive:u.alive,x:u.pos.x,y:u.pos.y,vx:u.vel.x,vy:u.vel.y,hp:u.hp,stamina:u.stamina,integrations:u.integrations,state:u.state,passage:u.passageState,yieldTime:u.yieldTime,facing:u.facing,travelHeading:u.travelHeading,order:u.order?{...u.order}:null,followFormation:u.followFormation,behavior:u.behaviorOverride||'normal'}))};}
  runChecks(){const g=this.game,checks=[['Toutes les entités héritent de Vehicle',[...g.units,...g.map.obstacles,...g.projectiles,...g.effects,...g.castles,g.dragon,g.dragonHeart,...this.renderer.weatherParticles].every(u=>u instanceof Vehicle)],['Positions, vitesses et PV finis',g.units.every(u=>Number.isFinite(u.pos.x+u.pos.y+u.vel.x+u.vel.y+u.hp))],['Accélérations remises à zéro',g.units.every(u=>u.acc.magSq()<.001)],['Vitesses bornées',g.units.every(u=>u.vel.mag()<=u.maxSpeed+.01)],['Aucune unité dans un obstacle',g.units.every(u=>!u.alive||!g.map.isBlocked(u.pos.x,u.pos.y,u.radius))],['Budget et population valides',g.cost<=g.budget&&g.armySize<=Config.maxArmy&&g.units.filter(u=>u.team===1&&u.type!=='commander').length<=Config.maxArmy],['Debug et interface synchronisés',this.nodes.debugToggle.checked===Vehicle.debug],['Effets et projectiles bornés',g.effects.length<=180&&g.projectiles.length<=400]];this.text('checkResults',checks.map(([name,ok])=>(ok?'✓ ':'✗ ')+name).join('\n'));return checks;}
  exportDebug(){const blob=new Blob([JSON.stringify(this.diagnostics(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='bannieres-diagnostic.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
}
