"use strict";
class NeuralBrain {
  static inputs=20;
  static hidden=16;
  static outputs=12;
  static count=540;
  constructor(weights=null){
    this.weights=weights?Float64Array.from(weights):new Float64Array(NeuralBrain.count);this.hiddenValues=new Float64Array(16);this.outputValues=new Float64Array(12);
  }
  predict(input){
    const w=this.weights,h=this.hiddenValues,o=this.outputValues;let k=0;
    for(let i=0;i<16;i++){let sum=0;for(let j=0;j<20;j++)sum+=Math.max(-1,Math.min(1,Number(input[j])||0))*w[k++];h[i]=Math.tanh(sum+w[k++]);}
    for(let i=0;i<12;i++){let sum=0;for(let j=0;j<16;j++)sum+=h[j]*w[k++];o[i]=Math.tanh(sum+w[k++]);}
    return o;
  }
  copy(){return new NeuralBrain(this.weights);}
  mutate(random,rate=.18,amplitude=.24){
    const child=this.copy();for(let i=0;i<child.weights.length;i++)if(random()<rate){const noise=Math.sqrt(-2*Math.log(Math.max(1e-9,random())))*Math.cos(Math.PI*2*random());child.weights[i]=Math.max(-8,Math.min(8,child.weights[i]+noise*amplitude));}return child;
  }
  static random(random){const b=new NeuralBrain();for(let i=0;i<b.weights.length;i++)b.weights[i]=(random()*2-1)*.45;return b;}
  static charge(){const b=new NeuralBrain();b.weights[336+7*17+16]=3;b.weights[336+8*17+16]=1;return b;}
  static starter(){
    const b=new NeuralBrain(),out=(i,bias,links={})=>{const p=336+i*17;b.weights[p+16]=bias;for(const [h,w]of Object.entries(links))b.weights[p+Number(h)]=w;};
    for(let h=0;h<16;h++)b.weights[h*21+h]=1.7;
    out(0,.5,{0:.3,7:.2,8:-1});out(1,.1,{5:.25,14:.2});out(2,-.1,{0:.25,14:.2});
    out(3,-.9,{8:2.5,1:-.5});out(4,.5,{6:-1.3,7:-.6});out(5,-.2,{4:1.6,14:.7});
    out(6,-.9,{12:2.4,0:-1.5});out(7,-.3,{13:2.8,10:2.3,4:-.4});
    out(8,.6);out(9,-.3,{4:.5});out(10,-.4,{6:.3});out(11,-.3,{14:1});return b;
  }
  export(){return {version:1,architecture:[20,16,12],weights:Array.from(this.weights)};}
  static import(data){
    if(!data||data.version!==1||JSON.stringify(data.architecture)!=='[20,16,12]'||!Array.isArray(data.weights)||data.weights.length!==540||!data.weights.every(w=>Number.isFinite(w)&&Math.abs(w)<=8))return null;
    return new NeuralBrain(data.weights);
  }
}
