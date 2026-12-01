"use strict";
class EvolutionTrainer {
  constructor(options={},brain=null){
    this.options={population:8,trials:1,seconds:120,generations:0,mutation:.18,amplitude:.24,seed:71021,...options};
    if(this.options.scenario)this.options.scenario=ScenarioSettings.read(this.options.scenario);
    for(const [key,value]of Object.entries({population:8,trials:1,seconds:120,generations:0,mutation:.18,amplitude:.24,seed:71021}))if(!Number.isFinite(this.options[key]))this.options[key]=value;
    this.options.seed>>>=0;this.options.mutation=Math.max(0,Math.min(1,this.options.mutation));this.options.amplitude=Math.max(.01,Math.min(2,this.options.amplitude));this.options.generations=Math.max(0,Math.floor(this.options.generations));
    this.options.population=Math.max(1,Math.min(24,Math.floor(this.options.population)));this.options.seconds=Math.max(5,Math.min(240,this.options.seconds));this.options.trials=Math.max(1,Math.min(3,Math.floor(this.options.trials)));
    this.randomSeed=(this.options.seed^0x9e3779b9)>>>0;this.generation=1;this.candidate=0;this.trial=0;this.steps=0;this.completed=false;this.current=null;this.records=[];this.trialRecords=[];this.history=[];
    this.champion=brain?.copy()||NeuralBrain.starter();this.bestFitness=-Infinity;this.bestRecord=null;this.population=[this.champion.copy()];
    if(!options.validation&&this.options.population>1)this.population.push(NeuralBrain.charge());
    while(this.population.length<this.options.population){const i=this.population.length;this.population.push(i===this.options.population-1?NeuralBrain.random(()=>this.random()):this.champion.mutate(()=>this.random(),this.options.mutation,this.options.amplitude*(i%2?2.5:.9)));}
    this.onBest=null;this.onGeneration=null;this.latest=null;
  }
  random(){this.randomSeed=(Math.imul(1664525,this.randomSeed)+1013904223)>>>0;return this.randomSeed/4294967296;}
  beginEpisode(){
    const seeds=this.options.validation?[1103,9137,47123]:[this.options.seed,this.options.seed+7919,this.options.seed+23131],seed=seeds[this.trial];
    this.current=new Game({training:true,levelIndex:4,seed,scenario:this.options.scenario});this.current.autoAI=new TacticalAI(this.population[this.candidate]);this.current.start();this.steps=0;
  }
  score(game){
    const own=game.castles[0],foe=game.castles[1],allies=game.units.filter(u=>u.alive&&!u.team),enemies=game.units.filter(u=>u.alive&&u.team===1),destroyed=1-foe.hp/foe.maxHp,kills=1-enemies.length/(game.initialEnemies||101),survivors=allies.length/(game.initialAllies||101),progress=game.autoAI.maxProgress,f=(key,value)=>game.param('fitness.'+key,value);
    const fitness=(game.phase==='victory'?f('victory',12000)-game.time*f('timePenalty',12):0)+destroyed*f('castleDamage',6000)+kills*f('kills',2200)+own.hp/own.maxHp*f('ownCastle',600)+survivors*f('survivors',300)+progress*f('progress',600)-(1-own.hp/own.maxHp)*f('castleLoss',3000)+(game.dragonBond!=='wild'?f('heart',180):0);
    return {fitness,won:game.phase==='victory',phase:game.phase,time:game.time,seed:game.scenarioSeed,castleDamage:destroyed,ownCastle:own.hp/own.maxHp,survivors:allies.length,enemies:enemies.length,progress,heart:game.dragonBond,decisions:game.autoAI.decisions,actions:Array.from(game.autoAI.actionCounts)};
  }
  step(){
    if(this.completed)return false;if(!this.current)this.beginEpisode();this.current.tick(Config.step);this.steps++;
    if(this.current.phase==='battle'&&this.steps<Math.ceil(this.options.seconds/Config.step))return true;
    this.latest=this.score(this.current);this.trialRecords.push(this.latest);this.current=null;this.trial++;
    if(this.trial<this.options.trials)return true;
    const record={candidate:this.candidate,fitness:this.trialRecords.reduce((n,r)=>n+r.fitness,0)/this.trialRecords.length,wins:this.trialRecords.filter(r=>r.won).length,trials:this.trialRecords.slice()};this.records.push(record);this.trialRecords=[];this.trial=0;
    if(record.fitness>this.bestFitness){this.bestFitness=record.fitness;this.champion=this.population[this.candidate].copy();this.bestRecord=record;if(this.onBest)this.onBest(this.snapshot());}
    this.candidate++;
    if(this.candidate<this.population.length)return true;
    const average=this.records.reduce((n,r)=>n+r.fitness,0)/this.records.length,entry={generation:this.generation,best:this.bestFitness,average,wins:this.records.reduce((n,r)=>n+r.wins,0),episodes:this.records.length*this.options.trials};this.history.push(entry);if(this.history.length>100)this.history.shift();if(this.onGeneration)this.onGeneration(this.snapshot());
    if(this.options.generations>0&&this.generation>=this.options.generations){this.completed=true;return false;}
    this.population=[this.champion.copy()];while(this.population.length<this.options.population){const i=this.population.length;this.population.push(i===this.options.population-1&&this.generation%3===0?NeuralBrain.random(()=>this.random()):this.champion.mutate(()=>this.random(),this.options.mutation,this.options.amplitude*(i%3===0?2.5:i%3===1?.5:1)));}
    this.generation++;this.candidate=0;this.records=[];return true;
  }
  snapshot(){return {generation:this.generation,candidate:this.candidate,trial:this.trial,time:this.current?.time||0,population:this.population.length,seconds:this.options.seconds,bestFitness:Number.isFinite(this.bestFitness)?this.bestFitness:null,brain:this.champion.export(),best:this.bestRecord,history:this.history.slice(),latest:this.latest,completed:this.completed,options:{...this.options}};}
}
