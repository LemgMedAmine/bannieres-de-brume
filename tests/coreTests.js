"use strict";
function setup() {
  noCanvas(); noLoop();
  const developerSave=localStorage.getItem('bannieres-dev-v1');localStorage.removeItem('bannieres-dev-v1');
  const results = [];
  function check(name, test) { try { test(); results.push({ name, pass: true }); } catch (e) { results.push({ name, pass: false, error: e.message }); } }
  function assert(value, message = 'Assertion échouée') { if (!value) throw new Error(message); }
  check('Forces bornées, pures et vecteurs nuls', () => {
    const v = new Vehicle(20, 20), target = new Vehicle(20, 20);
    for (const behavior of [()=>v.seek(target.pos),()=>v.arrival(target.pos),()=>v.flee(target.pos),()=>v.pursuit(target),()=>v.pursuit(target,true),()=>v.wander(1/60),()=>v.boundaries(100,100),()=>v.separation([v,target]),()=>v.flock([v]),()=>v.collisionAvoidance([v,target])]) {
      const f=behavior();
      assert(f instanceof p5.Vector); assert(Number.isFinite(f.x + f.y)); assert(f.mag() <= v.maxForce + 0.001);
    }
    assert(v.acc.magSq() === 0); assert(v.integrations === 0);
  });
  check('Intégration unique, vitesse bornée, accélération remise à zéro', () => {
    const v = new Vehicle(20, 20); v.applyForce(createVector(500, 0)); v.update(1);
    assert(v.integrations === 1); assert(v.vel.mag() <= v.maxSpeed); assert(v.acc.magSq() === 0); assert(v.pos.x === 120);
  });
  check('Masse, cap stable et prédiction à vitesse nulle', () => {
    const v = new Vehicle(20, 20); v.mass = 2; v.applyForce(createVector(10, 0)); assert(v.acc.x === 5);
    v.acc.set(0, 0); v.heading = 0.7; v.update(1/60); assert(v.heading === 0.7);
    assert(Number.isFinite(v.pursuit(new Vehicle(20,20)).x));
  });
  check('Grille spatiale : frontière et recyclage des cellules', () => {
    const grid = new SpatialGrid(100), a = new Vehicle(99, 100), b = new Vehicle(101, 100);
    grid.rebuild([a, b]); assert(grid.query(100,100,3).length === 2);
    b.alive = false; grid.rebuild([a,b]); assert(grid.query(100,100,3).length === 1);
  });
  check('Six effets météo distincts et restauration des paramètres', () => {
    const w = new Weather('rain'); assert(w.speed < 1); w.set('fog'); assert(w.sight < 0.5);
    w.set('wind'); assert(w.accuracy === 0.55); w.set('snow'); assert(w.grip < 0.3);
    w.set('sun'); assert(w.fatigue > 2); w.set('cloudy'); assert(w.speed === 1 && w.grip === 1 && w.fatigue === 1);
  });
  check('Obstacles héritant de Vehicle et debug désactivé', () => { assert(new Obstacle(0,0,20) instanceof Vehicle); assert(Vehicle.debug === false); });
  check('Interpolation : état physique précédent conservé sans double intégration',()=>{const v=new Vehicle(20,30);v.applyForce(createVector(60,0));v.update(1/60);assert(v.previousPos.x===20&&v.previousPos.y===30);assert(v.pos.x>v.previousPos.x);assert(v.integrations===1);});
  if(typeof runSimulationTests==='function')runSimulationTests(check,assert);
  if(typeof runMovementTests==='function')runMovementTests(check,assert);
  if(typeof runCombatCameraTests==='function')runCombatCameraTests(check,assert);
  if(typeof runPassageTests==='function')runPassageTests(check,assert);
  if(typeof runCombatEffectsTests==='function')runCombatEffectsTests(check,assert);
  if(typeof runDragonTests==='function')runDragonTests(check,assert);
  if(typeof runSiegeDeveloperTests==='function')runSiegeDeveloperTests(check,assert);
  if(typeof runEvolutionTests==='function')runEvolutionTests(check,assert);
  if(typeof runScenarioTests==='function')runScenarioTests(check,assert);
  if(developerSave!==null)localStorage.setItem('bannieres-dev-v1',developerSave);else localStorage.removeItem('bannieres-dev-v1');
  window.testResults = results;
  document.getElementById('results').textContent = JSON.stringify(results, null, 2);
  document.title = results.every(r => r.pass) ? 'PASS' : 'FAIL';
}
