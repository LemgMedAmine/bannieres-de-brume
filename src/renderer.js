"use strict";
class Renderer {
  constructor(game,camera,atlas=null){this.game=game;this.camera=camera;this.atlas=atlas||new SpriteAtlas();this.terrain=null;this.queue=[];this.fps=60;this.drawMs=0;this.weatherLayer=new WeatherRenderer(game,camera);this.weatherParticles=this.weatherLayer.particles;this.pointSprites=new Map();this.view={};this.stats={drawn:0,culled:0};this.frameMs=16.67;this.alpha=1;this.rebuild();}
  rebuild(){
    const game=this.game,map=game.map,level=game.level;
    this.painter=new TerrainPainter(level);this.terrain=this.painter.create();
    this.ridges=new Map();if(level.biome==='snow'||level.biome==='ochre')for(const rect of level.walls)this.ridges.set(rect[0]+','+rect[1],this.bakeRidge(rect));
    this.wallSprites=new Map();this.pointSprites.clear();
    this.staticEntries=[...map.obstacles,...level.walls.map(rect=>({wall:rect,pos:{x:rect[0],y:rect[1]+rect[3]}}))];
    for(const rect of level.walls){
      if(this.ridges.has(rect[0]+','+rect[1]))continue;
      const [x,y,w,h]=rect,canvas=document.createElement('canvas');canvas.width=Math.ceil(w+100);canvas.height=Math.ceil(h*.62+150);
      const ctx=canvas.getContext('2d');ctx.translate(50-x,100-y*.62);this.paintWall(ctx,rect);this.wallSprites.set(x+','+y,{canvas,x:x-50,y:y*.62-100});
    }
    this.minimapBase=document.createElement('canvas');this.minimapBase.width=232;this.minimapBase.height=150;
    const mc=this.minimapBase.getContext('2d');mc.drawImage(this.terrain,0,0,232,150);mc.fillStyle='#b6b5a0';
    for(const [x,y,w,h]of level.walls)mc.fillRect(x/map.width*232,y/map.height*150,w/map.width*232,h/map.height*150);
    this.debugGrid=document.createElement('canvas');this.debugGrid.width=map.width;this.debugGrid.height=Math.round(map.height*.62);
    const dc=this.debugGrid.getContext('2d');dc.fillStyle='#ff88731a';const nav=game.navigation;
    for(let i=0;i<nav.walkable.length;i++)if(!nav.walkable[i])dc.fillRect((i%nav.cols)*50,Math.floor(i/nav.cols)*31,50,31);

  }
  draw(dt,alpha=1,frameMs=dt*1000){
    const start=performance.now(),g=this.game,cam=this.camera;
    this.frameMs=this.frameMs*.93+Math.min(250,Math.max(1,frameMs))*.07;this.fps=this.fps*.94+Math.min(120,1000/Math.max(1,frameMs))*.06;
    this.alpha=g.phase==='battle'?Math.max(0,Math.min(1,alpha)):1;
    const view=this.view;view.x0=cam.pos.x-width/2/cam.zoom;view.x1=cam.pos.x+width/2/cam.zoom;view.y0=cam.pos.y-height/2/cam.zoom;view.y1=cam.pos.y+height/2/cam.zoom;
    this.stats.drawn=0;this.stats.culled=0;background('#172b29');const c=drawingContext;c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';c.translate(width/2-cam.pos.x*cam.zoom,height/2-cam.pos.y*cam.zoom);c.scale(cam.zoom,cam.zoom);
    const sx=Math.max(0,view.x0),sy=Math.max(0,view.y0),sw=Math.min(g.map.width,view.x1)-sx,sh=Math.min(g.map.height*.62,view.y1)-sy;
    if(sw>0&&sh>0)c.drawImage(this.terrain,sx,sy,sw,sh,sx,sy,sw,sh);
    for(const p of g.effects)if(p.ground&&this.inView(p.pos.x,p.pos.y*.62,100+p.effectRadius,110+p.effectRadius)&&this.visible(p))p.show(this);
    if(g.dragon.alive&&this.visible(g.dragon)&&this.inView(g.dragon.pos.x,g.dragon.pos.y*.62,220,300)){
      const d=g.dragon,a=this.alpha,x=d.previousPos.x+(d.pos.x-d.previousPos.x)*a,y=(d.previousPos.y+(d.pos.y-d.previousPos.y)*a)*.62;
      c.save();c.fillStyle='#10201d35';c.beginPath();c.ellipse(x,y,95,30,-.13,0,Math.PI*2);c.fill();c.restore();
    }
    if(g.phase==='deployment')this.deployment(c);
    for(const point of g.map.points)if(this.inView(point.x,point.y*.62,120,100))this.point(c,point);
    this.queue.length=0;
    for(const entry of this.staticEntries){
      if(entry.wall){const [x,y,w,h]=entry.wall;if(x+w<view.x0-100||x>view.x1+100||y*.62+h*.62<view.y0-100||y*.62>view.y1+200){this.stats.culled++;continue;}}
      else if(!this.inView(entry.pos.x,entry.pos.y*.62,150,230)){this.stats.culled++;continue;}
      this.queue.push(entry);
    }
    for(const u of g.units)if(u.alive){if(!this.inView(u.pos.x,u.pos.y*.62,80,120)){this.stats.culled++;continue;}if(this.visible(u))this.queue.push(u);}
    for(const castle of g.castles)if(this.inView(castle.pos.x,castle.pos.y*.62,210,400))this.queue.push(castle);
    this.queue.sort((a,b)=>a.pos.y-b.pos.y);
    for(const entity of this.queue){if(entity.wall)this.wall(c,entity.wall);else entity.show(this);this.stats.drawn++;}
    if(g.dragonHeart.alive&&this.inView(g.dragonHeart.pos.x,g.dragonHeart.pos.y*.62,80,140))g.dragonHeart.show(this);
    if(g.dragon.alive&&this.visible(g.dragon)&&this.inView(g.dragon.pos.x,g.dragon.pos.y*.62,220,300))g.dragon.show(this);
    for(const p of g.projectiles)if(p.alive&&this.inView(p.pos.x,p.pos.y*.62,130,300)&&this.visible(p))p.show(this);
    for(const p of g.effects)if(!p.ground&&this.inView(p.pos.x,p.pos.y*.62,100+p.effectRadius,110+p.effectRadius)&&this.visible(p))p.show(this);
    for(const marker of g.orderMarkers)if(this.inView(marker.pos.x,marker.pos.y*.62,60,60))marker.show(this);
    if(Vehicle.debug)this.navigation(c);c.restore();
    this.weatherLayer.draw(c,dt,this.frameMs);this.drawMs=performance.now()-start;
  }
  visible(entity){return this.spectator||this.game.isVisible(entity);}
  inView(x,y,padX=100,padY=150){const v=this.view;return x>=v.x0-padX&&x<=v.x1+padX&&y>=v.y0-padY&&y<=v.y1+padY;}
  wall(c,rect){const cached=this.wallSprites.get(rect[0]+','+rect[1]);if(cached)c.drawImage(cached.canvas,cached.x,cached.y);else this.paintWall(c,rect);}
  deployment(c){const d=this.game.level.deploy;c.save();c.fillStyle='#7be0bf12';c.fillRect(d.x,d.y*.62,d.w,d.h*.62);c.strokeStyle='#a5dfba99';c.setLineDash([12,10]);c.lineWidth=2;c.strokeRect(d.x,d.y*.62,d.w,d.h*.62);c.setLineDash([]);c.fillStyle='#d6e6c2';c.font='bold 16px monospace';c.fillText('ZONE DE DÉPLOIEMENT',d.x+22,d.y*.62+30);c.restore();}
  paintWall(c,[x,y,w,h]){
    const ridge=this.ridges.get(x+','+y);if(ridge){c.drawImage(ridge,x-30,y*.62-90);return;}
    c.save();const sy=y*.62,sh=h*.62,snow=this.game.level.biome==='snow';
    c.shadowColor='#1d333c50';c.shadowBlur=18;c.shadowOffsetX=14;c.shadowOffsetY=16;
    c.fillStyle=snow?'#607b8b':'#656e6a';c.beginPath();c.roundRect(x,sy-27,w,sh+27,4);c.fill();c.shadowBlur=0;c.shadowOffsetX=0;c.shadowOffsetY=0;
    const face=c.createLinearGradient(x,sy-20,x+w,sy+sh);face.addColorStop(0,snow?'#e0e7e4':'#bdbea9');face.addColorStop(.6,snow?'#b4c8cc':'#919d92');face.addColorStop(1,snow?'#8da8b5':'#697a76');
    const painter=this.painter;
    c.fillStyle=painter.material(c,snow?'snow':this.game.level.biome==='ochre'?'ochre':'stone',120);c.beginPath();c.roundRect(x,sy-27,w,sh,4);c.fill();
    c.globalAlpha=.22;c.fillStyle=face;c.fill();c.globalAlpha=1;
    c.strokeStyle='#f3f2d590';c.lineWidth=1.4;c.beginPath();c.moveTo(x+3,sy-26);c.lineTo(x+w-3,sy-26);c.stroke();
    c.fillStyle=painter.material(c,'stone',80);c.fillRect(x,sy+sh-27,w,27);c.fillStyle='#15303966';c.fillRect(x,sy+sh-27,w,27);
    if(this.game.level.id==='abbey'){
      const part=this.atlas.props.ruin,wide=w>=h,length=wide?w:sh;
      for(let offset=0;offset<length;offset+=70){const remaining=Math.min(82,length-offset+12);c.drawImage(part,x+(wide?offset:-22),sy+(wide?sh-59:offset-38),wide?remaining:w+44,wide?59:75);}
    }
    c.restore();
  }
  bakeRidge([x,y,w,h]){
    const snow=this.game.level.biome==='snow',height=h*.62,canvas=document.createElement('canvas');canvas.width=Math.ceil(w+60);canvas.height=Math.ceil(height+120);
    const c=canvas.getContext('2d');c.translate(30,90);c.lineJoin='round';
    const outline=()=>{c.beginPath();c.moveTo(0,-20);for(let px=0;px<=w;px+=12)c.lineTo(px,-24+Math.sin(px*.14+x)*7);c.lineTo(w,-20);for(let py=0;py<=height;py+=15)c.lineTo(w+Math.sin(py*.08+y)*6,py);c.lineTo(w,height);for(let px=w;px>=0;px-=13)c.lineTo(px,height+Math.sin(px*.17)*5);c.lineTo(0,height);for(let py=height;py>=0;py-=15)c.lineTo(Math.sin(py*.1)*6,py);c.closePath();};
    c.shadowColor='#122e3866';c.shadowBlur=17;c.shadowOffsetX=10;c.shadowOffsetY=11;outline();c.fillStyle=this.painter.material(c,'ochre',180);c.fill();c.shadowBlur=0;c.shadowOffsetX=0;c.shadowOffsetY=0;
    c.save();outline();c.clip();const sprite=snow?this.atlas.props.rock:this.atlas.props.sandstone;
    for(let row=0;row<Math.ceil(height/57)+2;row++)for(let col=-1;col<Math.ceil(w/85)+1;col++){
      const footY=row*57+42,centerX=col*85+(row%2)*37+40,scale=.78+.09*Math.sin(row*9+col*7+x);
      c.drawImage(sprite,centerX-120*scale,footY-304*scale,240*scale,304*scale);
    }
    if(snow){c.globalAlpha=.38;c.fillStyle=this.painter.material(c,'snow',140);c.fillRect(-15,-40,w+30,height+55);c.globalAlpha=1;}
    const shade=c.createLinearGradient(-10,-20,w+10,height*.2);shade.addColorStop(0,'#f9e6b524');shade.addColorStop(.5,'#0c2a3600');shade.addColorStop(1,'#14273546');c.fillStyle=shade;c.fillRect(-15,-40,w+30,height+55);c.restore();
    return canvas;
  }
  point(c,p){
    const key=p.name+':'+p.owner;let image=this.pointSprites.get(key);
    if(!image){image=document.createElement('canvas');image.width=220;image.height=220;const ctx=image.getContext('2d');ctx.translate(110-p.x,100-p.y*.62);this.paintPoint(ctx,{...p,control:0});this.pointSprites.set(key,image);}
    c.drawImage(image,p.x-110,p.y*.62-100);c.strokeStyle=p.control>=0?'#8cc9cd':'#e6a499';c.lineWidth=3;c.beginPath();c.ellipse(p.x,p.y*.62,22,13,0,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.abs(p.control));c.stroke();
  }
  paintPoint(c,p){
    c.save();const x=p.x,y=p.y*.62,color=p.owner===0?'#8cc9cd':p.owner===1?'#e6a499':'#e9d49f';
    const glow=c.createRadialGradient(x,y,4,x,y,95);glow.addColorStop(0,color+'30');glow.addColorStop(1,color+'00');c.fillStyle=glow;c.beginPath();c.ellipse(x,y,95,59,0,0,Math.PI*2);c.fill();
    c.strokeStyle=color+'90';c.lineWidth=1.3;c.beginPath();c.ellipse(x,y,80,49,0,0,Math.PI*2);c.stroke();
    c.shadowColor='#233e4060';c.shadowBlur=8;c.fillStyle='#737f78';c.beginPath();c.ellipse(x,y+3,14,7,0,0,6.283);c.fill();c.shadowBlur=0;
    c.strokeStyle='#b6ac8b';c.lineWidth=3;c.beginPath();c.moveTo(x,y+3);c.lineTo(x,y-62);c.stroke();
    const flag=c.createLinearGradient(x,y-57,x+36,y-38);flag.addColorStop(0,p.owner===0?'#6ea3ad':p.owner===1?'#b66f63':'#d7c18a');flag.addColorStop(1,p.owner===0?'#355e75':p.owner===1?'#814646':'#93805b');
    c.beginPath();c.moveTo(x+2,y-59);c.bezierCurveTo(x+15,y-67,x+22,y-50,x+38,y-57);c.lineTo(x+36,y-33);c.bezierCurveTo(x+21,y-26,x+15,y-43,x+2,y-35);c.closePath();c.fillStyle=flag;c.fill();c.strokeStyle='#f1dfb590';c.lineWidth=.9;c.stroke();
    c.fillStyle='#1c3037db';c.beginPath();c.roundRect(x-90,y+35,180,29,7);c.fill();c.font='500 13px Segoe UI';c.textAlign='center';c.fillStyle='#f2e6ca';c.fillText(p.name,x,y+54);
    c.strokeStyle=color;c.lineWidth=3;c.beginPath();c.ellipse(x,y,22,13,0,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.abs(p.control));c.stroke();c.restore();
  }
  entity(entity){
    const c=drawingContext,a=this.alpha,previous=entity.previousPos,x=previous?previous.x+(entity.pos.x-previous.x)*a:entity.pos.x,y=(previous?previous.y+(entity.pos.y-previous.y)*a:entity.pos.y)*.62;c.save();c.translate(x,y);
    if(entity instanceof Unit)this.unit(c,entity);
    else if(entity instanceof Castle)this.castle(c,entity);
    else if(entity instanceof Dragon)this.dragon(c,entity);
    else if(entity instanceof DragonHeart)this.dragonHeart(c,entity);
    else if(entity instanceof DragonFireball)this.dragonFireball(c,entity);
    else if(entity instanceof CommandMarker){
      const t=1-entity.life/entity.duration,r=11+t*26;c.globalAlpha=Math.max(0,1-t);c.strokeStyle=entity.kind==='attack'?'#ff7065':entity.valid?'#9ce7d4':'#fa978c';c.lineWidth=2.4/this.camera.zoom;c.beginPath();c.ellipse(0,0,r,r*.5,0,0,Math.PI*2);c.stroke();c.beginPath();c.moveTo(-6,0);c.lineTo(6,0);c.moveTo(0,-4);c.lineTo(0,4);c.stroke();
    }
    else if(entity instanceof Obstacle){
      const tree=entity.kind==='tree',biome=this.game.level.biome;
      const sprite=tree?(biome==='snow'?this.atlas.props.snowTree:biome==='mist'||entity.id%3===0?this.atlas.props.pine:this.atlas.props.oak):(biome==='ochre'?this.atlas.props.sandstone:this.atlas.props.rock);
      const s=tree?.38+entity.radius/175:entity.radius/100;
      c.fillStyle='#142c2b44';c.beginPath();c.ellipse(10,2,entity.radius*1.45,entity.radius*.44,0,0,Math.PI*2);c.fill();
      c.drawImage(sprite,-sprite.width*s/2,-sprite.height*s+12,sprite.width*s,sprite.height*s);
    }
    else if(entity instanceof Projectile)this.projectile(c,entity);
    else if(entity instanceof Particle)this.particle(c,entity);
    c.restore();
  }
  unit(c,u){
    const g=this.game,selected=g.selected.has(u.id),targeted=u.team===1&&g.units.some(a=>a.team===0&&a.alive&&g.selected.has(a.id)&&a.order?.mode==='attack'&&a.order.targetId===u.id),size=u.type==='commander'?1.22:u.type==='cavalry'?1.4:1.08;
    c.fillStyle='#11262266';c.beginPath();c.ellipse(0,1,u.radius*1.1,6,0,0,Math.PI*2);c.fill();
    if(selected||targeted){c.strokeStyle=targeted?'#ff7065':'#f3d88d';c.lineWidth=targeted?3:2;c.beginPath();c.ellipse(0,0,u.radius+7,(u.radius+7)*.48,0,0,Math.PI*2);c.stroke();}
    else {c.strokeStyle=u.team?'#e89189b0':'#8ed0df88';c.lineWidth=1.5;c.beginPath();c.ellipse(0,0,u.radius+3,(u.radius+3)*.43,0,0,Math.PI*2);c.stroke();}
    const phase=u.previousAnimationPhase+(u.animationPhase-u.previousAnimationPhase)*this.alpha,attack=this.attackProgress(u),active=attack!==null;
    const frame=!active&&this.poseFor(u)==='walk'?Math.floor(phase):null,facing=active&&attack>=0?u.attackFacing:u.facing;
    const pulse=active?(attack<0?-Math.sin(-attack*Math.PI)*.35:Math.sin(Math.min(1,attack/.7)*Math.PI)*(1-attack)):0;
    const lunge=pulse*(u.type==='cavalry'?14:u.type==='archer'?-4:8),hit=Math.sin(u.hitTime/.22*Math.PI);
    c.save();c.translate(Math.cos(u.hitAngle)*hit*4,Math.sin(u.hitAngle)*hit*2);c.scale(facing,1);c.translate(lunge,-Math.abs(pulse)*(u.type==='mage'?3:1));c.rotate(pulse*(u.type==='archer'?-.045:.09)-Math.cos(u.hitAngle)*facing*hit*.05);
    const image=this.atlas.getRender(u.type,u.team,frame,this.camera.zoom);c.drawImage(image,-28*size,-65*size,56*size,69.44*size);
    if(u.flash>0){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.38*Math.min(1,u.flash/.1);c.drawImage(image,-28*size,-65*size,56*size,69.44*size);c.restore();}
    if(active){c.scale(size,size);this.attackWeapon(c,u,attack,facing);}c.restore();
    if(u.type==='commander'||u.hp<u.maxHp||selected||targeted){const w=u.type==='commander'?37:27;c.fillStyle='#192725';c.fillRect(-w/2,-70*size,w,4);c.fillStyle=u.team?'#df8b7e':'#9dcbb1';c.fillRect(-w/2,-70*size,w*u.hp/u.maxHp,3);}
    if(targeted){c.fillStyle='#ff998b';c.font='bold 11px Segoe UI';c.textAlign='center';c.fillText('CIBLE',0,-76*size);}
    if(u.stamina<15){c.fillStyle='#efc875';c.font='12px monospace';c.fillText('!',-3,-57);}
    if(Vehicle.debug)this.debugUnit(c,u);
  }
  dragonHeart(c,heart){
    const age=heart.previousAge+(heart.age-heart.previousAge)*this.alpha,pulse=1+Math.sin(age*4.5)*.09;
    c.strokeStyle='#f9ba7180';c.lineWidth=1.5;c.beginPath();c.ellipse(0,0,28,17,0,0,Math.PI*2);c.stroke();
    const beam=c.createLinearGradient(0,-90,0,0);beam.addColorStop(0,'#eea24c00');beam.addColorStop(1,'#ffb66635');c.fillStyle=beam;c.fillRect(-15,-90,30,90);
    c.save();c.translate(0,-25+Math.sin(age*2.5)*4);c.scale(pulse,pulse);
    const glow=c.createRadialGradient(0,0,2,0,0,43);glow.addColorStop(0,'#ff9a7755');glow.addColorStop(1,'#d6373800');c.fillStyle=glow;c.fillRect(-43,-43,86,86);
    const gem=c.createLinearGradient(-12,-15,12,16);gem.addColorStop(0,'#ffe1b1');gem.addColorStop(.25,'#f76354');gem.addColorStop(.6,'#b52a3e');gem.addColorStop(1,'#551c36');
    c.fillStyle=gem;c.strokeStyle='#f3c584';c.lineWidth=1.1;c.beginPath();c.moveTo(0,15);c.bezierCurveTo(-28,-1,-16,-24,0,-11);c.bezierCurveTo(16,-24,28,-1,0,15);c.fill();c.stroke();
    c.strokeStyle='#ffd5a080';c.lineWidth=.8;c.beginPath();c.moveTo(0,-9);c.lineTo(-5,0);c.lineTo(0,13);c.lineTo(5,0);c.closePath();c.stroke();c.restore();
    c.font='bold 10px Segoe UI';c.textAlign='center';c.fillStyle='#ffe6b8';c.fillText('CŒUR DU DRAGON',0,27);
  }
  dragon(c,d){
    const phase=d.previousFlightPhase+(d.flightPhase-d.previousFlightPhase)*this.alpha,element=d.element||this.game.level.drake,style=Config.drakes[element],frames=this.atlas.dragons.get(element),frame=Math.floor(phase*1.5)%frames.length,bob=Math.sin(phase*.5)*8;
    c.save();c.scale(d.facing,1);c.drawImage(frames.at(frame),-190,-360+bob,380,380);
    const cast=d.previousCastTime+(d.castTime-d.previousCastTime)*this.alpha;
    if(cast>0){const r=9+(1-cast/d.castDuration)*24,fire=c.createRadialGradient(148,-140+bob,1,148,-140+bob,r);fire.addColorStop(0,'#fff4ca');fire.addColorStop(.3,'#ffb65ed0');fire.addColorStop(1,'#ed532200');c.fillStyle=fire;c.fillRect(148-r,-140+bob-r,r*2,r*2);}
    c.restore();c.font='bold 11px Segoe UI';c.textAlign='center';c.fillStyle=d.bound?'#d5f7d9':style.color;c.fillText(style.name.toUpperCase()+(d.bound?' / LIÉ':''),0,-315+bob);
    if(d.bound){c.strokeStyle='#a8dfba80';c.lineWidth=1.5;c.beginPath();c.ellipse(0,0,52,25,0,0,Math.PI*2);c.stroke();}
    if(Vehicle.debug){c.strokeStyle='#ffbd8560';c.lineWidth=1;c.beginPath();c.ellipse(0,0,this.game.dragonStat('sight'),this.game.dragonStat('sight')*.62,0,0,Math.PI*2);c.stroke();c.strokeStyle='#abdf8d';c.beginPath();c.moveTo(0,0);c.lineTo(d.vel.x,d.vel.y*.62);c.stroke();c.fillText('Wander / '+d.state,0,-340);}
  }
  castle(c,castle){
    const stage=!castle.alive?2:castle.hp/castle.maxHp<.5?1:0,image=this.atlas.castles[stage*2+castle.team],g=this.game,targeted=g.units.some(u=>u.alive&&g.selected.has(u.id)&&u.order?.targetId===castle.id);
    c.fillStyle='#10221e45';c.beginPath();c.ellipse(0,6,140,67,0,0,Math.PI*2);c.fill();
    c.drawImage(image,-170,-305,340,340);
    if(castle.flash>0){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=castle.flash*.9;c.drawImage(image,-170,-305,340,340);c.restore();}
    if(targeted){c.strokeStyle='#ff8e78';c.lineWidth=2.5;c.setLineDash([8,5]);c.beginPath();c.ellipse(0,0,castle.radius+12,(castle.radius+12)*.62,0,0,Math.PI*2);c.stroke();c.setLineDash([]);}
    c.font='bold 12px Segoe UI';c.textAlign='center';c.fillStyle=castle.team?'#ffbdac':'#b2e6e9';c.fillText(castle.base.name.toUpperCase(),0,-322);
    c.fillStyle='#13262be6';c.fillRect(-76,-315,152,8);c.fillStyle=castle.team?'#dd8879':'#89c6c7';c.fillRect(-75,-314,150*castle.hp/castle.maxHp,6);c.font='10px Segoe UI';c.fillStyle='#f6e8ce';c.fillText(Math.ceil(castle.hp)+' / '+Math.ceil(castle.maxHp)+' PV',0,-291);
  }
  dragonFireball(c,p){
    const age=p.previousAge+(p.age-p.previousAge)*this.alpha,t=Math.min(1,age/Math.max(.001,p.duration)),r=p.radius;
    c.translate(0,-120*(1-t)-Math.sin(t*Math.PI)*65);c.rotate(Math.atan2(p.vel.y*.62,p.vel.x));
    const glow=c.createRadialGradient(0,0,1,0,0,r*2.7);glow.addColorStop(0,'#fff5cb');glow.addColorStop(.22,'#ffd15c');glow.addColorStop(.4,'#f87635c0');glow.addColorStop(1,'#dc371300');c.fillStyle=glow;c.fillRect(-r*2.7,-r*2.7,r*5.4,r*5.4);
    for(let i=0;i<7;i++){const wave=Math.sin(age*22+i*2)*r*.25;c.globalAlpha=.4+i*.07;c.fillStyle=i%2?'#ffb03e':'#ff652c';c.beginPath();c.moveTo(-r*.2,-r*.6+i*r*.18);c.quadraticCurveTo(-r*2,wave,-r*(3+(i%3)*.5),wave);c.lineTo(-r*.5,r*.3);c.fill();}
    c.globalAlpha=1;c.fillStyle='#fff1bb';c.beginPath();c.ellipse(0,0,r*.7,r*.65,0,0,Math.PI*2);c.fill();c.strokeStyle='#ffe2a2';c.lineWidth=1.5;for(let i=0;i<5;i++){const x=-r*(1.5+i*.7),y=Math.sin(age*14+i)*r;c.beginPath();c.moveTo(x,y);c.lineTo(x-6,y-2);c.stroke();}
  }
  attackProgress(u){
    if(this.game.phase==='deployment')return null;
    const age=u.previousAttackAge+(u.attackAge-u.previousAttackAge)*this.alpha;
    if(age<u.attackDuration)return Math.max(0,age/u.attackDuration);
    const windup=u.type==='mage'?.3:u.type==='archer'?.24:.18;
    return u.state==='attaque'&&u.target?.alive&&u.attackTimer>0&&u.attackTimer<windup?-u.attackTimer/windup:null;
  }
  poseFor(unit){return this.attackProgress(unit)!==null?'attack':(this.game.phase==='battle'||this.game.phase==='deployment'&&unit.followFormation)&&unit.vel.magSq()>64?'walk':'idle';}
  attackWeapon(c,u,t,facing){
    const preparing=t<0,draw=preparing?1+t:0,recover=preparing?1:Math.max(0,1-t),release=preparing?0:Math.min(1,t/.32);
    const angle=preparing?Math.atan2(u.target.pos.y-u.pos.y,u.target.pos.x-u.pos.x):u.attackAngle;
    const aim=Math.atan2(Math.sin(angle)*.62,Math.cos(angle)*facing);
    c.save();c.lineCap='round';c.lineJoin='round';c.globalAlpha=Math.min(1,recover*4);
    if(u.type==='archer'){
      c.translate(5,-36);c.rotate(aim);const pull=preparing?draw:Math.max(0,1-t*5);
      c.strokeStyle='#957245';c.lineWidth=1.3;c.beginPath();c.moveTo(12,-18);c.quadraticCurveTo(27,0,12,18);c.stroke();
      c.strokeStyle='#f6e7bd';c.lineWidth=.8;c.beginPath();c.moveTo(12,-18);c.lineTo(12-pull*17,0);c.lineTo(12,18);c.stroke();
      c.strokeStyle='#615b46';c.lineWidth=2;c.beginPath();c.moveTo(-6,-1);c.lineTo(12,0);c.moveTo(-7,2);c.lineTo(11-pull*17,1);c.stroke();
      if(preparing){c.strokeStyle='#eed9a4';c.lineWidth=1.2;c.beginPath();c.moveTo(-5-pull*17,0);c.lineTo(30-pull*17,0);c.stroke();c.fillStyle='#dfe9e3';c.beginPath();c.moveTo(33-pull*17,0);c.lineTo(27-pull*17,-2);c.lineTo(27-pull*17,2);c.fill();}
    }else if(u.type==='mage'){
      c.translate(12,-40);c.rotate(aim);const r=preparing?4+draw*9:12+t*14;
      c.globalAlpha*=preparing?.35+draw*.65:recover;
      const glow=c.createRadialGradient(5,0,0,5,0,r*2.3);glow.addColorStop(0,'#fff4ff');glow.addColorStop(.25,'#d1acffa0');glow.addColorStop(1,'#9366ed00');c.fillStyle=glow;c.beginPath();c.arc(5,0,r*2.3,0,Math.PI*2);c.fill();
      c.strokeStyle='#e3c3ff';c.lineWidth=1.4;c.beginPath();c.ellipse(5,0,r*.55,r,t*2,0,Math.PI*2);c.stroke();
      for(let i=0;i<5;i++){const a=i*Math.PI*2/5+t*4;c.fillStyle='#f9e8ff';c.beginPath();c.arc(5+Math.cos(a)*r,Math.sin(a)*r,1.7,0,Math.PI*2);c.fill();}
    }else{
      const cavalry=u.type==='cavalry',spear=u.type==='infantry'||cavalry;
      c.translate(cavalry?8:5,cavalry?-44:-36);c.rotate(aim);
      if(spear){
        const thrust=preparing?-9*draw:Math.sin(release*Math.PI*.75)*17*recover;
        c.translate(thrust,0);c.rotate(preparing?-.28*draw:-.08*recover);
        c.strokeStyle='#55422c';c.lineWidth=1.6;c.beginPath();c.moveTo(-20,3);c.lineTo(cavalry?39:30,0);c.stroke();
        c.strokeStyle='#bc9c66';c.lineWidth=.5;c.beginPath();c.moveTo(-20,2.5);c.lineTo(cavalry?39:30,-.5);c.stroke();
        const metal=c.createLinearGradient(0,-2,0,2);metal.addColorStop(0,'#617776');metal.addColorStop(.5,'#d1d6c5');metal.addColorStop(1,'#4a5b59');
        c.fillStyle=metal;c.strokeStyle='#485c5c';c.lineWidth=.4;const tip=cavalry?44:35;c.beginPath();c.moveTo(tip,0);c.lineTo(tip-9,-2);c.lineTo(tip-7,0);c.lineTo(tip-9,2);c.closePath();c.fill();c.stroke();
      }else{
        const swing=preparing?-1.3*draw:-1.3+release*2.5;
        if(!preparing&&t<.55){c.save();c.globalAlpha*=1-t/.55;c.strokeStyle='#ffedb8';c.lineWidth=5;c.beginPath();c.arc(0,0,34,swing-.8,swing);c.stroke();c.strokeStyle='#fffbe7';c.lineWidth=1.5;c.beginPath();c.arc(0,0,38,swing-.65,swing);c.stroke();c.restore();}
        c.rotate(swing);c.strokeStyle='#5d584b';c.lineWidth=2;c.beginPath();c.moveTo(2,1);c.lineTo(9,0);c.stroke();
        const metal=c.createLinearGradient(0,-2,0,2);metal.addColorStop(0,'#526968');metal.addColorStop(.45,'#d8dfcf');metal.addColorStop(.6,'#a4b5ad');metal.addColorStop(1,'#526968');
        c.fillStyle=metal;c.strokeStyle='#526865';c.lineWidth=.4;c.beginPath();c.moveTo(10,-1.5);c.lineTo(33,-1);c.lineTo(38,0);c.lineTo(33,1.5);c.lineTo(10,1.5);c.closePath();c.fill();c.stroke();
        c.strokeStyle='#b59b5f';c.lineWidth=1.5;c.beginPath();c.moveTo(9,-4);c.lineTo(9,4);c.stroke();
      }
      if(!preparing&&t<.4&&spear){c.globalAlpha*=1-t/.4;c.strokeStyle=u.attackCharged?'#fff4c4':'#dfebdd';c.lineWidth=u.attackCharged?3:1.5;c.beginPath();c.moveTo(12,3);c.lineTo(46+release*12,3);c.stroke();}
    }
    c.restore();
  }
  projectile(c,p){
    c.translate(0,-32);c.rotate(Math.atan2(p.vel.y*.62,p.vel.x));c.lineCap='round';
    if(p.magic){
      const glow=c.createRadialGradient(0,0,1,0,0,15);glow.addColorStop(0,'#fff3ff');glow.addColorStop(.3,'#d6b3ffc0');glow.addColorStop(1,'#9265ee00');c.fillStyle=glow;c.fillRect(-15,-15,30,30);
      const tail=c.createLinearGradient(-38,0,3,0);tail.addColorStop(0,'#a97eff00');tail.addColorStop(1,'#e9ccffe0');c.strokeStyle=tail;c.lineWidth=5;c.beginPath();c.moveTo(-38,0);c.lineTo(0,0);c.stroke();
      c.fillStyle='#fff1ff';c.beginPath();c.arc(0,0,3,0,Math.PI*2);c.fill();
    }else{
      c.strokeStyle='#f0dab0';c.lineWidth=1.7;c.beginPath();c.moveTo(-21,0);c.lineTo(1,0);c.stroke();c.fillStyle='#e2e8e4';c.beginPath();c.moveTo(5,0);c.lineTo(-2,-2.5);c.lineTo(-2,2.5);c.fill();
      c.strokeStyle='#ddc6a1';c.lineWidth=1;c.beginPath();c.moveTo(-19,0);c.lineTo(-23,-3);c.moveTo(-19,0);c.lineTo(-23,3);c.stroke();
    }
  }
  particle(c,p){
    const life=Math.max(0,p.previousLife+(p.life-p.previousLife)*this.alpha),age=p.duration-life,t=Math.min(1,age/p.duration);
    c.lineCap='round';c.globalAlpha=Math.max(0,1-t);
    if(p.kind==='scorch'){
      c.globalAlpha=.5*Math.min(1,life/3);const r=p.effectRadius,gradient=c.createRadialGradient(0,0,r*.1,0,0,r);gradient.addColorStop(0,'#1c1719c0');gradient.addColorStop(.65,'#4b252880');gradient.addColorStop(1,'#642c1a00');c.save();c.scale(1,.62);c.fillStyle=gradient;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.restore();
    }else if(p.kind==='firestorm'){
      const r=p.effectRadius*Math.min(1,t*3.5),heat=Math.max(0,1-t*1.4);
      c.save();c.scale(1,.62);const glow=c.createRadialGradient(0,0,0,0,0,Math.max(1,r));glow.addColorStop(0,'#fff5c4');glow.addColorStop(.25,'#ffcf5be0');glow.addColorStop(.65,'#f46b29a0');glow.addColorStop(1,'#b7351300');c.fillStyle=glow;c.globalAlpha=heat;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
      c.globalAlpha=(1-t)*.8;c.strokeStyle='#ffd989';c.lineWidth=5*(1-t)+1;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();c.restore();
      for(const bit of p.bits){const spread=r*(.35+bit.size*.16),x=Math.cos(bit.angle)*spread,y=Math.sin(bit.angle)*spread*.62-age*(25+bit.speed*.5),size=(8+bit.size*4)*(1-t*.7);
        c.globalAlpha=(1-t)*.65;c.fillStyle=t<.4?'#ffc05c':t<.65?'#b65d35':'#403a38';c.beginPath();c.arc(x,y,size,0,Math.PI*2);c.fill();c.fillStyle='#ffdfa1';c.globalAlpha=heat;c.beginPath();c.arc(x,y,bit.size*.65,0,Math.PI*2);c.fill();}
    }else if(p.kind==='stain'){
      c.globalAlpha=.5*Math.min(1,life/2);c.fillStyle='#641f2b';
      for(const bit of p.bits){const r=bit.speed*.13*p.power;c.beginPath();c.ellipse(Math.cos(bit.angle)*r,Math.sin(bit.angle)*r*.62,bit.size*1.4,bit.size*.65,bit.angle,0,Math.PI*2);c.fill();}
    }else if(p.kind==='fall'){
      c.globalAlpha=Math.min(.8,life);c.translate(0,3);c.scale(p.facing,.48);c.rotate(Math.PI*.5*Math.min(1,age/.22));
      if(p.type){const size=p.type==='cavalry'?1.4:p.type==='commander'?1.22:1.08;c.drawImage(this.atlas.getRender(p.type,p.team,null,this.camera.zoom),-28*size,-65*size,56*size,69.44*size);}
    }else if(p.kind==='blood'){
      c.globalAlpha=Math.min(1,life/.18);
      for(const [i,bit]of p.bits.entries()){
        const time=Math.max(0,age-bit.delay),r=time*bit.speed*p.power,x=Math.cos(bit.angle)*r,y=-30+Math.sin(bit.angle)*r*.62-38*time+130*time*time;
        c.strokeStyle=i%3?'#a52e3b':'#df6257';c.lineWidth=bit.size*(1-t*.6);c.beginPath();c.moveTo(x-Math.cos(bit.angle)*4*(1-t),y-Math.sin(bit.angle)*2);c.lineTo(x,y);c.stroke();
      }
    }else if(p.kind==='spell'||p.kind==='cast'){
      const cast=p.kind==='cast',r=(cast?12:62)*Math.sin(t*Math.PI/2),y=cast?-39:-12;
      const glow=c.createRadialGradient(0,y,0,0,y,Math.max(1,r));glow.addColorStop(0,'#fff0ff90');glow.addColorStop(.3,'#c294ef70');glow.addColorStop(1,'#8c61e900');c.fillStyle=glow;c.fillRect(-r,y-r,r*2,r*2);
      c.strokeStyle='#dfc0ff';c.lineWidth=2.5*(1-t)+.5;c.beginPath();c.ellipse(0,cast?y:0,r,r*.62,0,0,Math.PI*2);c.stroke();
      for(const bit of p.bits){const d=r*(.5+bit.size*.16);c.fillStyle='#f2d8ff';c.beginPath();c.arc(Math.cos(bit.angle)*d,y+Math.sin(bit.angle)*d*.62-age*14,bit.size*(1-t)+.4,0,Math.PI*2);c.fill();}
    }else{
      const miss=p.kind==='miss',r=age*(miss?36:100)*p.power;
      for(const [i,bit]of p.bits.entries()){
        const d=r*(.5+bit.size*.15),x=Math.cos(bit.angle)*d,y=Math.sin(bit.angle)*d*.62-(miss?2:30)+age*age*40;
        c.strokeStyle=miss?'#b6a583':i%2?'#ffe7a1':'#fff8dd';c.lineWidth=miss?1.5:Math.max(.6,2.7*(1-t));c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(bit.angle)*7*(1-t),y+Math.sin(bit.angle)*5*(1-t));c.stroke();
      }
      if(!miss&&t<.4){c.fillStyle='#fff5ce';c.beginPath();c.arc(0,-30,5*(1-t/.4),0,Math.PI*2);c.fill();}
    }
  }
  debugUnit(c,u){
    c.save();c.lineWidth=1;c.strokeStyle='#70e9e77a';c.beginPath();c.ellipse(0,0,90,90*.62,0,0,Math.PI*2);c.stroke();
    if(u===this.game.commander){
      const h=u.travelHeading,dx=Math.cos(h),dy=Math.sin(h),nx=-dy,ny=dx,ahead=110+u.vel.mag()*.95,wide=u.radius+41;
      c.strokeStyle=this.game.chargeMode?'#9acbff':'#ffe39c';c.fillStyle=this.game.chargeMode?'#81bbff12':'#ffe39c18';c.beginPath();
      for(const [i,p]of [[-35,-wide],[ahead,-wide],[ahead,wide],[-35,wide]].entries()){const x=dx*p[0]+nx*p[1],y=(dy*p[0]+ny*p[1])*.62;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.fill();c.stroke();
    }
    c.strokeStyle='#75a1e58a';c.beginPath();c.ellipse(0,0,65,65*.62,0,0,Math.PI*2);c.stroke();
    c.strokeStyle='#9ded88';c.beginPath();c.moveTo(0,0);c.lineTo(u.vel.x*.6,u.vel.y*.372);c.stroke();
    c.strokeStyle='#f4ac65';c.beginPath();c.moveTo(0,0);c.lineTo(u.lastForce.x*.22,u.lastForce.y*.1364);c.stroke();
    c.strokeStyle='#f2df9390';c.beginPath();c.moveTo(0,0);for(let i=u.pathIndex;i<u.path.length;i++)c.lineTo(u.path[i].x-u.pos.x,(u.path[i].y-u.pos.y)*.62);c.stroke();
    if(this.game.selected.has(u.id)||u.passageState!=='libre'){c.font='11px monospace';c.fillStyle='#f5eed4';c.fillText(u.id+' '+(u.passageState==='libre'?u.state:u.passageState),-20,-66);}c.restore();
  }
  navigation(c){c.drawImage(this.debugGrid,0,0);}
  minimap(canvas){
    const c=canvas.getContext('2d'),g=this.game,w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);c.drawImage(this.minimapBase,0,0,w,h);
    const sx=w/g.map.width,sy=h/g.map.height;
    for(const castle of g.castles){const x=castle.pos.x*sx,y=castle.pos.y*sy;c.fillStyle=castle.team?'#ef9683':'#a3e2df';c.fillRect(x-5,y-4,10,8);c.fillRect(x-6,y-6,3,4);c.fillRect(x+3,y-6,3,4);}
    for(const p of g.map.points){c.fillStyle=p.owner===0?'#9ee2bf':p.owner===1?'#e99789':'#efd390';c.fillRect(p.x*sx-3,p.y*sy-3,6,6);}
    for(const u of g.units)if(u.alive&&this.visible(u)){c.fillStyle=u.team?'#ef9586':u.type==='commander'?'#ffe59e':'#b4e5ce';const r=u.type==='commander'?4:2;c.fillRect(u.pos.x*sx-r/2,u.pos.y*sy-r/2,r,r);}
    if(g.dragonHeart.alive){const x=g.dragonHeart.pos.x*sx,y=g.dragonHeart.pos.y*sy;c.fillStyle='#ff7066';c.strokeStyle='#ffe3b2';c.lineWidth=1;c.beginPath();c.moveTo(x,y-5);c.lineTo(x+5,y);c.lineTo(x,y+5);c.lineTo(x-5,y);c.closePath();c.fill();c.stroke();}
    if(g.dragon.alive&&this.visible(g.dragon)){const x=g.dragon.pos.x*sx,y=g.dragon.pos.y*sy;c.fillStyle=g.dragon.bound?'#b9f2bd':'#ffc16e';c.beginPath();c.moveTo(x-6,y+3);c.lineTo(x,y-5);c.lineTo(x+6,y+3);c.lineTo(x,y);c.closePath();c.fill();}
    const a=this.camera.unproject(0,0),b=this.camera.unproject(width,height);c.strokeStyle='#f6e1a3';c.lineWidth=1;c.strokeRect(a.x*sx,a.y*sy,(b.x-a.x)*sx,(b.y-a.y)*sy);
  }
}
