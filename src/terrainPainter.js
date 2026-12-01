"use strict";
class TerrainPainter {
  static cache=new Map();
  static textures=new Map();
  static patterns=new WeakMap();
  constructor(level){this.level=level;this.seed=87351+Levels.indexOf(level)*191;}
  random(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296;}
  material(c,name,size=360){
    let patterns=TerrainPainter.patterns.get(c);if(!patterns){patterns=new Map();TerrainPainter.patterns.set(c,patterns);}
    const key=name+':'+size;if(patterns.has(key))return patterns.get(key);
    const names=['grass','ochre','stone','snow','water','road'];
    if(!TerrainPainter.textures.has(name)){
      const sheet=environmentImages.materials,index=names.indexOf(name),cw=sheet.width/3,ch=sheet.height/2;
      const tile=document.createElement('canvas');tile.width=1024;tile.height=1024;const t=tile.getContext('2d');
      // Un motif miroir assure la continuite des bords sans quadrillage visible.
      for(let y=0;y<2;y++)for(let x=0;x<2;x++){
        t.save();t.translate(x?1024:0,y?1024:0);t.scale(x?-1:1,y?-1:1);
        t.drawImage(sheet.canvas,(index%3)*cw,Math.floor(index/3)*ch,cw,ch,0,0,512,512);t.restore();
      }
      TerrainPainter.textures.set(name,tile);
    }
    const pattern=c.createPattern(TerrainPainter.textures.get(name),'repeat');pattern.setTransform(new DOMMatrix().scale(size/512));patterns.set(key,pattern);return pattern;
  }
  path(c,points){c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length-1;i++){const p=points[i],n=points[i+1];c.quadraticCurveTo(p[0],p[1],(p[0]+n[0])/2,(p[1]+n[1])/2);}c.lineTo(...points[points.length-1]);}
  create(){
    const level=this.level,key=level.cacheKey||level.id;if(TerrainPainter.cache.has(key))return TerrainPainter.cache.get(key);
    const world=Config.world,scale=level.scale||1,canvas=document.createElement('canvas');canvas.width=world.width;canvas.height=Math.round(world.height*.62);const c=canvas.getContext('2d');c.save();c.scale(1,.62);
    const snow=level.biome==='snow',ochre=level.biome==='ochre',mist=level.biome==='mist';
    c.fillStyle=this.material(c,snow?'snow':ochre?'ochre':'grass',snow?530:ochre?440:570);c.fillRect(0,0,world.width,world.height);
    c.fillStyle=snow?'#e5eff006':ochre?'#7b7a5220':mist?'#476a7270':'#c2c8ae2b';c.fillRect(0,0,world.width,world.height);
    // Variations de lumiere amples, bien plus discretes que les textures naturelles.
    const sunlight=c.createLinearGradient(0,0,world.width,world.height);sunlight.addColorStop(0,'#e8e3bc16');sunlight.addColorStop(1,'#16343222');c.fillStyle=sunlight;c.fillRect(0,0,world.width,world.height);
    const routes=level.id==='ford'?[[[0,1080],[900,1100],[1280,630],[1740,630],[2310,1070],[3200,1070]],[[820,1160],[1280,1590],[1760,1590],[2360,1150]]]:level.id==='teeth'?[[[0,1120],[900,930],[1460,930],[1660,1400],[2180,1400],[2450,1080],[3200,950]]]:level.id==='abbey'?[[[0,1180],[1150,1100],[1630,1100],[2250,1100],[3200,1080]],[[1630,400],[1630,1800]]]:[[[0,1450],[1350,1450],[1510,660],[2150,660],[3200,640]]];
    c.lineCap='round';c.lineJoin='round';
    for(const route of routes)for(const p of route){p[0]*=scale;p[1]*=scale;}
    for(const route of routes){
      for(const [w,alpha]of [[98,.15],[86,.32],[73,.7],[62,1]]){c.save();c.globalAlpha=alpha;c.strokeStyle=this.material(c,snow?'snow':'road',380);c.lineWidth=w;this.path(c,route);c.stroke();c.restore();}
      if(snow){this.path(c,route);c.lineWidth=48;c.strokeStyle='#5a7c8e25';c.stroke();}
    }
    if(level.id==='abbey'){
      c.save();c.beginPath();c.roundRect(1300*scale,690*scale,660*scale,820*scale,38);c.clip();c.fillStyle=this.material(c,'stone',180);c.fillRect(1300*scale,690*scale,660*scale,820*scale);
      const moss=c.createRadialGradient(1630*scale,1100*scale,140,1630*scale,1100*scale,560*scale);moss.addColorStop(0,'#31494a00');moss.addColorStop(1,'#365e3c90');c.fillStyle=moss;c.fillRect(1300*scale,690*scale,660*scale,820*scale);c.restore();
    }
    for(const point of level.points){
      c.save();c.translate(point.x,point.y);c.beginPath();
      for(let i=0;i<13;i++){const a=i/13*Math.PI*2,r=62+this.random()*16;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.clip();
      c.fillStyle=this.material(c,'stone',150);c.fillRect(-90,-90,180,180);c.restore();
    }
    for(const [x,y,count]of level.groves){const r=100+count*13,g=c.createRadialGradient(x,y,20,x,y,r);g.addColorStop(0,'#142d2a40');g.addColorStop(1,'#142d2a00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
    for(const rect of level.water)this.water(c,rect,snow);
    for(const rect of level.bridges)this.bridge(c,rect);
    c.restore();TerrainPainter.cache.set(key,canvas);if(TerrainPainter.cache.size>8)TerrainPainter.cache.delete(TerrainPainter.cache.keys().next().value);return canvas;
  }
  water(c,[x,y,w,h],snow){
    c.save();c.shadowColor='#182b2e65';c.shadowBlur=14;c.fillStyle=this.material(c,'ochre',230);c.fillRect(x-11,y-5,w+22,h+10);c.shadowBlur=0;
    c.fillStyle=this.material(c,'water',430);c.fillRect(x,y,w,h);
    const depth=c.createLinearGradient(x,y,x+w,y);depth.addColorStop(0,'#12374405');depth.addColorStop(.5,'#123b4855');depth.addColorStop(1,'#b6b88c08');c.fillStyle=depth;c.fillRect(x,y,w,h);
    if(snow){c.fillStyle=this.material(c,'snow',350);c.globalAlpha=.5;c.fillRect(x,y,w,h);c.globalAlpha=1;}
    // Berges irregulieres, toujours proches de la limite physique du plan d'eau.
    c.strokeStyle='#c9cbb358';c.lineWidth=1.5;c.beginPath();
    for(const xx of [x+1,x+w-1]){c.moveTo(xx,y);for(let yy=y;yy<y+h;yy+=17)c.lineTo(xx+Math.sin(yy*.043)*2,yy);}c.stroke();c.restore();
  }
  bridge(c,[x,y,w,h]){
    c.save();c.shadowColor='#183c4966';c.shadowBlur=18;c.shadowOffsetY=9;c.fillStyle='#394d4d';c.fillRect(x-7,y-8,w+14,h+16);c.shadowBlur=0;c.shadowOffsetY=0;
    c.fillStyle=this.material(c,'stone',138);c.fillRect(x,y,w,h);
    c.fillStyle='#e8e3d02a';c.fillRect(x,y,w,h);
    for(const yy of [y,y+h-10]){
      c.fillStyle=this.material(c,'stone',100);c.fillRect(x-5,yy-3,w+10,13);c.fillStyle='#0b2a3350';c.fillRect(x-5,yy+8,w+10,5);
      for(const xx of [x-4,x+w-10]){c.fillStyle=this.material(c,'stone',100);c.fillRect(xx,yy-8,18,25);c.strokeStyle='#dfdac680';c.lineWidth=1;c.strokeRect(xx,yy-8,18,25);}
    }
    c.restore();
  }
}
