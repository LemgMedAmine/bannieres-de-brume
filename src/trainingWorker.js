"use strict";
importScripts('simulationVector.js');
self.createVector=(x=0,y=0,z=0)=>new SimulationVector(x,y,z);
self.p5={Vector:SimulationVector};
self.localStorage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
importScripts('config.js','vehicle.js','spatialGrid.js','obstacle.js','weather.js','levels.js','battleMap.js','navigation.js','unit.js','projectile.js','particle.js','commandMarker.js','formation.js','dragon.js','dragonHeart.js','dragonFireball.js','castle.js','developerSettings.js','scenarioSettings.js','neuralBrain.js','tacticalAI.js','adaptiveEnemy.js','game.js','evolutionTrainer.js');
let job=null,running=false,timer=null,lastMessage=0,pausedJob=null;
function emit(type){if(job)self.postMessage({type,data:job.snapshot()});}
function pump(){
  if(!running||!job)return;const end=performance.now()+12;
  try{
    while(performance.now()<end&&!job.completed)job.step();
    if(job.completed){running=false;emit(job.options.validation?'validated':'complete');if(pausedJob){job=pausedJob;pausedJob=null;}return;}
    if(performance.now()-lastMessage>300){emit('progress');lastMessage=performance.now();}
    timer=setTimeout(pump,2);
  }catch(error){running=false;self.postMessage({type:'error',message:error.message,stack:error.stack});}
}
self.onmessage=event=>{
  const message=event.data;
  if(message.type==='pause'){running=false;clearTimeout(timer);emit('paused');return;}
  if(message.type==='resume'){if(!running&&job&&!job.completed){running=true;pump();}return;}
  if(message.type==='start'||message.type==='validate'){
    running=false;clearTimeout(timer);if(message.type==='validate'&&job&&!job.completed)pausedJob=job;
    const brain=NeuralBrain.import(message.brain);job=new EvolutionTrainer({...message.options,...(message.type==='validate'?{validation:true,population:1,trials:3,generations:1}:{})},brain);
    job.onBest=()=>emit('best');job.onGeneration=()=>emit('generation');running=true;emit('started');pump();
  }
};
