"use strict";
const Config = Object.freeze({
  world: { width: 4800, height: 3300 }, step: 1 / 60, maxArmy: 100,
  dragon: { sight:560,pickupRadius:28,wildRadius:82,fireRadius:240,wildDamage:58,fireDamage:260,speed:96,force:110,chance:.65,cooldown:5,wildCastTime:.7,castTime:1.1,wildSpeed:430,fireSpeed:720,wingRate:1 },
  castle: { hp:12000, damage:35, range:380, cooldown:1.4, armor:.18, radius:110 },
  drakes: {ocean:{name:'Drake des marées',color:'#75d7d0'},mountain:{name:'Drake des montagnes',color:'#e1bc7c'},cloud:{name:'Drake des brumes',color:'#cce5d7'},frost:{name:'Drake de givre',color:'#9bdfff'}},
  units: {
    commander: { name: 'Commandant', hp: 600, damage: 26, speed: 118, range: 42, cooldown: 0.8, armor: 0.23, cost: 0, sight: 540, stamina: 150, color: '#edc96b', strong: 'mage', weak: 'cavalry', description: 'Aura : récupération d’endurance à proximité. Sa chute laisse le commandement aux survivants ; protégez votre château.' },
    infantry: { name: 'Fantassin', hp: 170, damage: 20, speed: 81, range: 30, cooldown: 0.9, armor: 0.32, cost: 20, sight: 370, stamina: 110, color: '#80bfb0', strong: 'cavalry', weak: 'mage', description: 'Bouclier et piques : +45 % contre la cavalerie. Lent et vulnérable aux sorts.' },
    archer: { name: 'Archer', hp: 80, damage: 23, speed: 94, range: 290, cooldown: 1.4, armor: 0.06, cost: 25, sight: 490, stamina: 95, color: '#c5d58c', strong: 'mage', weak: 'cavalry', description: 'Tir à distance : +45 % contre les mages. Fragile au contact ; le vent dévie les flèches.' },
    mage: { name: 'Mage', hp: 72, damage: 34, speed: 75, range: 230, cooldown: 2.1, armor: 0, cost: 35, sight: 430, stamina: 85, color: '#b5a1eb', strong: 'infantry', weak: 'archer', description: 'Sort de zone ignorant l’armure : +45 % contre les fantassins. Faible défense.' },
    cavalry: { name: 'Cavalier', hp: 220, damage: 29, speed: 151, range: 40, cooldown: 1.05, armor: 0.18, cost: 40, sight: 470, stamina: 135, color: '#e0ab78', strong: 'archer', weak: 'infantry', description: 'Charge après une course : dégâts ×1,6. Rapide, mais contré par les piquiers.' }
  },
  weather: {
    cloudy: { name: 'Nuageux', icon: '☁', speed: 1, sight: 1, accuracy: 1, fatigue: 1, grip: 1, description: 'Conditions normales : aucun malus.' },
    rain: { name: 'Pluie', icon: '☂', speed: 0.72, sight: 0.9, accuracy: 0.94, fatigue: 1.1, grip: 1, description: 'Sol boueux : vitesse −28 %, visibilité −10 %.' },
    fog: { name: 'Brouillard', icon: '≋', speed: 1, sight: 0.43, accuracy: 1, fatigue: 1, grip: 1, description: 'Visibilité −57 %. Les ennemis hors de vue disparaissent.' },
    wind: { name: 'Vent', icon: '〰', speed: 1, sight: 1, accuracy: 0.55, fatigue: 1, grip: 1, description: 'Précision des projectiles : 55 %. Anticipez les tirs.' },
    snow: { name: 'Neige', icon: '❄', speed: 0.86, sight: 0.85, accuracy: 0.9, fatigue: 1.15, grip: 0.28, description: 'Adhérence 28 % : freinage et virages glissants.' },
    sun: { name: 'Soleil', icon: '☀', speed: 1, sight: 1.1, accuracy: 1, fatigue: 2.6, grip: 1, description: 'Épuisement ×2,6. Restez près du commandant pour récupérer.' }
  },
  difficulties: {
    adaptive: { name:'Défi adaptatif',hp:1.12,damage:1.08,think:.16,tactical:2,label:'Défense des accès · contres de formation · contre-attaque' },
    recruit: { name: 'Recrue', hp: 0.78, damage: 0.72, think: 0.8, tactical: 0, label: 'Cible proche · seek · réaction lente' },
    tactician: { name: 'Tacticien', hp: 1, damage: 1, think: 0.38, tactical: 1, label: 'Contres · pursuit · retraite des tireurs' },
    strategist: { name: 'Stratège', hp: 1.24, damage: 1.18, think: 0.16, tactical: 2, label: 'Interception · flancs · abris · priorités' }
  }
});
