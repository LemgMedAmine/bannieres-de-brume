"use strict";
class WeatherRenderer {
  constructor(game,camera){
    this.game=game;this.camera=camera;this.time=0;this.kind='';this.width=1;this.height=1;this.activeCount=0;this.quality=1;this.fade=0;
    this.particles=[];for(let i=0;i<320;i++)this.particles.push(new WeatherParticle(0,0,'cloudy',i));
    this.fog=this.softSprite(512,220,'#dfe9e8','#bdcfd0');this.cloud=this.softSprite(512,300,'#0a182c','#12223c');
    this.dust=this.softSprite(512,210,'#b7a885','#b9a479');this.flake=this.softSprite(24,24,'#ffffff','#e3f0fa');
  }
  softSprite(w,h,center,edge){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const c=canvas.getContext('2d');c.save();c.translate(w/2,h/2);c.scale(1,h/w);
    const gradient=c.createRadialGradient(-w*.12,0,0,0,0,w*.5);gradient.addColorStop(0,center+'b0');gradient.addColorStop(.42,edge+'69');gradient.addColorStop(1,edge+'00');c.fillStyle=gradient;c.fillRect(-w/2,-w/2,w,w);c.restore();return canvas;
  }
  resize(w,h){
    if(this.width===w&&this.height===h)return;this.width=w;this.height=h;this.kind='';
    this.light=document.createElement('canvas');this.light.width=w;this.light.height=h;const c=this.light.getContext('2d');
    const glow=c.createRadialGradient(w*.12,-h*.08,4,w*.12,-h*.08,Math.max(w,h)*.85);glow.addColorStop(0,'#ffe8ac8c');glow.addColorStop(.38,'#f7dc962b');glow.addColorStop(1,'#f8d89500');c.fillStyle=glow;c.fillRect(0,0,w,h);
    c.save();c.globalCompositeOperation='screen';for(let i=0;i<5;i++){const x=w*(.14+i*.08);const beam=c.createLinearGradient(x,0,x+w*.2,h);beam.addColorStop(0,'#fff0c037');beam.addColorStop(1,'#fff0c000');c.fillStyle=beam;c.beginPath();c.moveTo(x-25,0);c.lineTo(x+18,0);c.lineTo(x+w*.5,h);c.lineTo(x+w*.35,h);c.closePath();c.fill();}c.restore();
  }
  draw(c,dt,frameMs=16.67){
    const g=this.game,kind=g.weather.kind;this.resize(width,height);
    if(kind!==this.kind){this.kind=kind;this.fade=0;for(const p of this.particles)p.configure(kind,this);}
    const activeDt=g.phase==='paused'?0:Math.min(dt,.06);this.time+=activeDt;this.fade=Math.min(1,this.fade+dt*3);
    const target=g.visualQuality==='fluid'?.55:g.visualQuality==='high'?1:frameMs>24?.62:1;
    this.quality+=(target-this.quality)*Math.min(1,dt*2);
    const intensity=g.settings.weatherIntensity??1,counts={rain:280,snow:230,wind:105,fog:8,cloudy:4,sun:65};
    this.activeCount=Math.min(this.particles.length,Math.round(counts[kind]*Math.min(1.5,intensity)*this.quality));
    if(intensity<=0)return;
    c.save();c.globalAlpha=Math.min(1,intensity)*this.fade;
    const w=this.width,h=this.height;
    if(kind==='rain'){c.fillStyle='#15374c22';c.fillRect(0,0,w,h);}
    else if(kind==='fog'){c.fillStyle='#cbdcdd29';c.fillRect(0,0,w,h);}
    else if(kind==='snow'){c.fillStyle='#b9d9ee20';c.fillRect(0,0,w,h);}
    else if(kind==='sun')c.drawImage(this.light,0,0);
    this.context=c;
    for(let i=0;i<this.activeCount;i++){const p=this.particles[i];p.applyBehaviors(this);p.update(activeDt,this);}
    if(kind==='rain'){
      // Deux tracés partagés pour les gouttes éloignées et proches.
      for(let layer=0;layer<2;layer++){
        this.rainPass=layer;
        c.beginPath();c.strokeStyle=layer?'#d8edff8c':'#c0dfef60';c.lineWidth=layer?1.35:.75;
        for(let i=0;i<this.activeCount;i++){const p=this.particles[i];if(!p.ripple&&Number(p.depth>.85)===layer)p.show(this);}
        c.stroke();
      }
      c.strokeStyle='#c9e3e976';c.lineWidth=.8;c.beginPath();
      this.rainPass=2;for(let i=0;i<this.activeCount;i++)if(this.particles[i].ripple)this.particles[i].show(this);
      c.stroke();
    }else{
      for(let i=0;i<this.activeCount;i++)this.particles[i].show(this);
    }
    c.restore();
  }
  entity(p){
    const c=this.context,x=p.pos.x,y=p.pos.y,t=this.time;
    if(p.kind==='rain'){
      if(p.ripple){const sx=(x-this.camera.pos.x)*this.camera.zoom+this.width/2,sy=(y*.62-this.camera.pos.y)*this.camera.zoom+this.height/2,r=2+p.age*13;c.moveTo(sx+r,sy);c.ellipse(sx,sy,r,r*.34,0,0,Math.PI*2);}
      else{c.moveTo(x,y);c.lineTo(x-p.vel.x*.027,y-p.vel.y*.027);}
    }else if(p.kind==='fog'){
      c.globalAlpha*=.23+p.depth*.11;c.drawImage(this.fog,x-520,y-190,1040,380);
    }else if(p.kind==='cloudy'){
      c.globalAlpha*=.13;c.drawImage(this.cloud,x-600,y-300,1200,600);
    }else if(p.kind==='snow'){
      const s=3+p.depth*5;c.globalAlpha*=.62+p.depth*.23;c.drawImage(this.flake,x-s/2,y-s/2,s,s);
      c.fillStyle='#f4f8fff0';c.beginPath();c.arc(x,y,.7+p.depth*1.2,0,Math.PI*2);c.fill();
      if(p.depth>1){c.strokeStyle='#f0f6ffad';c.lineWidth=.7;c.beginPath();c.moveTo(x-2,y);c.lineTo(x+2,y);c.moveTo(x,y-2);c.lineTo(x,y+2);c.stroke();}
    }else if(p.kind==='wind'){
      if(p.index<4){c.globalAlpha*=.3;c.drawImage(this.dust,x-280,y-90,560,180);}
      else if(p.index%4===0){c.translate(x,y);c.rotate(t*2+p.index);c.fillStyle=p.index%8?'#c6a06ad0':'#b7bd85c0';c.beginPath();c.ellipse(0,0,5,2.1,0,0,Math.PI*2);c.fill();}
      else{c.strokeStyle='#e4e0cba0';c.lineWidth=1.1;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+24,y-9,x+57,y+9,x+88,y-1);c.stroke();}
    }else if(p.kind==='sun'){
      c.globalAlpha*=.4+.3*Math.sin(t+p.index)**2;c.fillStyle='#ffe5a0';c.beginPath();c.arc(x,y,.8+p.depth*.7,0,Math.PI*2);c.fill();
    }
  }
}
