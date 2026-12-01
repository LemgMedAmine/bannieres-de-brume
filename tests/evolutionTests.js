"use strict";
function runEvolutionTests(check,assert){
  check('Reseau 20-16-12 : 540 poids, inference finie, reponse aux observations et import valide',()=>{
    const brain=NeuralBrain.starter(),before=Array.from(brain.weights),zero=Array.from(brain.predict(new Float64Array(20))),inputs=new Float64Array(20);inputs[12]=1;const heart=Array.from(brain.predict(inputs));
    assert(brain.weights.length===540&&heart.length===12&&heart.every(n=>Number.isFinite(n)&&Math.abs(n)<=1));assert(zero.some((v,i)=>v!==heart[i]));assert(before.every((v,i)=>v===brain.weights[i]));assert(NeuralBrain.import(brain.export()) instanceof NeuralBrain);
    const invalid=brain.export();invalid.weights[0]=Infinity;assert(NeuralBrain.import(invalid)===null);assert(NeuralBrain.import({version:1,architecture:[1,2,3],weights:[]})===null);
  });
  check('Mutations : parent intact, elite copiable et variation des poids bornee',()=>{
    const brain=NeuralBrain.starter(),values=Array.from(brain.weights),same=brain.mutate(()=>.5,0),child=brain.mutate(()=>.4,1,.25);assert(values.every((v,i)=>v===brain.weights[i]&&v===same.weights[i]));assert(values.some((v,i)=>v!==child.weights[i]));assert(child.weights.every(w=>Number.isFinite(w)&&Math.abs(w)<=8));child.weights[0]=7;assert(brain.weights[0]!==7);
  });
  check('Vecteurs Worker : memes operations que p5 pour les forces et integrations',()=>{
    for(let i=1;i<=40;i++){
      const a=createVector(i*3.13,-i*1.71,i*.07),b=new SimulationVector(a.x,a.y,a.z);
      a.add(7,-3).mult(.37).div(1.7).limit(12).normalize().setMag(5);b.add(7,-3).mult(.37).div(1.7).limit(12).normalize().setMag(5);
      assert(a.x===b.x&&a.y===b.y&&a.z===b.z,'calculs scalaires divergents');assert(a.magSq()===b.magSq());
    }
  });
  check('Moteur Worker et p5 : memes trajectoires et degats sur 40 secondes du defi',()=>{
    const original=window.createVector,options={training:true,levelIndex:4,seed:71021},main=new Game(options);let worker;
    try{window.createVector=(x=0,y=0,z=0)=>new SimulationVector(x,y,z);worker=new Game(options);}finally{window.createVector=original;}
    main.autoAI=new TacticalAI(NeuralBrain.starter());worker.autoAI=new TacticalAI(NeuralBrain.starter());main.start();worker.start();
    for(let i=0;i<2400;i++){main.tick(Config.step);try{window.createVector=(x=0,y=0,z=0)=>new SimulationVector(x,y,z);worker.tick(Config.step);}finally{window.createVector=original;}}
    assert(main.units.length===worker.units.length);for(let i=0;i<main.units.length;i++){const a=main.units[i],b=worker.units[i];assert(Math.abs(a.pos.x-b.pos.x)<1e-8&&Math.abs(a.pos.y-b.pos.y)<1e-8&&a.hp===b.hp,'divergence acteur '+i);}
    assert(main.castles.every((c,i)=>c.hp===worker.castles[i].hp)&&main.dragonBond===worker.dragonBond);
  });
  check('Selection evolutive : graines communes, deux generations et meilleur jamais perdu',()=>{
    const trainer=new EvolutionTrainer({population:3,seconds:5,generations:2}),records=[];trainer.onGeneration=()=>records.push(trainer.records.map(r=>({score:r.fitness,seed:r.trials[0].seed})));
    for(let i=0;i<10000&&!trainer.completed;i++)trainer.step();assert(trainer.completed&&trainer.history.length===2);assert(trainer.history[1].best>=trainer.history[0].best);assert(records.every(g=>g.length===3&&g.every(r=>r.seed===71021)));assert(NeuralBrain.import(trainer.snapshot().brain)!==null);
  });
  check('Simulation isolee : 100 contre 100, modificateurs et sauvegarde exclus',()=>{
    const saved=localStorage.getItem('bannieres-save-v1'),g=new Game({training:true,levelIndex:4,seed:123});assert(!g.developer.enabled&&g.units.filter(u=>!u.team).length===101&&g.units.filter(u=>u.team===1).length===101);g.start();g.finish(true);assert(localStorage.getItem('bannieres-save-v1')===saved);g.effect(100,100,'hit');assert(g.effects.length===0);
  });
  check('Defi adaptatif : la defense reagit aux rangs serres puis aux tireurs disperses',()=>{
    const g=new Game({levelIndex:4}),c=g.castles[1],foes=[];for(let i=0;i<20;i++){const u=new Unit(c.pos.x-240+(i%5)*15,c.pos.y+(Math.floor(i/5)-2)*15,'archer',0);foes.push(u);}const guards=[new Unit(c.pos.x-100,c.pos.y,'mage',1),new Unit(c.pos.x-180,c.pos.y+70,'cavalry',1)];g.units=foes.concat(guards);g.grid.rebuild(g.units);g.adaptiveEnemy.update(g,2);const first=g.adaptiveEnemy.tactic;assert(first.includes('serrés'));
    for(const [i,u]of foes.entries())u.pos.y=c.pos.y+(i-10)*95;g.adaptiveEnemy.update(g,2);assert(g.adaptiveEnemy.tactic!==first&&g.adaptiveEnemy.observed.length<20);
  });
  check('Dragon visible avant le coeur : errance au deploiement, pas de degats, pause respectee',()=>{
    const g=new Game(),d=g.dragon,from=d.pos.copy();g.weather.set('fog');assert(g.isVisible(d)&&g.dragonBond==='wild');for(let i=0;i<300;i++)g.tick(Config.step);assert(d.pos.dist(from)>100&&d.integrations===300&&g.time===0&&g.projectiles.length===0&&g.units.every(u=>u.hp===u.maxHp));g.start();g.pause();const state=JSON.stringify([d.pos.x,d.pos.y,d.flightPhase,d.roamTimer]);g.tick(2);assert(state===JSON.stringify([d.pos.x,d.pos.y,d.flightPhase,d.roamTimer]));
  });
}
