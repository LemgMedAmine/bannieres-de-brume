"use strict";
class SimulationMode {
  constructor(game,camera,renderer,ui,input){
    this.live=game;this.camera=camera;this.mainRenderer=renderer;this.ui=ui;this.input=input;this.active=false;this.running=false;this.job=null;this.renderer=null;this.display=null;this.debt=0;this.hold=0;this.speed=8;this.follow=false;this.drag=null;this.lastRefresh=0;
    const click=(id,fn)=>document.getElementById(id).addEventListener('click',fn);
    click('simulationTab',()=>this.enter());click('autoWatch',()=>this.enter());click('battleTab',()=>this.leave());click('simExit',()=>this.leave());
    click('simStart',()=>this.running?this.toggle():this.startConfigured());click('simRestart',()=>{this.testing=false;this.newSeries();});click('simStep',()=>this.singleStep());
    click('simUse',()=>{if(!this.job?.bestRecord)return;if(this.scenario){this.startTest();return;}this.leave();this.ui.autoLab.replay();});click('simTest',()=>this.startTest());
    click('simFit',()=>{this.follow=false;this.fit();});click('simFollow',()=>{this.overview=false;this.follow=!this.follow;if(this.follow)camera.setZoom(.65);this.refresh();});
    click('simZoomIn',()=>{this.overview=false;camera.zoomBy(1.25);});click('simZoomOut',()=>{this.overview=false;camera.zoomBy(1/1.25);});
    for(const id of ['simPopulation','simDuration','simMutation','simSpeed'])document.getElementById(id).addEventListener('input',()=>{this.speed=Number(document.getElementById('simSpeed').value);this.refresh();});
    document.getElementById('simMinimap').addEventListener('pointerdown',e=>{const r=e.currentTarget.getBoundingClientRect();this.overview=false;this.follow=false;camera.center({x:(e.clientX-r.left)/r.width*this.display.map.width,y:(e.clientY-r.top)/r.height*this.display.map.height});});
    this.scenario=null;this.testing=false;this.editor=new ScenarioEditor(this);
  }
  enter(){
    if(this.active)return;for(const d of this.ui.dialogs)if(d.open)d.close();
    if(this.ui.autoLab.worker)this.ui.autoLab.stopTraining();
    this.savedCamera={pos:this.camera.pos.copy(),zoom:this.camera.zoom,locked:this.camera.locked,allowOverview:this.camera.allowOverview};this.input.keys.clear();this.input.drag=null;this.input.pointers.clear();this.camera.pan={x:0,y:0};this.camera.locked=false;this.camera.allowOverview=true;this.camera.vel.set(0,0);
    this.active=true;this.running=false;document.body.classList.add('simulation-mode');document.getElementById('simulationTab').classList.add('active');document.getElementById('battleTab').classList.remove('active');
    if(!this.job)this.newSeries();else this.refresh();requestAnimationFrame(()=>{if(this.active)this.fit();});
  }
  leave(){
    if(!this.active)return;this.running=false;this.active=false;this.drag=null;this.input.keys.clear();this.camera.pan={x:0,y:0};this.camera.vel.set(0,0);document.body.classList.remove('simulation-mode');
    document.getElementById('simulationTab').classList.remove('active');document.getElementById('battleTab').classList.add('active');
    this.camera.allowOverview=this.savedCamera.allowOverview;this.camera.pos.set(this.savedCamera.pos);this.camera.zoom=this.savedCamera.zoom;this.camera.locked=this.savedCamera.locked;this.camera.constrain();this.ui.refresh();
  }
  newSeries(){
    this.running=false;this.debt=0;this.hold=0;
    const source=document.getElementById('simOrigin').value,brain=this.testBrain||(source==='random'?NeuralBrain.random(()=>Math.random()):source==='current'&&this.job?this.job.champion.copy():this.scenario?this.editor.savedBrain(this.scenario)||this.ui.autoLab.brain.copy():this.ui.autoLab.brain.copy());this.testBrain=null;
    this.job=new EvolutionTrainer({population:this.testing?1:Number(document.getElementById('simPopulation').value),seconds:Number(document.getElementById('simDuration').value),mutation:Number(document.getElementById('simMutation').value),trials:1,generations:this.testing?1:0,seed:this.scenario?.parameters['learning.seed']??71021,amplitude:this.scenario?.parameters['learning.amplitude']??.24,scenario:this.scenario},brain);
    if(!this.testing){const record=(type,data)=>this.scenario?this.editor.storeBrain(this.scenario,data):this.ui.autoLab.receive({type,data});this.job.onBest=data=>record('best',data);this.job.onGeneration=data=>record('generation',data);}
    this.job.beginEpisode();this.attach(this.job.current);this.fit();this.refresh();
  }
  attach(game){
    this.display=game;
    if(!this.renderer)this.renderer=new Renderer(game,this.camera,this.mainRenderer.atlas);
    else {const changed=(this.renderer.game.level.cacheKey||this.renderer.game.level.id)!==(game.level.cacheKey||game.level.id);this.renderer.game=game;this.renderer.weatherLayer.game=game;if(changed)this.renderer.rebuild();else this.renderer.staticEntries=[...game.map.obstacles,...game.level.walls.map(wall=>({wall,pos:{x:wall[0],y:wall[1]+wall[3]}}))];}
    this.renderer.spectator=true;
  }
  fit(){if(!this.display)return;this.overview=true;this.camera.setZoom(this.camera.minZoom);this.camera.center({x:this.display.map.width/2,y:this.display.map.height/2});}
  toggle(){if(!this.active)return;this.running=!this.running;this.debt=0;this.refresh();}
  step(){
    if(this.job.completed)return false;
    if(!this.job.current){this.job.beginEpisode();this.attach(this.job.current);}
    this.job.step();
    if(!this.job.current){this.hold=.65;this.debt=0;if(this.job.completed)this.running=false;return false;}return true;
  }
  singleStep(){if(this.running||!this.active)return;if(!this.job.steps&&this.job.generation===1&&!this.job.records.length)this.newSeries();this.hold=0;this.step();this.refresh();}
  advance(dt){
    if(!this.active||!this.running)return;
    if(this.hold>0){this.hold=Math.max(0,this.hold-dt);return;}
    this.debt=Math.min(this.debt+Math.min(.1,dt)*this.speed*this.display.settings.timeScale,2);const end=performance.now()+9;
    while(this.debt>=Config.step&&performance.now()<end){this.debt-=Config.step;if(!this.step())break;}
  }
  draw(dt,frameMs){
    this.advance(dt);const g=this.display,c=this.camera;c.pan.x=0;c.pan.y=0;
    if(this.follow&&g.autoAI.decisions){const p=g.autoAI.center;c.center(p);}else {c.constrain();}
    this.renderer.draw(this.running?Math.min(.1,dt):0,1,frameMs);
    if(performance.now()-this.lastRefresh>100){this.refresh();this.lastRefresh=performance.now();}
  }
  pointerDown(e){e.preventDefault();this.overview=false;this.follow=false;this.input.canvas.setPointerCapture(e.pointerId);this.drag={x:e.clientX,y:e.clientY};}
  pointerMove(e){if(!this.drag)return;const c=this.camera;c.pos.x-=(e.clientX-this.drag.x)/c.zoom;c.pos.y-=(e.clientY-this.drag.y)/c.zoom;c.vel.set(0,0);c.constrain();this.drag={x:e.clientX,y:e.clientY};}
  key(e,down){
    if(this.editor.dialog.open)return;
    if(!down||e.repeat||/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName))return;
    if(e.code==='Space'){e.preventDefault();this.running?this.toggle():this.startConfigured();}if(e.code==='Escape')this.leave();if(e.code==='Home'){this.follow=false;this.fit();}
  }
  refresh(){
    if(!this.job)return;const j=this.job,g=this.display,text=(id,s)=>document.getElementById(id).textContent=s;
    text('simPopulationValue',document.getElementById('simPopulation').value+' cerveaux');text('simDurationValue',document.getElementById('simDuration').value+' s');text('simMutationValue',Math.round(Number(document.getElementById('simMutation').value)*100)+' %');text('simSpeedValue','×'+this.speed);
    for(const id of ['simPopulation','simDuration','simMutation','simOrigin'])document.getElementById(id).disabled=this.running||j.steps>0||j.generation>1;
    text('simStart',j.completed?'Relancer le test':this.running?'Mettre en pause':j.steps||j.generation>1?'Reprendre la simulation':'Lancer la simulation');document.getElementById('simStart').setAttribute('aria-pressed',String(this.running));document.getElementById('simStep').disabled=this.running||j.completed;document.getElementById('simUse').disabled=!j.bestRecord;text('simUse',this.scenario?'Tester le meilleur ici':'Utiliser le meilleur en partie');text('simLevelName',g.level.name);text('simScenarioNotice',this.notice|| (this.scenario?'Scénario personnel · meilleur cerveau sauvegardé séparément.':'Chaque niveau garde ses propres règles et son meilleur cerveau.'));
    // Avant le premier pas, les curseurs préparent une nouvelle série.
    text('simGeneration',j.generation);text('simCandidate',Math.min(j.options.population,j.candidate+(j.current?1:0))+' / '+j.options.population);text('simBest',Number.isFinite(j.bestFitness)?Math.round(j.bestFitness):'—');
    text('simStatus',j.completed?'TEST TERMINÉ':!this.running?'EN PAUSE':this.testing?'TEST · SANS MUTATION':this.hold>0?'ESSAI TERMINÉ':'SIMULATION EN DIRECT');text('simTime',g.time.toFixed(1)+' / '+j.options.seconds+' s');
    document.getElementById('simEpisodeProgress').value=Math.min(1,g.time/j.options.seconds);
    text('simTactic',TacticalAI.actions[g.autoAI.action]||'Observation du terrain');text('simFormation',({line:'Ligne',wedge:'Coin',column:'Colonne',circle:'Cercle'})[g.autoAI.shape]);text('simDefense',g.adaptiveEnemy?.tactic||'Défense en place');
    const score=j.score(g);text('simScore',Math.round(score.fitness));text('simForces',score.survivors+' alliés · '+score.enemies+' ennemis');text('simCastle',Math.round(score.castleDamage*100)+' % du château détruit');
    text('simEpisodeResult',!j.current?(j.latest.won?'Victoire !':g.phase==='defeat'?'Château allié détruit':'Temps écoulé')+' · score '+Math.round(j.latest.fitness):'Graine commune '+g.scenarioSeed+' · '+((g.initialAllies||101)-1)+' contre '+((g.initialEnemies||101)-1));
    document.getElementById('simFollow').setAttribute('aria-pressed',String(this.follow));
    const history=j.history.slice(-8);text('simHistory',history.length?history.map(r=>'G'+r.generation+'   meilleur '+Math.round(r.best)+'   moyenne '+Math.round(r.average)).join('\n'):'La première génération est en cours d’évaluation.');
    const records=j.records.slice().sort((a,b)=>b.fitness-a.fitness);text('simRanking',records.length?records.map((r,i)=>(i+1)+'. Cerveau '+(r.candidate+1)+' · '+Math.round(r.fitness)+(r.wins?' · victoire':'')).join('\n'):'Les scores apparaissent après chaque bataille.');
    this.drawNetwork();if(this.renderer)this.renderer.minimap(document.getElementById('simMinimap'));
  }
  startConfigured(){
    if(this.job.completed||!this.job.steps&&this.job.generation===1&&!this.job.records.length)this.newSeries();this.toggle();
  }
  startTest(){this.testBrain=this.job?.champion.copy()||this.ui.autoLab.brain.copy();this.testing=true;this.newSeries();this.running=true;this.refresh();}
  drawNetwork(){
    const canvas=document.getElementById('simNetwork'),c=canvas.getContext('2d'),ai=this.display.autoAI,columns=[ai.inputs,ai.brain.hiddenValues,ai.outputs],xs=[24,145,266];c.clearRect(0,0,290,200);c.fillStyle='#10232e';c.fillRect(0,0,290,200);
    for(let layer=0;layer<2;layer++)for(let i=0;i<columns[layer].length;i++)for(let k=0;k<columns[layer+1].length;k++){
      const weight=layer===0?ai.brain.weights[k*21+i]:ai.brain.weights[336+k*17+i];if(Math.abs(weight)<.25)continue;c.strokeStyle=weight>0?'#b9d99b24':'#e28c7b24';c.lineWidth=Math.min(1.5,Math.abs(weight)*.35);c.beginPath();c.moveTo(xs[layer],24+i*150/(columns[layer].length-1));c.lineTo(xs[layer+1],24+k*150/(columns[layer+1].length-1));c.stroke();
    }
    columns.forEach((col,l)=>col.forEach((value,i)=>{c.fillStyle=value<0?'#e59886':'#b2dbbb';c.globalAlpha=.25+Math.abs(value)*.75;c.beginPath();c.arc(xs[l],24+i*150/(col.length-1),l===2&&(i===ai.action||i===8+TacticalAI.shapes.indexOf(ai.shape))?5:3,0,Math.PI*2);c.fill();}));c.globalAlpha=1;c.fillStyle='#9bb4c0';c.font='10px Segoe UI';c.fillText('20 observations',4,194);c.fillText('16 neurones',112,194);c.fillText('12 décisions',228,194);
  }
}
