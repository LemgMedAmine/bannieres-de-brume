"use strict";
class AutoLab {
  constructor(game,ui,camera){
    this.game=game;this.ui=ui;this.camera=camera;this.dialog=document.getElementById('autoDialog');this.worker=null;this.status='idle';this.session=false;this.best=null;this.progress=null;this.validation=null;this.brain=NeuralBrain.starter();this.source='Cerveau initial guidé · non entraîné';
    try{const saved=JSON.parse(localStorage.getItem('bannieres-brain-v1')||'null');if(this.accept(saved,false))this.source='Meilleur cerveau local';}catch{}
    if(!this.best)fetch('assets/ai/champion.json').then(r=>r.ok?r.json():null).then(data=>{if(!this.best&&this.accept(data,false)){this.source=data.trained?'Champion fourni · entraîné en simulation':'Cerveau initial guidé · non entraîné';this.refresh();}}).catch(()=>{});
    document.getElementById('autoLabButton').addEventListener('click',()=>{this.dialog.showModal();this.refresh();});
    document.getElementById('autoToggle').addEventListener('click',()=>this.toggleAuto());
    document.getElementById('autoReplay').addEventListener('click',()=>this.replay());
    document.getElementById('autoTrain').addEventListener('click',()=>this.train());
    document.getElementById('autoStop').addEventListener('click',()=>this.stopTraining());
    document.getElementById('autoValidate').addEventListener('click',()=>this.validate());
    document.getElementById('autoExport').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(this.model(),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='bannieres-meilleur-cerveau.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
    document.getElementById('autoImport').addEventListener('change',async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>250000)throw new Error('Fichier trop volumineux.');if(!this.accept(JSON.parse(await file.text()),true))throw new Error('Architecture ou poids du réseau invalides.');if(this.worker)this.stopTraining();this.source='Cerveau importé · à valider';this.validation=null;this.save();this.refresh();}catch(error){this.feedback('Import impossible : '+error.message);}finally{e.target.value='';}});
    document.getElementById('dragonView').addEventListener('click',()=>{camera.locked=false;camera.center({x:game.dragon.pos.x,y:game.dragon.pos.y-140});});
    for(const id of ['trainPopulation','trainDuration','trainTrials','trainMutation'])document.getElementById(id).addEventListener('input',()=>this.refreshOptions());
    this.refreshOptions();
  }
  feedback(text){document.getElementById('autoFeedback').textContent=text;}
  accept(data,imported){
    if(!data||data.version!==1||data.kind!=='bannieres-neuroevolution'||data.scenario!=='citadel-v1')return false;
    const brain=NeuralBrain.import(data.brain);if(!brain)return false;this.brain=brain;this.best=data;this.progress=null;
    if(imported){this.best={...data,trained:false,training:null,validation:null};}else this.validation=data.validation||null;return true;
  }
  model(){return {version:1,kind:'bannieres-neuroevolution',scenario:'citadel-v1',trained:!!this.best?.trained,brain:this.brain.export(),training:this.best?.training||null,validation:this.validation};}
  save(){try{localStorage.setItem('bannieres-brain-v1',JSON.stringify(this.model()));}catch{this.feedback('Stockage indisponible : exportez le cerveau en JSON pour le garder.');}}
  ensureWorker(){
    if(this.worker)return true;try{const worker=new Worker('src/trainingWorker.js');this.worker=worker;worker.onmessage=e=>{if(this.worker===worker){this.lastWorkerMessage=e.data.type;this.receive(e.data);}};worker.onerror=e=>{if(this.worker!==worker)return;this.status='error';this.feedback('Simulation interrompue : '+e.message+'. Lancez le jeu avec le serveur local.');worker.terminate();this.worker=null;this.session=false;this.refresh();};return true;}catch(error){this.feedback('Worker indisponible : '+error.message);return false;}
  }
  options(){return {population:Number(document.getElementById('trainPopulation').value),seconds:Number(document.getElementById('trainDuration').value),trials:Number(document.getElementById('trainTrials').value),mutation:Number(document.getElementById('trainMutation').value),seed:71021};}
  refreshOptions(){for(const [id,suffix]of [['trainPopulation',' cerveaux'],['trainDuration',' s simulées'],['trainTrials',' graine(s) / cerveau'],['trainMutation','']])document.getElementById(id+'Value').textContent=id==='trainMutation'?Math.round(Number(document.getElementById(id).value)*100)+' %':document.getElementById(id).value+suffix;}
  train(){
    if(this.status==='running'){this.worker.postMessage({type:'pause'});this.status='paused';this.feedback('Entraînement en pause ; le meilleur cerveau reste conservé.');this.refresh();return;}
    if(this.status==='validating')return;if(!this.ensureWorker())return;
    if(this.status==='paused'&&this.session)this.worker.postMessage({type:'resume'});
    else {this.progress=null;this.session=true;this.worker.postMessage({type:'start',brain:this.brain.export(),options:this.options()});this.feedback('Nouvelle série : tous les candidats, dont le meilleur conservé, sont évalués dans les mêmes conditions.');}
    this.status='running';this.refresh();
  }
  validate(){if(this.status==='running'||this.status==='validating'||!this.ensureWorker())return;this.status='validating';this.feedback('Validation du même cerveau sur trois graines distinctes, sans mutation ni modificateur de développement.');this.worker.postMessage({type:'validate',brain:this.brain.export(),options:{...this.options(),seconds:180}});this.refresh();}
  stopTraining(){if(this.worker)this.worker.terminate();this.worker=null;this.session=false;this.status='idle';this.save();this.feedback('Série arrêtée. Le meilleur cerveau mesuré reste conservé ; vous pouvez régler et lancer une nouvelle série.');this.refresh();}
  receive(message){
    if(message.type==='error'){this.status='error';this.feedback('Simulation interrompue : '+message.message);this.refresh();return;}
    const data=message.data;if(!data)return;
    if(message.type==='validated'){this.validation={trials:data.best?.trials||[],wins:data.best?.wins||0,fitness:data.bestFitness};this.status=this.session?'paused':'idle';this.save();this.feedback('Validation terminée : '+this.validation.wins+' victoire(s) sur 3.');this.refresh();return;}
    if(!data.options.validation){this.progress=data;
      if(['best','generation','complete'].includes(message.type)){const brain=NeuralBrain.import(data.brain);if(brain){const changed=this.brain.weights.some((value,i)=>value!==brain.weights[i]);if(changed)this.validation=null;this.brain=brain;this.best={...this.model(),trained:true,training:{...data,brain:undefined}};this.source='Meilleur cerveau appris · simulation réelle';this.save();}}
      if(message.type==='complete'){this.status='idle';this.session=false;}else if(message.type==='paused')this.status='paused';
    }else this.progress=data;
    this.refresh();
  }
  toggleAuto(){
    const g=this.game;if(g.autoAI?.enabled){this.stopAuto();return;}if(!['deployment','battle','paused'].includes(g.phase))return;
    g.autoAI=new TacticalAI(this.brain.copy());if(g.phase==='deployment'&&!g.start()){g.autoAI=null;return;}
    g.message('Mode auto activé : le réseau choisit tactiques et formations. Un ordre manuel reprend la main.');this.refresh();this.ui.refresh();
  }
  stopAuto(){if(this.game.autoAI){this.game.autoAI.enabled=false;this.game.autoAI=null;}this.refresh();}
  replay(){
    const g=this.game;if(g.developer.enabled)g.developer.enable(g,false);for(const s of g.developer.specs)if(s.group==='global')g.settings[s.key.slice(7)]=s.value;
    g.roster={infantry:40,archer:30,mage:15,cavalry:15};g.seed=this.validation?.trials?.find(t=>t.won)?.seed??this.best?.training?.options?.seed??71021;g.loadLevel(4);g.autoAI=new TacticalAI(this.brain.copy());g.start();this.dialog.close();this.ui.refresh();
  }
  refresh(){
    const g=this.game,on=!!g.autoAI?.enabled,button=document.getElementById('autoToggle');button.textContent=on?'Arrêter le mode auto':'Activer le mode auto';button.setAttribute('aria-pressed',String(on));button.disabled=!['deployment','battle','paused'].includes(g.phase);
    const policy=on?TacticalAI.actions[Math.max(0,g.autoAI.action)]:'Commandement manuel';document.getElementById('autoPolicy').textContent=policy;
    document.getElementById('autoBrainSource').textContent=this.source;
    document.getElementById('autoTrain').textContent=this.status==='running'?'Mettre l’entraînement en pause':this.status==='paused'&&this.session?'Reprendre l’entraînement':'Entraîner une nouvelle série';
    document.getElementById('autoTrain').disabled=this.status==='validating';document.getElementById('autoValidate').disabled=['running','validating'].includes(this.status);
    document.getElementById('autoStop').disabled=!this.session&&this.status!=='validating';
    for(const id of ['trainPopulation','trainDuration','trainTrials','trainMutation'])document.getElementById(id).disabled=['running','validating'].includes(this.status);
    const d=this.progress||this.best?.training;document.getElementById('trainGeneration').textContent=d?.generation??'—';document.getElementById('trainBestScore').textContent=Number.isFinite(d?.bestFitness)?Math.round(d.bestFitness):'Non évalué';
    document.getElementById('trainState').textContent=({idle:'Prêt',running:'Simulations en cours',paused:'En pause',validating:'Validation sur 3 graines',error:'Interrompu'})[this.status]||this.status;
    document.getElementById('trainCandidate').textContent=d?'Cerveau '+Math.min(d.population,d.candidate+1)+' / '+d.population+' · '+Math.floor(d.time)+' s / '+d.seconds+' s':'Aucune simulation en cours';
    document.getElementById('trainProgress').value=d?(d.candidate+(d.trial+d.time/d.seconds)/Math.max(1,d.options?.trials||1))/Math.max(1,d.population):0;
    document.getElementById('autoLabButton').textContent=this.status==='running'?'Entraînement · génération '+(d?.generation||1):'IA et simulations';
    const record=d?.best,verifiedSeed=this.validation?.trials?.find(t=>t.won)?.seed;document.getElementById('trainResult').textContent=this.validation?'Validation : '+this.validation.wins+' / 3 victoires'+(verifiedSeed!==undefined?' · relecture sur la graine '+verifiedSeed:''):record?'Meilleur : '+record.wins+' victoire(s), château adverse entamé à '+Math.round(Math.max(...record.trials.map(r=>r.castleDamage))*100)+' %':'Lancer des simulations pour mesurer la progression.';
    if(this.dialog.open)this.drawChart(d?.history||[]);
  }
  drawChart(history){
    const canvas=document.getElementById('trainingChart'),c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);c.fillStyle='#10232e';c.fillRect(0,0,w,h);c.font='12px Segoe UI';c.fillStyle='#a8c5cb';
    if(!history.length){c.fillText('La courbe apparaîtra après la première génération complète.',22,h/2);return;}
    const max=Math.max(1,...history.map(r=>r.best)),min=Math.min(0,...history.map(r=>r.average));for(let i=0;i<4;i++){const y=20+i*(h-45)/3;c.strokeStyle='#8badb51c';c.beginPath();c.moveTo(12,y);c.lineTo(w-12,y);c.stroke();}
    for(const [key,color]of [['average','#6d9fae'],['best','#edc37d']]){c.strokeStyle=color;c.lineWidth=2;c.beginPath();history.forEach((r,i)=>{const x=18+i/Math.max(1,history.length-1)*(w-36),y=h-22-(r[key]-min)/(max-min)*(h-44);i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();}c.fillStyle='#edc37d';c.fillText('Meilleur conservé',20,16);c.fillStyle='#6d9fae';c.fillText('Moyenne de la population',160,16);
  }
}
