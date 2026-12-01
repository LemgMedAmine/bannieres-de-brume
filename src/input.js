"use strict";
class Input {
  constructor(game,camera,canvas,ui){
    this.game=game;this.camera=camera;this.canvas=canvas;this.ui=ui;this.keys=new Set();this.pointers=new Map();this.drag=null;this.pointer={x:0,y:0};this.orderMode=false;this.mouseInside=false;this.dragonAimMode=false;
    canvas.addEventListener('pointerenter',e=>{this.mouseInside=e.pointerType==='mouse';});canvas.addEventListener('pointerleave',()=>{this.mouseInside=false;});
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('pointerdown',e=>this.down(e));canvas.addEventListener('pointermove',e=>this.move(e));canvas.addEventListener('pointerup',e=>this.up(e));
    canvas.addEventListener('pointercancel',()=>{this.drag=null;this.pointers.clear();});
    canvas.addEventListener('wheel',e=>{e.preventDefault();if(this.ui.simulation?.active)this.ui.simulation.overview=false;camera.zoomBy(e.deltaY<0?1.1:1/1.1);},{passive:false});
    window.addEventListener('keydown',e=>this.key(e,true));window.addEventListener('keyup',e=>this.key(e,false));
    window.addEventListener('blur',()=>{this.keys.clear();this.drag=null;this.pointers.clear();});
  }
  coords(e){const r=this.canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
  hitUnit(p,team=0){
    let chosen=null,best=Infinity;
    for(const u of this.game.units){
      if(u.team!==team||!u.alive||team===1&&!this.game.isVisible(u))continue;
      const s=this.camera.project(u.pos),scale=(u.type==='commander'?1.22:u.type==='cavalry'?1.4:1.08)*this.camera.zoom;
      if(p.x<s.x-25*scale||p.x>s.x+25*scale||p.y<s.y-65*scale||p.y>s.y+7*scale)continue;
      const score=(p.x-s.x)**2+(p.y-(s.y-30*scale))**2;
      if(score<best){chosen=u;best=score;}
    }
    if(team===1&&!chosen)for(const castle of this.game.castles)if(castle.team===team&&castle.alive){const s=this.camera.project(castle.pos),z=this.camera.zoom;if(p.x>=s.x-155*z&&p.x<=s.x+155*z&&p.y>=s.y-290*z&&p.y<=s.y+20*z)return castle;}
    return chosen;
  }
  issue(world,enemy=null){if(this.game.autoAI)this.ui.autoLab.stopAuto();const ok=enemy?this.game.attackCommand(enemy):this.game.command(world.x,world.y);this.ui.setOrderMode(false);this.ui.refresh();return ok;}
  down(e){
    if(this.ui.menu?.home)return;
    this.ui.menu?.closePanel();
    if(this.ui.simulation?.active){this.ui.simulation.pointerDown(e);return;}
    if(this.ui.dialogs.some(d=>d.open))return;
    e.preventDefault();this.canvas.setPointerCapture(e.pointerId);const p=this.coords(e);this.pointer=p;
    if(e.pointerType==='touch'){
      this.pointers.set(e.pointerId,p);
      if(this.pointers.size===2){const a=[...this.pointers.values()];this.drag={mode:'pinch',distance:Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y),zoom:this.camera.zoom};this.camera.locked=false;return;}
    }
    if(e.button===1){this.camera.locked=false;this.drag={mode:'pan',start:p,last:p};return;}
    const world=this.camera.unproject(p.x,p.y);
    if(this.dragonAimMode){this.game.dragonFire(world.x,world.y);this.dragonAimMode=false;this.drag=null;this.ui.refresh();return;}
    const enemy=this.hitUnit(p,1);
    if(e.button===2||this.orderMode){this.drag=null;this.issue(world,enemy);return;}
    const hit=enemy?null:this.hitUnit(p),touch=e.pointerType==='touch';
    if(hit&&!e.shiftKey&&!this.game.selected.has(hit.id)){this.game.selected.clear();this.game.selected.add(hit.id);this.ui.refresh();}
    const members=hit?[...this.game.units.filter(u=>u.team===0&&u.alive&&this.game.selected.has(u.id)).map(u=>({u,x:u.pos.x,y:u.pos.y}))]:[];
    this.drag={mode:hit&&this.game.phase==='deployment'&&!e.shiftKey?'placement':'select',start:p,last:p,world,hit,enemy,shift:e.shiftKey,touch,members};
  }
  move(e){
    if(this.ui.simulation?.active){this.ui.simulation.pointerMove(e);return;}
    const p=this.coords(e);this.pointer=p;if(e.pointerType==='mouse')this.mouseInside=true;if(e.pointerType==='touch'&&this.pointers.has(e.pointerId))this.pointers.set(e.pointerId,p);
    if(!this.drag){this.canvas.style.cursor=this.dragonAimMode||this.hitUnit(p,1)?'crosshair':this.orderMode?'crosshair':this.hitUnit(p)?'pointer':'';}
    if(!this.drag)return;const d=this.drag;
    if(d.mode==='pinch'){
      const a=[...this.pointers.values()];if(a.length===2){const distance=Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y);this.camera.setZoom(d.zoom*distance/Math.max(1,d.distance));}return;
    }
    const moved=Math.hypot(p.x-d.start.x,p.y-d.start.y)>8;
    if(d.touch&&d.mode==='select'&&moved){d.mode='pan';this.camera.locked=false;}
    if(d.mode==='pan'){
      // Geste utilisateur explicite, sans modifier les positions des troupes.
      this.camera.pos.x-=(p.x-d.last.x)/this.camera.zoom;this.camera.pos.y-=(p.y-d.last.y)/this.camera.zoom;this.camera.vel.set(0,0);this.camera.constrain();
    }
    d.last=p;
  }
  up(e){
    if(this.ui.simulation?.active){this.ui.simulation.drag=null;return;}
    if(e.pointerType==='touch')this.pointers.delete(e.pointerId);
    if(!this.drag)return;const d=this.drag;this.drag=null;
    if(d.mode==='pan'||d.mode==='pinch')return;
    const p=this.coords(e),g=this.game,dx=p.x-d.start.x,dy=p.y-d.start.y,moved=dx*dx+dy*dy>36;
    if(d.mode==='placement'&&moved){
      const end=this.camera.unproject(p.x,p.y),cx=d.members.reduce((n,m)=>n+m.x,0)/d.members.length,cy=d.members.reduce((n,m)=>n+m.y,0)/d.members.length;
      this.issue({x:cx+end.x-d.world.x,y:cy+end.y-d.world.y});return;
    }
    if(!moved){
      if(d.enemy&&!d.shift)this.issue(this.camera.unproject(p.x,p.y),d.enemy);
      else if(d.hit){if(!d.shift)g.selected.clear();if(d.shift&&g.selected.has(d.hit.id))g.selected.delete(d.hit.id);else g.selected.add(d.hit.id);this.ui.refresh();}
      else if(!d.shift)this.issue(this.camera.unproject(p.x,p.y));
      return;
    }
    if(!d.shift)g.selected.clear();
    const minx=Math.min(p.x,d.start.x),maxx=Math.max(p.x,d.start.x),miny=Math.min(p.y,d.start.y),maxy=Math.max(p.y,d.start.y);
    for(const u of g.units)if(!u.team&&u.alive){const s=this.camera.project(u.pos);if(s.x>=minx&&s.x<=maxx&&s.y>=miny&&s.y<=maxy)g.selected.add(u.id);}
    this.ui.refresh();
  }
  key(e,down){
    if(this.ui.nodes.modeHelpDialog.open||this.ui.nodes.audioDialog.open){if(!down)this.keys.delete(e.code);return;}
    if(this.ui.duel?.active)return;
    if(this.ui.menu?.home)return;
    if(this.ui.simulation?.active){this.ui.simulation.key(e,down);return;}
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='F2'&&down&&!e.repeat){e.preventDefault();this.ui.developerPanel.toggle();return;}
    const focused=document.activeElement;
    if(focused&&/INPUT|SELECT|TEXTAREA/.test(focused.tagName)||this.ui.dialogs.some(d=>d.open)){if(!down)this.keys.delete(e.code);return;}
    if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home'].includes(e.code))e.preventDefault();
    if(down)this.keys.add(e.code);else{this.keys.delete(e.code);if(e.code==='KeyD'&&this.dPressed&&performance.now()-this.dPressed<180)this.ui.toggleDebug();return;}
    if(e.repeat)return;
    const g=this.game;
    if(e.code==='Escape'){this.ui.setOrderMode(false);this.dragonAimMode=false;this.drag=null;g.selected.clear();this.ui.refresh();return;}
    if(e.code==='KeyD'){this.dPressed=performance.now();return;}
    if(e.code==='KeyC'&&g.commander.alive){this.camera.locked=!this.camera.locked;this.ui.refresh();}
    if(e.code==='Home')this.camera.center(g.commander.pos);
    if(e.code==='Space'){if(g.phase==='deployment')g.start();else g.pause();this.ui.refresh();}
    if(e.code==='KeyH')this.ui.hold();
    if(e.code==='KeyR'){
      if(e.shiftKey){if(g.autoAI)this.ui.autoLab.stopAuto();g.rally();}
      else if(g.phase!=='battle')g.message('Lancez ou reprenez la bataille pour utiliser le feu du dragon.');
      else if(g.dragonBond!=='ready')g.message(g.dragonBond==='spent'?'Le feu du dragon a déjà été utilisé dans cette bataille.':'Récupérez le cœur rouge de la carte pour lier le dragon.');
      else if(this.mouseInside){const aim=this.camera.unproject(this.pointer.x,this.pointer.y);if(g.dragonFire(aim.x,aim.y))this.dragonAimMode=false;}
      else g.message('Placez la souris sur le terrain puis appuyez sur R.');
      this.ui.refresh();
    }
    if(e.code==='KeyE'||e.code==='KeyF'){if(g.autoAI)this.ui.autoLab.stopAuto();g.toggleCharge();this.ui.refresh();}
    const selections={Digit0:'commander',Digit1:'all',Digit2:'infantry',Digit3:'archer',Digit4:'mage',Digit5:'cavalry'};
    if(selections[e.code]){g.select(selections[e.code]);this.ui.refresh();}
  }
  tick(){
    if(this.ui.simulation?.active)return;
    if(this.game.dragonBond!=='ready'||this.game.phase!=='battle')this.dragonAimMode=false;
    if(this.ui.dialogs.some(d=>d.open)){this.camera.pan.x=0;this.camera.pan.y=0;return;}
    const k=this.keys,c=this.camera,p=this.pointer,edge=18,edgePan=this.mouseInside&&!this.drag&&!c.locked;
    c.pan.x=Number(k.has('ArrowRight'))-Number(k.has('ArrowLeft'))+(edgePan?(p.x>c.viewport.w-edge?1:p.x<edge?-1:0):0);
    c.pan.y=Number(k.has('ArrowDown'))-Number(k.has('ArrowUp'))+(edgePan?(p.y>c.viewport.h-edge?1:p.y<edge?-1:0):0);
    c.pan.x=Math.max(-1,Math.min(1,c.pan.x));c.pan.y=Math.max(-1,Math.min(1,c.pan.y));
    const focused=document.activeElement;if(focused&&/INPUT|SELECT|TEXTAREA/.test(focused.tagName))return;
    if(this.game.phase!=='battle'||!this.game.commander.alive)return;
    const dx=Number(k.has('KeyD')&&performance.now()-this.dPressed>=180)-Number(k.has('KeyA')||k.has('KeyQ')),dy=Number(k.has('KeyS'))-Number(k.has('KeyW')||k.has('KeyZ'));
    if(dx||dy){if(this.game.autoAI)this.ui.autoLab.stopAuto();const c=this.game.commander,free=this.game.map.nearestFree(c.pos.x+dx*120,c.pos.y+dy*120,c.radius);c.order={...free,mode:'move'};c.pathTimer=Math.min(c.pathTimer,.1);c.target=null;c.manualUntil=this.game.time+.1;}
  }
  show(){
    if(this.ui.simulation?.active)return;
    if(this.game.phase==='battle'&&this.game.dragonBond==='ready'&&(this.mouseInside||this.dragonAimMode)){
      const c=drawingContext,r=this.game.dragonStat('fireRadius')*this.camera.zoom,p=this.pointer;
      push();c.save();c.strokeStyle='#ffd58a';c.fillStyle='#e875371a';c.lineWidth=1.5;c.setLineDash([7,5]);c.beginPath();c.ellipse(p.x,p.y,r,r*.62,0,0,Math.PI*2);c.fill();c.stroke();c.setLineDash([]);c.font='bold 12px Segoe UI';c.textAlign='center';c.fillStyle='#ffe3b1';c.fillText('R · FEU DU DRAGON',p.x,p.y-r*.62-10);c.restore();pop();
    }
    const d=this.drag;if(!d||Math.hypot(d.last.x-d.start.x,d.last.y-d.start.y)<6)return;
    if(d.mode==='select'&&!d.touch){push();stroke('#edda95');strokeWeight(1);fill(180,220,165,30);rect(d.start.x,d.start.y,d.last.x-d.start.x,d.last.y-d.start.y);pop();}
    if(d.mode==='placement'){
      const end=this.camera.unproject(d.last.x,d.last.y),dx=end.x-d.world.x,dy=end.y-d.world.y;
      const destinations=d.members.map(m=>({u:m.u,x:m.x+dx,y:m.y+dy})),valid=this.game.canPlace(destinations),c=drawingContext;
      push();c.save();c.globalAlpha=.55;
      for(const p of destinations){const s=this.camera.project(p),size=(p.u.type==='commander'?1.22:p.u.type==='cavalry'?1.4:1.08)*this.camera.zoom;c.save();c.translate(s.x,s.y);c.scale(p.u.facing,1);c.drawImage(this.ui.renderer.atlas.getRender(p.u.type,0,null,this.camera.zoom),-28*size,-65*size,56*size,69.44*size);c.restore();c.strokeStyle=valid?'#a1edc9':'#ff8e88';c.lineWidth=2;c.beginPath();c.ellipse(s.x,s.y,(p.u.radius+7)*this.camera.zoom,(p.u.radius+7)*this.camera.zoom*.45,0,0,Math.PI*2);c.stroke();}
      c.restore();pop();
    }
  }
}
