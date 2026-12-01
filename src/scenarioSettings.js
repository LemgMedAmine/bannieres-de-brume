"use strict";
class ScenarioSettings {
  static specifications(){
    const specs=DeveloperSettings.specifications().map(s=>({...s})),add=(group,key,label,min,max,step,value)=>specs.push({group,key:group+'.'+key,label,min,max,step,value});
    for(const row of [
      ['wanderDistance','Wander · distance du cercle',0,300,1,55],['wanderRadius','Wander · rayon du cercle',0,300,1,35],['wanderJitter','Wander · variation angulaire',0,10,.05,1],['wanderFrequency','Wander · fréquence',0,10,.05,2],['wanderWeight','Wander · coefficient',0,10,.05,1],
      ['response','Réactivité seek / arrival',0,20,.1,4],['arrivalRadiusScale','Rayon de freinage ×',.1,8,.05,1],['predictionScale','Anticipation pursuit ×',0,5,.05,1],['collisionWeight','Évitement des soldats',0,8,.05,.65],['obstacleWeight','Évitement doux des obstacles',0,8,.05,1.2],['obstaclePriority','Évitement prioritaire des obstacles',0,8,.05,1.5],['boundaryWeight','Limites de la carte',0,8,.05,1],['flockWeight','Flocking en formation',0,2,.01,.09],['neighborRadius','Rayon du voisinage',40,400,5,90],['unitForce','Force des soldats',10,1500,10,250],['cavalryForce','Force des cavaliers',10,1500,10,300],['mass','Masse des soldats',.1,10,.1,1],['dragonRoamWeight','Dragon · attraction des zones',0,8,.05,.8],['dragonBoundaryWeight','Dragon · limites du monde',0,10,.1,3],['dragonRoamTime','Dragon · durée de patrouille',1,120,1,20]
    ])add('steering',...row);
    for(const row of [['decisionTime','Décision du réseau (s)',.1,10,.1,2.5],['defenseTime','Décision défense adaptative (s)',.1,10,.1,1.8],['formationSpacing','Espacement choisi par IA',20,100,1,30],['counterTime','Début possible de contre-attaque (s)',0,240,1,85],['compactRadius','Seuil des rangs serrés',30,600,5,230],['compactCount','Nombre pour formation serrée',1,100,1,12],['fireThreshold','Score de groupe pour feu du dragon',1,40,1,3]])add('ai',...row);
    for(const row of [['speed','Vitesse météo ×',0,3,.05,1],['sight','Vision météo ×',.05,3,.05,1],['grip','Adhérence météo ×',.05,3,.05,1],['fatigue','Fatigue météo ×',0,5,.05,1],['accuracy','Précision météo ×',.05,1,.01,1]])add('weather',...row);
    for(const row of [['victory','Récompense victoire',0,50000,100,12000],['timePenalty','Pénalité par seconde de victoire',0,100,1,12],['castleDamage','Dégâts au château adverse',0,20000,100,6000],['kills','Pertes ennemies',0,20000,100,2200],['ownCastle','PV du château allié',0,10000,50,600],['survivors','Survivants alliés',0,10000,50,300],['progress','Progression sur la carte',0,10000,50,600],['castleLoss','Pénalité dégâts au château allié',0,20000,100,3000],['heart','Récompense du cœur',0,5000,10,180]])add('fitness',...row);
    add('learning','amplitude','Amplitude des mutations',.01,2,.01,.24);add('learning','seed','Graine des essais',0,2147483647,1,71021);
    return specs;
  }
  static create(index=4,blank=false){
    const level=JSON.parse(JSON.stringify(Levels[index])),id='custom-'+Date.now().toString(36)+'-'+Math.floor(Math.random()*10000);
    level.id=id;level.name=blank?'Mon terrain d’entraînement':level.name+' · copie';level.region='SCÉNARIO PERSONNALISÉ';level.budget=4000;level.reward=0;
    if(blank){for(const key of ['water','walls','bridges','groves','rocks','points'])level[key]=[];level.weather='cloudy';level.biome='meadow';level.challenge=true;level.spawn={x:800,y:1500};level.enemy={x:3700,y:1500};level.deploy={x:180,y:700,w:1300,h:2000};}
    level.castles=[{x:level.spawn.x-240,y:level.spawn.y-480},{x:level.enemy.x+250,y:level.enemy.y-480}];level.heart={x:2400,y:1600};level.dragonSpawn={x:2400,y:1200};
    const parameters=Object.fromEntries(this.specifications().map(s=>[s.key,s.value]));
    if(level.castleHp)for(const t of [0,1])parameters['castle'+t+'.hp']=level.castleHp[t];
    for(const key of ['speed','sight','grip','fatigue','accuracy'])parameters['weather.'+key]=Config.weather[level.weather][key];
    return this.read({version:1,kind:'bannieres-scenario',id,level,roster:{infantry:40,archer:30,mage:15,cavalry:15},parameters,dragonEnabled:true,heartEnabled:true,difficulty:level.challenge?'adaptive':'tactician'});
  }
  static read(data){
    const fail=message=>{throw new Error(message);},num=(v,min,max,label)=>Number.isFinite(v)&&v>=min&&v<=max?v:fail('Valeur invalide : '+label),point=(p,label)=>({x:num(p?.x,30,4770,label+' X'),y:num(p?.y,30,3270,label+' Y')});
    if(!data||data.version!==1||data.kind!=='bannieres-scenario')fail('Ce fichier n’est pas un scénario Bannières de Brume.');
    if(typeof data.id!=='string'||!/^custom-[a-zA-Z0-9-]{1,70}$/.test(data.id))fail('Identifiant de scénario invalide.');
    const source=data.level;if(!source||typeof source.name!=='string'||!source.name.trim()||source.name.length>80)fail('Donnez un nom de 1 à 80 caractères.');
    const level={id:data.id,name:source.name.trim(),region:'SCÉNARIO PERSONNALISÉ',subtitle:'Terrain d’entraînement',objective:'Détruire le château adverse et protéger le vôtre.',goal:'castle',budget:4000,reward:0,scale:num(source.scale??1,1,2,'échelle'),challenge:source.challenge===true,briefing:'Scénario personnalisé de simulation.'};
    if(!Object.hasOwn(Config.weather,source.weather)||!['meadow','ochre','mist','snow'].includes(source.biome)||!Object.hasOwn(Config.drakes,source.drake))fail('Météo, terrain ou dragon inconnu.');
    Object.assign(level,{weather:source.weather,biome:source.biome,drake:source.drake,spawn:point(source.spawn,'Camp allié'),enemy:point(source.enemy,'Camp ennemi'),heart:point(source.heart,'Cœur'),dragonSpawn:point(source.dragonSpawn,'Dragon')});
    const d=source.deploy;level.deploy={x:num(d?.x,0,4700,'zone X'),y:num(d?.y,0,3200,'zone Y'),w:num(d?.w,200,4800,'zone largeur'),h:num(d?.h,200,3300,'zone hauteur')};if(d.x+d.w>4800||d.y+d.h>3300)fail('La zone de déploiement dépasse la carte.');
    if(!Array.isArray(source.castles)||source.castles.length!==2)fail('Deux châteaux sont requis.');level.castles=source.castles.map((p,i)=>point(p,'Château '+i));
    for(const key of ['water','walls','bridges','rocks','groves']){
      const rows=source[key];if(!Array.isArray(rows)||rows.length>80)fail('Trop d’éléments ou liste invalide : '+key);
      const rect=['water','walls','bridges'].includes(key);level[key]=rows.map(row=>{if(!Array.isArray(row)||row.length!==(rect?4:3))fail('Élément invalide : '+key);const x=num(row[0],0,4800,key+' X'),y=num(row[1],0,3300,key+' Y');if(rect){const w=num(row[2],20,4800,key+' largeur'),h=num(row[3],20,3300,key+' hauteur');if(x+w>4800||y+h>3300)fail('Rectangle hors carte : '+key);return [x,y,w,h];}return [x,y,num(row[2],key==='groves'?1:10,key==='groves'?20:250,key)];});
    }
    if(!Array.isArray(source.points)||source.points.length>20)fail('Balises invalides.');level.points=source.points.map((p,i)=>({...point(p,'Balise'),name:typeof p.name==='string'?p.name.slice(0,40):'Balise '+i}));
    const roster=value=>{const out={};for(const type of ['infantry','archer','mage','cavalry']){out[type]=num(value?.[type],0,100,'Effectif '+type);if(!Number.isInteger(out[type]))fail('Les effectifs doivent être entiers.');}if(Object.values(out).reduce((a,b)=>a+b,0)>100)fail('Maximum 100 soldats par camp.');return out;};
    level.enemyRoster=roster(source.enemyRoster);const parameters={};for(const s of this.specifications())parameters[s.key]=data.parameters&&Object.hasOwn(data.parameters,s.key)?num(data.parameters[s.key],s.min,s.max,s.label):s.value;
    if(!Object.hasOwn(Config.difficulties,data.difficulty))fail('Difficulté inconnue.');
    // La clé de cache dépend de la géométrie, même après import d’un nom existant.
    let hash=2166136261;for(const c of JSON.stringify(level))hash=Math.imul(hash^c.charCodeAt(0),16777619);level.cacheKey='scenario-'+(hash>>>0);
    const behaviors=[0,1].map(t=>data.behaviors?.[t]??'normal');if(behaviors.some(b=>!['normal','wander','seek','arrival','flocking','separation','pursuit','path'].includes(b)))fail('Comportement de test inconnu.');const allies=roster(data.roster);if(!Object.values(allies).some(n=>n>0))fail('Le camp allié doit avoir au moins un soldat.');
    return {version:1,kind:'bannieres-scenario',id:data.id,level,roster:allies,parameters,behaviors,dragonEnabled:data.dragonEnabled!==false,heartEnabled:data.heartEnabled!==false,difficulty:data.difficulty};
  }
  static configure(game){
    const s=game.scenario;if(!s)return;game.developer.enabled=true;for(const spec of game.developer.specs)game.developer.set(spec.key,s.parameters[spec.key]);game.developer.applyGlobals(game);
    for(const key of ['speed','sight','grip','fatigue','accuracy'])game.weather[key]=s.parameters['weather.'+key];
    const steering=Object.fromEntries(Object.entries(s.parameters).filter(([k])=>k.startsWith('steering.')).map(([k,v])=>[k.slice(9),v]));
    for(const u of game.units){u.steering=steering;u.mass=steering.mass;}game.dragon.steering=steering;game.dragon.alive=s.dragonEnabled;game.dragonHeart.alive=s.dragonEnabled&&s.heartEnabled;
    game.applyStatSettings();for(const u of game.units)u.stamina=game.unitStat(u,'stamina');game.initialAllies=game.units.filter(u=>!u.team).length;game.initialEnemies=game.units.filter(u=>u.team===1).length;
  }
}
