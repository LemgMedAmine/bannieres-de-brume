"use strict";
class SpriteAtlas {
  constructor(){
    this.cache=new Map();this.idleCache=new Map();this.smallFrames=new WeakMap();
    const types=Object.keys(Config.units),cuts=this.idleCuts(idleSpriteSheet.canvas,types.length);
    for(const team of [0,1])for(const [index,type]of types.entries()){
      for(let frame=0;frame<8;frame++)this.build(type,team,frame);
      this.buildIdle(type,index,team,cuts);
    }
    this.dragons=new Map();for(const [element,sheet]of Object.entries(dragonSheets))this.dragons.set(element,this.sheetFrames(sheet,3,2,384));
    this.castles=this.sheetFrames(castleSheet,2,3,384);
    this.props={};['oak','pine','rock','sandstone','ruin','snowTree'].forEach((name,i)=>{this.props[name]=this.prop(i);});
    this.tree=this.props.oak;this.rock=this.props.rock;
    for(const image of [...this.cache.values(),...this.idleCache.values()]){const versions=[];for(const size of [75,150]){const canvas=document.createElement('canvas');canvas.width=size;canvas.height=Math.round(size*124/100);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);versions.push(canvas);}this.smallFrames.set(image,versions);}
  }
  surface(w,h,scale=3){const canvas=document.createElement('canvas');canvas.width=w*scale;canvas.height=h*scale;const c=canvas.getContext('2d');c.scale(scale,scale);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';return {canvas,c};}
  sheetFrames(sheet,cols,rows,size){
    const frames=[],cw=sheet.width/cols,ch=sheet.height/rows;
    for(let i=0;i<cols*rows;i++){const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;const c=canvas.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(sheet.canvas,i%cols*cw,Math.floor(i/cols)*ch,cw,ch,0,0,size,size);frames.push(canvas);}
    return frames;
  }
  tint(c,team,w=100,h=124){if(team===1){c.globalCompositeOperation='source-atop';c.fillStyle='rgba(154,49,45,0.17)';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over';}}
  build(type,team,frame){
    const sheet=spriteSheets[type];if(!sheet||!sheet.width)throw new Error('Sprite manquant : '+type);
    const {canvas,c}=this.surface(100,124),cw=sheet.width/4,ch=sheet.height/2;
    c.drawImage(sheet.canvas,(frame%4)*cw,Math.floor(frame/4)*ch,cw,ch,0,3,100,112);
    this.tint(c,team);this.cache.set(type+team+frame,canvas);return canvas;
  }
  idleCuts(source,count){
    const {width:w,height:h}=source,data=source.getContext('2d').getImageData(0,0,w,h).data,projection=new Uint32Array(w);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>90)projection[x]++;
    const cuts=[0],cell=w/count;
    for(let col=1;col<count;col++){
      const left=Math.max(cuts[col-1]+20,Math.floor(col*cell-cell*.32)),right=Math.min(w-10,Math.ceil(col*cell+cell*.32));
      let start=-1,bestStart=-1,bestLength=0,min=left;
      for(let x=left;x<=right;x++){
        if(projection[x]<projection[min])min=x;
        if(projection[x]<=2){if(start<0)start=x;}else if(start>=0){if(x-start>bestLength){bestStart=start;bestLength=x-start;}start=-1;}
      }
      if(start>=0&&right-start+1>bestLength){bestStart=start;bestLength=right-start+1;}
      cuts.push(bestLength>0?Math.round(bestStart+bestLength/2):min);
    }
    cuts.push(w);return cuts;
  }
  crop(source,x,y,w,h){
    const canvas=document.createElement('canvas');canvas.width=Math.ceil(w);canvas.height=Math.ceil(h);const c=canvas.getContext('2d');
    c.drawImage(source,x,y,w,h,0,0,canvas.width,canvas.height);
    const data=c.getImageData(0,0,canvas.width,canvas.height).data;let x0=canvas.width,y0=canvas.height,x1=0,y1=0;
    for(let py=0;py<canvas.height;py++)for(let px=0;px<canvas.width;px++)if(data[(py*canvas.width+px)*4+3]>65){x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);}
    if(x1<x0)throw new Error('Image vide dans un atlas');
    x0=Math.max(0,x0-3);y0=Math.max(0,y0-3);x1=Math.min(canvas.width-1,x1+3);y1=Math.min(canvas.height-1,y1+3);
    return {canvas,x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
  }
  buildIdle(type,index,team,cuts){
    const source=idleSpriteSheet.canvas,part=this.crop(source,cuts[index],0,cuts[index+1]-cuts[index],source.height);
    const {canvas,c}=this.surface(100,124),scale=Math.min(95/part.w,110/part.h),w=part.w*scale,h=part.h*scale;
    c.drawImage(part.canvas,part.x,part.y,part.w,part.h,(100-w)/2,115-h,w,h);this.tint(c,team);
    this.idleCache.set(type+team,canvas);return canvas;
  }
  prop(index){
    const sheet=environmentImages.props,source=sheet.canvas,cw=sheet.width/3,ch=sheet.height/2;
    const part=this.crop(source,(index%3)*cw,Math.floor(index/3)*ch,cw,ch),{canvas,c}=this.surface(150,190,2);
    const scale=Math.min(144/part.w,179/part.h),w=part.w*scale,h=part.h*scale;
    c.drawImage(part.canvas,part.x,part.y,part.w,part.h,(150-w)/2,185-h,w,h);return canvas;
  }
  get(type,team,frame=null){
    if(frame===null)return this.idleCache.get(type+team);
    // Une phase interpolée peut être négative juste après le bouclage.
    const index=frame%8;
    return this.cache.get(type+team+(index<0?index+8:index));
  }
  getRender(type,team,frame,zoom){const image=this.get(type,team,frame);return zoom<=.65?this.smallFrames.get(image)[0]:zoom<=1.3?this.smallFrames.get(image)[1]:image;}
}
