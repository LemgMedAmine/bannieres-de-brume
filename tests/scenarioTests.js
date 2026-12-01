"use strict";
function runScenarioTests(test,assert){
  const small=()=>{const s=ScenarioSettings.create(4,true);s.roster={infantry:3,archer:2,mage:1,cavalry:0};s.level.enemyRoster={infantry:2,archer:1,mage:1,cavalry:0};return ScenarioSettings.read(s);};
  test('Scenarios : modele versionne, 133 variables et round trip sans modifier Config ou Levels',()=>{
    const before=JSON.stringify([Config,Levels]),s=small(),copy=ScenarioSettings.read(JSON.parse(JSON.stringify(s)));assert(copy.parameters['steering.wanderRadius']===35&&Object.keys(copy.parameters).length===133);assert(JSON.stringify(copy)===JSON.stringify(s));assert(JSON.stringify([Config,Levels])===before);
  });
  test('Scenarios : rejet de geometrie invalide, NaN, effectifs et parametres hors limites',()=>{
    for(const edit of [s=>s.level.walls.push([4500,100,800,100]),s=>s.parameters['steering.wanderWeight']=NaN,s=>s.roster.infantry=101,s=>s.level.spawn.x=-5,s=>s.id='__proto__']){const s=small();edit(s);let rejected=false;try{ScenarioSettings.read(s);}catch{rejected=true;}assert(rejected);}
  });
  test('Scenario applique : effectifs exacts, positions, PV et steering dans les vraies entites',()=>{
    const s=small();s.parameters['unit.infantry.hp']=420;s.parameters['steering.wanderRadius']=91;s.parameters['steering.mass']=2;s.parameters['castle1.hp']=7300;const g=new Game({training:true,scenario:s});assert(g.units.filter(u=>!u.team).length===7&&g.units.filter(u=>u.team===1).length===5);assert(g.units.find(u=>!u.team&&u.type==='infantry').maxHp===420);assert(g.castles[1].maxHp===7300&&g.dragon.steering.wanderRadius===91&&g.commander.mass===2);assert(g.dragonHeart.pos.x===s.level.heart.x&&g.dragon.pos.x===s.level.dragonSpawn.x);
  });
  test('Wander : coefficient nul, rayon distance et variation changent effectivement la force',()=>{
    const v=new Vehicle(100,100);v.maxForce=1000;v.steering={wanderWeight:0};assert(v.wander(Config.step).magSq()===0);v.steering={wanderWeight:2,wanderDistance:80,wanderRadius:20,wanderJitter:0};v.wanderAngle=0;v.heading=0;const f=v.wander(Config.step);assert(Math.abs(f.x-200)<1e-9&&f.y===0);
  });
  test('Eau et pont : navigation praticable sur le pont mais bloquee dans la riviere',()=>{
    const s=small();s.level.water=[[2200,0,300,3300]];s.level.bridges=[[2150,1400,400,400]];const g=new Game({training:true,scenario:s});assert(!g.map.isBlocked(2350,1550,16));assert(g.map.isBlocked(2350,900,16));assert(g.navigation.findPath(g.commander.pos,g.enemyCommander.pos).length>0);
  });
  test('Steering force par camp : Wander utilise ses coefficients meme apres les ordres IA',()=>{
    const s=small();s.behaviors[0]='wander';s.parameters['global.separation']=0;s.parameters['steering.collisionWeight']=0;s.parameters['steering.wanderWeight']=0;const g=new Game({training:true,scenario:s}),u=g.commander;u.pos.set(3100,2500);u.vel.set(0,0);g.grid.rebuild(g.units);u.applyBehaviors(g,Config.step);u.update(Config.step,g);assert(u.lastForce.magSq()===0);u.acc.set(0,0);u.steering.wanderWeight=2;u.applyBehaviors(g,Config.step);u.update(Config.step,g);assert(u.lastForce.magSq()>0);
  });
  test('Score personnalise et normalisation des pertes avec de petites armees',()=>{
    const s=small();for(const key of Object.keys(s.parameters))if(key.startsWith('fitness.'))s.parameters[key]=0;s.parameters['fitness.castleDamage']=4000;const g=new Game({training:true,scenario:s});g.autoAI=new TacticalAI(NeuralBrain.charge());const trainer=new EvolutionTrainer({scenario:s,population:1,seconds:5,generations:1});assert(trainer.score(g).fitness===0);g.castles[1].hp=g.castles[1].maxHp*.5;assert(trainer.score(g).fitness===2000);
  });
  test('Evolution personnalisee : memes regles sur deux generations, elite et isolation',()=>{
    const s=small(),before=JSON.stringify([Config,Levels]),dev=localStorage.getItem('bannieres-dev-v1'),trainer=new EvolutionTrainer({scenario:s,population:2,seconds:5,generations:2},NeuralBrain.starter());s.parameters['steering.wanderRadius']=200;let count=0;while(!trainer.completed&&count++<3000)trainer.step();assert(trainer.completed&&trainer.history.length===2);assert(trainer.options.scenario.parameters['steering.wanderRadius']===35&&trainer.history[1].best>=trainer.history[0].best);assert(JSON.stringify([Config,Levels])===before&&localStorage.getItem('bannieres-dev-v1')===dev);
  });
  test('Taux et amplitude de mutation s appliquent des la premiere generation',()=>{
    const brain=NeuralBrain.starter(),zero=new EvolutionTrainer({population:4,mutation:0,amplitude:.01},brain),mutated=new EvolutionTrainer({population:4,mutation:1,amplitude:1},brain);assert(zero.population[2].weights.every((v,i)=>v===brain.weights[i]));assert(mutated.population[2].weights.some((v,i)=>v!==brain.weights[i]));assert(mutated.population[2].weights.every(v=>Number.isFinite(v)&&Math.abs(v)<=8));
  });
}
