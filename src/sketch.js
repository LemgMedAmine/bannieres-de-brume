"use strict";
let game,camera,renderer,userInterface,input,simulation,mainMenu,duel,audio,modeHelp,accumulator=0,lastUiTime=0;
const spriteSheets={},spriteLoadErrors=[],environmentImages={},dragonSheets={};
let castleSheet;
let idleSpriteSheet;
function preload(){
  for(const element of Object.keys(Config.drakes))dragonSheets[element]=loadImage('assets/dragons/'+element+'.png',image=>dragonSheets[element]=image,()=>spriteLoadErrors.push('drake '+element));
  castleSheet=loadImage('assets/buildings/castles.png',image=>castleSheet=image,()=>spriteLoadErrors.push('châteaux'));
  for(const type of Object.keys(Config.units)){
    spriteSheets[type]=loadImage('assets/sprites/'+type+'.png',image=>{spriteSheets[type]=image;},()=>{spriteLoadErrors.push(type);});
  }
  idleSpriteSheet=loadImage('assets/sprites/idle.png',image=>{idleSpriteSheet=image;},()=>spriteLoadErrors.push('poses immobiles'));
  for(const type of ['materials','props'])environmentImages[type]=loadImage('assets/environment/'+type+'.png',image=>{environmentImages[type]=image;},()=>spriteLoadErrors.push('décor '+type));
}
function setup(){
  const host=document.getElementById('canvasHost');
  if(spriteLoadErrors.length){document.body.classList.remove('booting');document.getElementById('startScreen').hidden=true;host.innerHTML='<div class="asset-error" role="alert"><h2>Des images du jeu ne sont pas accessibles.</h2><p>Lancez le jeu avec LANCER_JEU.bat et conservez le dossier assets avec les fichiers du jeu.</p><p>Images manquantes : '+spriteLoadErrors.join(', ')+'</p></div>';noLoop();return;}
  const canvas=createCanvas(host.clientWidth,host.clientHeight);canvas.parent(host);pixelDensity(Math.min(window.devicePixelRatio||1,1.5));smooth();frameRate(60);
  game=new Game();camera=new Camera();camera.viewport={w:width,h:height};camera.deploymentView(game.commander.pos,game.units);
  renderer=new Renderer(game,camera);userInterface=new UserInterface(game,camera,renderer);input=new Input(game,camera,canvas.elt,userInterface);userInterface.input=input;
  const dismiss=document.getElementById('dismissTip');dismiss.addEventListener('click',()=>{userInterface.nodes.deploymentTip.dataset.dismissed='true';});
  simulation=new SimulationMode(game,camera,renderer,userInterface,input);userInterface.simulation=simulation;
  mainMenu=new MainMenu(game,userInterface,simulation,input,renderer.atlas);userInterface.menu=mainMenu;
  duel=new DuelMode(mainMenu);userInterface.duel=duel;
  audio=new GameAudio(mainMenu,duel);modeHelp=new ModeHelp(mainMenu,duel);
  window.battle={game,camera,renderer,ui:userInterface,input,simulation,menu:mainMenu,duel,audio,modeHelp};
  if(new URL(location.href).searchParams.get('view')==='duel')duel.enter();
  new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(w!==width||h!==height){resizeCanvas(w,h);camera.viewport={w,h};camera.constrain();if(simulation.active&&simulation.overview)simulation.fit();}}).observe(host);
}
function draw(){
  if(!game||!renderer||!input)return;
  audio.update();
  if(modeHelp.dialog.open||audio.dialog.open)return;
  if(duel?.active){duel.draw(Math.max(0,deltaTime/1000));return;}
  if(mainMenu.home){mainMenu.draw(Math.max(0,deltaTime/1000));return;}
  if(simulation.active){simulation.draw(Math.max(0,deltaTime/1000),deltaTime);return;}
  const rawDt=Math.max(0,deltaTime/1000),dt=Math.min(.1,rawDt);input.tick();
  accumulator+=dt*game.settings.timeScale;let steps=0;
  while(accumulator>=Config.step&&steps<9){game.tick(Config.step);accumulator-=Config.step;steps++;}
  if(steps===9)accumulator=0;
  camera.applyBehaviors(game);camera.update(dt);renderer.draw(dt,accumulator/Config.step,rawDt*1000);input.show();
  if(millis()-lastUiTime>160){userInterface.refresh();lastUiTime=millis();}
}
