"use strict";
class DeveloperSettings {
  constructor(){
    this.enabled=false;this.specs=DeveloperSettings.specifications();this.values={};this.baseline=null;
    for(const s of this.specs)this.values[s.key]=s.value;
    try{this.import(JSON.parse(localStorage.getItem('bannieres-dev-v1')||'null'));}catch{}
  }
  static specifications(){
    const out=[],add=(group,key,label,min,max,step,value)=>out.push({group,key:group+'.'+key,label,min,max,step,value});
    for(const [key,label,min,max,step,value]of [
      ['speed','Vitesse globale',0,6,.05,1],['damage','Dégâts globaux',0,20,.1,1],['health','PV globaux',.1,20,.1,1],['sight','Détection globale',.1,5,.05,1],['force','Force de déplacement',0,8,.1,1],['separation','Séparation',0,8,.1,1.4],['cohesion','Cohésion',0,5,.1,1],['fatigue','Épuisement',0,10,.1,1],['timeScale','Vitesse de simulation',.1,6,.1,1],['animationSpeed','Cadence visuelle',0,4,.05,1.35],['weatherIntensity','Intensité météo',0,1.5,.05,1]
    ])add('global',key,label,min,max,step,value);
    for(const team of [0,1])for(const [key,label,min,max]of [['health','Multiplicateur de PV',.1,10],['damage','Multiplicateur de dégâts',0,10],['speed','Multiplicateur de vitesse',0,4],['sight','Multiplicateur de détection',.1,5],['cooldown','Durée entre attaques',.1,5]])add('team'+team,key,label,min,max,.05,1);
    const stats=[['hp','Points de vie',10,10000,10],['damage','Dégâts par attaque',0,1000,1],['speed','Vitesse',0,600,1],['sight','Champ de détection',30,2000,10],['range','Portée des attaques',10,1500,5],['cooldown','Délai entre attaques (s)',.1,10,.05],['armor','Armure',0,.95,.01],['stamina','Endurance maximale',10,1000,5]];
    for(const [type,base]of Object.entries(Config.units))for(const [key,label,min,max,step]of stats)add('unit.'+type,key,label,min,max,step,base[key]);
    for(const team of [0,1])for(const [key,label,min,max,step]of [['hp','Points de vie',100,100000,100],['damage','Dégâts des défenses',0,500,1],['range','Portée des défenses',100,1200,10],['cooldown','Délai des défenses (s)',.2,10,.1],['armor','Armure des murs',0,.95,.01]])add('castle'+team,key,label,min,max,step,Config.castle[key]);
    for(const [key,label,min,max,step,value]of [
      ['speed','Vitesse de vol',0,300,1,96],['force','Force de Wander',10,500,5,110],['sight','Champ de détection',50,1500,10,560],['chance','Probabilité du souffle',0,1,.01,.65],['cooldown','Délai moyen des souffles (s)',.2,30,.1,5],['wildDamage','Dégâts du souffle sauvage',0,500,1,58],['wildRadius','Rayon du souffle sauvage',10,500,5,82],['wildCastTime','Préparation sauvage (s)',.1,3,.05,.7],['fireDamage','Dégâts du feu contrôlé',0,5000,10,260],['fireRadius','Rayon du feu contrôlé',20,700,5,240],['castTime','Préparation du feu contrôlé (s)',.1,4,.05,1.1],['wildSpeed','Vitesse des souffles',50,1200,10,430],['fireSpeed','Vitesse du feu géant',50,2000,10,720],['wingRate','Cadence des ailes',.1,4,.05,1],['pickupRadius','Rayon de collecte du cœur',10,100,1,28]
    ])add('dragon',key,label,min,max,step,value);
    for(const [key,label,min,max,step,value]of [['arrowSpeed','Vitesse des flèches',50,1500,10,440],['magicSpeed','Vitesse des sorts',50,1500,10,310],['magicRadius','Rayon des sorts de mage',10,350,5,62],['accuracy','Précision des tirs',.1,1,.01,1]])add('projectile',key,label,min,max,step,value);
    return out;
  }
  get(key,fallback){return this.enabled&&Object.hasOwn(this.values,key)?this.values[key]:fallback;}
  set(key,value){const s=this.specs.find(s=>s.key===key);if(!s||!Number.isFinite(value))return false;this.values[key]=Math.max(s.min,Math.min(s.max,value));return true;}
  import(data){
    if(!data||data.version!==1||typeof data.values!=='object'||!data.values)return false;
    for(const s of this.specs)if(Object.hasOwn(data.values,s.key))this.set(s.key,data.values[s.key]);
    this.enabled=data.enabled===true;return true;
  }
  export(){return {version:1,enabled:this.enabled,values:{...this.values}};}
  save(){try{localStorage.setItem('bannieres-dev-v1',JSON.stringify(this.export()));}catch{}}
  reset(){for(const s of this.specs)this.values[s.key]=s.value;}
  applyGlobals(game){for(const s of this.specs)if(s.group==='global')game.settings[s.key.slice(7)]=this.values[s.key];}
  enable(game,on){
    if(on&&!this.enabled)this.baseline={...game.settings};
    this.enabled=on;if(on)this.applyGlobals(game);else if(this.baseline)Object.assign(game.settings,this.baseline);
    game.applyStatSettings();this.save();
  }
}
