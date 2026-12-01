"use strict";
class ModeHelp {
  constructor(menu,duel){
    this.menu=menu;this.duel=duel;this.dialog=document.getElementById('modeHelpDialog');
    const entries={
      play:['Bataille tactique','Conquérez le château adverse tout en protégeant le vôtre.',[
        ['Préparer','Ouvrez Armée pour recruter. Cliquez ou glissez vos troupes dans la zone alliée, puis choisissez une formation.'],
        ['Commander','Lancez la bataille. Cliquez une troupe puis le sol pour la déplacer, ou un ennemi pour le poursuivre et attaquer. Sans sélection, vous dirigez le commandant.'],
        ['Combattre','Charger lance l’assaut de toute l’armée. E active ou arrête la charge ; Maj+R rassemble les rangs. Espace lance ou met en pause.'],
        ['Sur téléphone','Touchez une troupe, puis sa destination. Glissez le sol pour déplacer la caméra et pincez pour zoomer.']]],
      simulation:['Simulation IA','Observez des essais et conservez les cerveaux les plus efficaces.',[
        ['Lancer','Dans Session, démarrez une nouvelle série : les candidats jouent réellement sur le terrain. Espace met en pause ; Pas unique avance une étape.'],
        ['Régler','Dans Réglages, choisissez le niveau, la population, la durée, la vitesse et le taux de mutation avant de lancer une série.'],
        ['Observer et réutiliser','Cerveau affiche le réseau et le classement. Utiliser le meilleur en partie transfère le meilleur résultat disponible.'],
        ['Naviguer','Glissez pour explorer, utilisez la molette ou les boutons + / − pour zoomer. Vue d’ensemble recadre la carte. Quitter retrouve votre partie.']]],
      editor:['Créer un niveau','Dessinez une carte, placez les armées et testez vos propres règles.',[
        ['Dessiner','Dans Carte, choisissez un outil puis cliquez ou glissez sur la carte pour placer murs, eau, ponts, points et châteaux.'],
        ['Configurer','Armées et règles permet de choisir les troupes et l’ambiance. Variables contient les réglages de combat et de déplacement.'],
        ['Conserver','Nouveau niveau / Fichiers regroupe les commandes de sauvegarde, d’import et d’export JSON.'],
        ['Essayer','Lancez l’entraînement sur votre carte ou testez le cerveau sans mutation. Le champion standard et votre partie restent disponibles.']]],
      duel:['Duel 3D','Choisissez votre commandant et affrontez Varkhan à l’épée.',[
        ['Manuel','Choisissez Manuel puis Commencer. ZQSD, WASD ou flèches déplacent votre héros ; J ou clic gauche frappe ; K lance un coup lourd. J → J → J enchaîne trois coups.'],
        ['Se défendre','Maintenez Maj ou le clic droit pour lever le bouclier. Une garde au dernier instant pare les coups légers. Espace esquive ; K brise la garde.'],
        ['Compétences','1, 2 et 3 consomment 30, 45 et 100 mana, gagnée au combat. Sur téléphone, utilisez les boutons et le pavé de déplacement.'],
        ['Auto / Simulation IA','Auto pilote les deux chefs pour un duel. Simulation IA enchaîne les duels et autorise ×1, ×2 ou ×4. Le boss devient plus fort à chaque duel. P met en pause ; Menu permet de sortir.']]],
      auto:['Commandement automatique','Laissez le cerveau neuronal commander votre armée tactique.',[
        ['Activer','Dans le panneau IA, activez le mode auto : il choisit les formations, les cibles et les déplacements.'],
        ['Entraîner','IA et simulations ouvre le laboratoire pour entraîner, valider, importer ou exporter un cerveau. Simulation IA permet de regarder les essais.'],
        ['Reprendre la main','Désactivez Auto ou donnez un ordre sur le terrain pour reprendre le commandement manuel.']]]
    };this.entries=entries;
    const placements=[['homePlay','play'],['homeDuel','duel'],['homeSimulation','simulation'],['homeEditor','editor'],['battleTab','play'],['duelTab','duel'],['simulationTab','simulation'],['autoToggle','auto']];
    for(const [id,key]of placements){const target=document.getElementById(id);if(target.closest('.topbar nav')){target.after(this.button(key));continue;}const wrap=document.createElement('span');wrap.className='mode-entry';target.before(wrap);wrap.append(target,this.button(key));}
    document.querySelector('.mission-plaque').prepend(this.button('play'));
    document.querySelector('.duel-header h1').append(this.button('duel'));
    document.querySelector('#simulationSidebar>.eyebrow').append(this.button('simulation'));
    document.querySelector('#scenarioDialog .dialog-heading h2').append(this.button('editor'));
    document.getElementById('duelModeSelect').after(this.button('duel'));
  }
  button(key){const b=document.createElement('button');b.type='button';b.className='mode-help-button';b.dataset.modeHelp=key;b.textContent='?';b.title='Comment utiliser : '+this.entries[key][0];b.setAttribute('aria-label',b.title);b.setAttribute('aria-haspopup','dialog');b.addEventListener('click',e=>{e.stopPropagation();this.open(key);});b.addEventListener('keydown',e=>{if(['Space','Enter'].includes(e.code))e.stopPropagation();});return b;}
  open(key){
    const [title,intro,steps]=this.entries[key];document.getElementById('modeHelpTitle').textContent=title;document.getElementById('modeHelpIntro').textContent=intro;
    const content=document.getElementById('modeHelpSteps');content.replaceChildren();for(const [heading,text]of steps){const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=heading;dd.textContent=text;row.append(dt,dd);content.append(row);}
    this.menu.input.keys.clear();this.menu.input.drag=null;this.duel.keys.clear();this.duel.guard=false;
    if(!this.dialog.open)this.dialog.showModal();
  }
}
