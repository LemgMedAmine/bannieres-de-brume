"use strict";
class DeveloperPanel {
  constructor(game,ui){
    this.game=game;this.ui=ui;this.dialog=document.getElementById('developerDialog');this.fields=new Map();
    this.scope=document.getElementById('devScope');this.enabled=document.getElementById('devEnabled');this.container=document.getElementById('devSliders');
    const groups={global:'Simulation et modificateurs globaux',team0:'Camp allié',team1:'Camp adverse',...Object.fromEntries(Object.entries(Config.units).map(([type,b])=>['unit.'+type,b.name])),castle0:'Château allié',castle1:'Château adverse',dragon:'Dragon et pouvoirs',projectile:'Projectiles et magie'};
    for(const [key,label]of Object.entries(groups)){const o=document.createElement('option');o.value=key;o.textContent=label;this.scope.append(o);}
    for(const spec of game.developer.specs){
      const row=document.createElement('div');row.className='dev-slider';row.dataset.group=spec.group;
      const id='dev-'+spec.key.replaceAll('.','-'),label=document.createElement('label');label.htmlFor=id;label.textContent=spec.label;
      const range=document.createElement('input');range.type='range';range.id=id;range.min=spec.min;range.max=spec.max;range.step=spec.step;
      const number=document.createElement('input');number.type='number';number.min=spec.min;number.max=spec.max;number.step=spec.step;number.setAttribute('aria-label',spec.label+' : valeur exacte');
      const limits=document.createElement('small');limits.textContent=spec.min+' — '+spec.max;
      row.append(label,number,range,limits);this.container.append(row);this.fields.set(spec.key,{row,range,number,spec});
      const change=input=>{
        if(!game.developer.enabled)return;
        if(!game.developer.set(spec.key,Number(input.value))){this.sync();return;}
        if(spec.group==='global')game.developer.applyGlobals(game);
        game.applyStatSettings();game.developer.save();this.syncValues();this.syncStandardSettings();ui.refresh();
      };
      range.addEventListener('input',()=>change(range));number.addEventListener('change',()=>change(number));
    }
    document.getElementById('developerButton').addEventListener('click',()=>this.toggle());
    this.scope.addEventListener('change',()=>this.sync());
    this.enabled.addEventListener('change',()=>{game.developer.enable(game,this.enabled.checked);this.sync();this.syncStandardSettings();ui.refresh();});
    document.getElementById('devReset').addEventListener('click',()=>{game.developer.reset();if(game.developer.enabled)game.developer.applyGlobals(game);game.applyStatSettings();game.developer.save();this.sync();this.syncStandardSettings();ui.refresh();this.message('Valeurs de développement rétablies.');});
    document.getElementById('devExport').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(game.developer.export(),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='bannieres-reglages-dev.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
    document.getElementById('devImport').addEventListener('change',async e=>{
      const file=e.target.files[0];if(!file)return;
      try{if(file.size>1000000)throw new Error('Le fichier dépasse 1 Mo.');const data=JSON.parse(await file.text()),previous=game.developer.enabled;if(!game.developer.import(data))throw new Error('Format attendu : un export de réglages du jeu, version 1.');const enabled=game.developer.enabled;game.developer.enabled=previous;game.developer.enable(game,enabled);this.sync();this.syncStandardSettings();ui.refresh();this.message('Réglages importés et appliqués.');}
      catch(error){this.message('Import impossible : '+error.message);}finally{e.target.value='';}
    });
    document.getElementById('devPause').addEventListener('click',()=>{if(game.phase==='deployment')game.start();else game.pause();ui.refresh();});
    document.getElementById('devStep').addEventListener('click',()=>{if(!game.developer.enabled||game.phase!=='paused')return;game.phase='battle';game.tick(Config.step);if(game.phase==='battle')game.phase='paused';ui.refresh();});
    document.getElementById('devHeal').addEventListener('click',()=>{if(!game.developer.enabled)return;for(const entity of [...game.units,...game.castles])if(entity.alive){entity.hp=entity.maxHp;if(entity instanceof Unit)entity.stamina=game.unitStat(entity,'stamina');}ui.refresh();this.message('Soldats et châteaux encore en vie soignés.');});
    document.getElementById('devDragonCharge').addEventListener('click',()=>{if(!game.developer.enabled||!['deployment','battle','paused'].includes(game.phase))return;game.dragonHeart.alive=false;game.dragon.bind();game.dragonBond='ready';ui.refresh();this.message('Pacte prêt : charge de développement accordée.');});
    this.sync();
  }
  message(text){document.getElementById('devFeedback').textContent=text;}
  toggle(){if(this.dialog.open)this.dialog.close();else{if(this.ui.dialogs.some(d=>d.open))return;this.sync();this.dialog.showModal();}}
  syncValues(){for(const [key,{range,number}]of this.fields){const value=this.game.developer.values[key];range.value=value;number.value=Number(value.toFixed(3));}}
  sync(){this.enabled.checked=this.game.developer.enabled;document.getElementById('devFieldset').disabled=!this.game.developer.enabled;this.syncValues();for(const {row,spec}of this.fields.values())row.hidden=spec.group!==this.scope.value;this.refreshStatus();}
  syncStandardSettings(){for(const [key,{input,output}]of Object.entries(this.ui.inputs)){input.value=this.game.settings[key];output.textContent='×'+this.game.settings[key].toFixed(2);}}
  refreshStatus(){
    const g=this.game;document.getElementById('developerButton').classList.toggle('active',g.developer.enabled);
    document.getElementById('devModeBadge').textContent=g.developer.enabled?'MODIFICATEURS ACTIFS':'VALEURS NORMALES';
    document.getElementById('devLiveStatus').textContent=({deployment:'Déploiement',battle:'Bataille en cours',paused:'Simulation en pause',victory:'Victoire',defeat:'Défaite'})[g.phase]+' · '+g.time.toFixed(1)+' s';
    document.getElementById('devPause').textContent=g.phase==='deployment'?'Lancer la simulation':g.phase==='paused'?'Reprendre':'Pause';document.getElementById('devPause').disabled=!['deployment','battle','paused'].includes(g.phase);
    document.getElementById('devStep').disabled=!g.developer.enabled||g.phase!=='paused';
    document.getElementById('devHeal').disabled=!g.developer.enabled;document.getElementById('devDragonCharge').disabled=!g.developer.enabled||!['deployment','battle','paused'].includes(g.phase);
  }
}
