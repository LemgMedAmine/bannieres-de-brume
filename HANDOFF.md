# Passation — Bannières de Brume

Dernière mise à jour : **25 novembre 2026**. Projet local : `C:/Users/YOUNESS/Desktop/Projet_BUFFA`.

**État actuel :** cinq cartes de 4 800 × 3 300, 100 soldats par camp, victoire par destruction du château, drakes élémentaires, DEV/F2, mode auto neuronal et laboratoire de neuroévolution. Les sections datées ci-dessous retracent les livraisons ; les dernières remplacent les anciennes règles. Voir la dernière section pour le Worker, le cerveau fourni et les validations actuelles.

## [DONE] Résultat livré

Jeu tactique solo jouable dans le navigateur, interface française et rendu illustré lissé en vue oblique 2.5D. **Le pixel art initial a été remplacé à la demande de l’utilisateur.** Le dossier initial contenait uniquement `PRINCIPES_DE_CODE.md`, conservé intégralement ; les fichiers externes qu’il cite (AGENTS, anciens sketches, architecture antérieure) n’étaient pas présents. Le projet a donc été construit de manière autonome, sans bundler, en p5.js 1.11.11 fourni localement.

Lancement Windows : **double-cliquer `LANCER_JEU.bat`**, ou `python scripts/serve.py`, puis ouvrir http://127.0.0.1:8765/. Python est nécessaire au serveur ; aucune dépendance Python tierce n’est nécessaire pour jouer. Le serveur reste dans la fenêtre jusqu’à Ctrl+C. Depuis l’intégration des images PNG, privilégier ce serveur : l’ouverture directe de `index.html` peut bloquer `loadImage()` selon le navigateur.

## [DONE] Périmètre fonctionnel

| Demande | Implémentation |
| --- | --- |
| Chef et quatre types de troupes | Commandant, fantassin, archer, mage, cavalier ; PV, vitesse, dégâts, cadence, armure, vision, endurance et coût distincts dans `src/config.js` |
| Avantages et désavantages | Contres ×1,45, armure, dégâts magiques de zone, charge, fragilité des tireurs, endurance et aura ; Codex intégré |
| Quatre niveaux différents | Données conçues à la main dans `src/levels.js`, objectifs distincts, rivière à deux passages, crêtes décalées, abbaye à quatre entrées, col en S |
| Grande carte et obstacles | 3 200 × 2 200 ; eau et murs bloquants, arbres et rochers solides, navigation A* et évitement anticipé |
| Six météos | Pluie : vitesse ; brouillard : détection/rendu ; vent : dispersion ; neige : faible adhérence ; nuageux : normal ; soleil : fatigue accrue |
| Caméras libre et verrouillée | Bouton et C ; flèches et bouton central en libre ; suivi doux du commandant ; zoom, recentrage et minicarte cliquable |
| Placement libre dans son camp | Sélection individuelle ou rectangulaire, Maj multisélection, clic droit ou bouton Déplacer ; validation de chaque destination du groupe |
| Choix et augmentation des troupes | +/− avant chaque bataille ; budget et limites ; composition conservée entre niveaux pendant la session ; prime permanente à la première victoire |
| Formations générales ou par classe | Ligne, coin, colonne, cercle, espacement, orientation ; positions individuelles modifiables par glissement dans l’éditeur |
| Trois difficultés algorithmiques | Cible proche/seek ; contres/prédiction/repli ; vulnérabilités/flancs/abris ; PV et dégâts ennemis modulés |
| Curseurs de données | Vitesse, dégâts, PV, vision, force, séparation, cohésion, fatigue et temps de simulation ; application aux unités actuelles et futures |
| Mode debug | D bref ou case synchronisée ; vecteurs, rayons, chemins, cellules bloquées, états, FPS, vérifications et export JSON |
| Vérification avant l’étape suivante | Journal `TASKS.md`, étapes successives validées par tests Chrome et audit structurel |

Les niveaux sont accessibles dès le départ. Le recrutement ferme pendant le combat. Les réglages et formations restent modifiables ; les ordres de marche peuvent être donnés pendant la pause. La mort du commandant entraîne la défaite dans chaque mission.

## [DONE] Respect des principes du Markdown

| Principe | Réalisation / vérification |
| --- | --- |
| Une classe par fichier, noms cohérents | Audit `scripts/audit.py`, 21 fichiers applicatifs vérifiés, y compris les deux fichiers de constantes sans classe |
| Modèle commun Vehicle | `Unit`, `Obstacle`, `Projectile`, `Particle`, `WeatherParticle` et `Camera` héritent de `Vehicle`. Les autres classes sont des services de simulation, données ou rendu, sans corps physique indépendant |
| Sélection → steering → locomotion | `Unit.decide()` → `applyBehaviors()` → `applyForce()` → `update()` → `show()` |
| Forces p5.Vector bornées et sans application interne | Méthodes dans `src/vehicle.js` ; tests avec le vrai p5.Vector, cas nuls et masse non unitaire |
| Une seule intégration | Trois boucles de décision, combinaison et intégration dans `Game.tick()` ; vérification des compteurs par entité et par pas |
| Masse, limite de vitesse, acc remise à zéro | `Vehicle.applyForce()` divise par la masse ; `update()` limite la vitesse et remet `acc` à zéro |
| Stabilité temporelle | Pas fixe 1/60 s, délai réel plafonné, rattrapage borné à neuf pas par frame, durées de combat en secondes de simulation |
| Stabilité numérique | Vecteurs nuls, dénominateurs protégés, prédiction bornée, cap maintenu à l’arrêt et contrôle des valeurs finies |
| Rendu isolé | `Vehicle.show()` utilise push/pop ; les opérations Canvas natives sont entourées de save/restore |
| Cycle p5 | `preload()` sans ressource distante ; création du canvas, atlas, textures, entités et cache DOM dans `setup()` ; simulation/rendu dans `draw()` |
| Optimisation du voisinage | Grille spatiale, distances au carré, tableaux de résultats réutilisés, décisions espacées selon la difficulté |
| Ressources réutilisées et effets bornés | Terrain, atlas, murs et marqueurs précalculés ; pool météo fixe de 320 particules au maximum ; 180 effets et 400 projectiles maximum |
| Paramètres cohérents | Réglages lus depuis l’état partagé ; events de curseurs ; PV ajustés en conservant leur ratio ; météo recalculée depuis les valeurs de base sans cumul |
| Debug et focus | `Vehicle.debug=false` au départ ; case/D synchronisés ; champs et dialogues protégés ; D maintenu réservé à la marche |
| Documentation et vérifications | README, TASKS, HANDOFF, rapports JSON et captures dans `artifacts/` |

Les principes du guide spécifiques aux anciens serpents, à TensorFlow et à Web Audio ne s’appliquent pas à ce jeu : il ne contient ni serpent, ni TensorFlow, ni son. Le modèle neuronal ajouté ultérieurement utilise un calcul local sans bibliothèque et conserve les règles de simulation du guide. Aucun ancien sketch n’a été modifié. Le script historique `scripts/update-readme.sh` n’existait pas dans ce dossier ; le README a été créé directement.

Le catalogue de steering est disponible dans le laboratoire : Seek, Flee, Arrival, Pursuit, Evasion, Offset Pursuit, Wander à angle persistant, Obstacle Avoidance, Path Following avec projection sur segments, Wall Following, Boundaries, Flow Field, Unaligned Collision Avoidance, Separation, Cohesion, Alignment, Flocking, Leader Following, Interpose, Shadow, Docking, Hide, Explore/Forage. Somme pondérée et priorité sont utilisées en combat ; prioritized dithering est également inspectable dans le laboratoire. Les modes de laboratoire conservent les évitements pour respecter les obstacles. L’IA de bataille choisit un sous-ensemble pertinent selon son état et sa difficulté.

## [DONE] Vérifications réellement effectuées

1. **Socle : 6 tests réussis** avant le terrain et les unités.
2. **Terrain/combat : 11 tests réussis** avant le raccordement de l’interface ; 1 200 pas de simulation sur chacune des quatre cartes.
3. **Interface : 15 tests de simulation et 21 contrôles d’interface réussis** avant la vérification finale ; captures inspectées.
4. **Validation finale : 16 tests de simulation + 33 contrôles d’interface + 24 contrôles structurels réussis**, aucune erreur JavaScript ; scripts Python compilés avec `py_compile`.

Tests complémentaires finaux : traversée physique effective de 120 secondes simulées sur chaque carte, sans téléportation ; combats au contact et à distance aux trois difficultés ; morts et projectiles ; conditions de victoire et défaite ; maintien d’objectif contesté ; prime non répétable ; ratio de santé sous changement de curseur ; placement réel au clic droit ; glissement d’emplacement de formation ; contrôle direct du commandant ; D bref et maintenu ; caméra et zoom ; pause ; sauvegarde relue après rechargement.

Les conditions de victoire sont aussi testées en mettant la simulation dans les états attendus. Cela valide leur déclenchement et les primes ; ce contrôle ne remplace pas une campagne intégralement gagnée manuellement.

Rapports :

- `artifacts/core-results.json` : 16 tests physiques et de simulation.
- `artifacts/browser-results.json` : mêmes tests et 33 contrôles d’interface.
- `artifacts/audit-results.json` : 25 vérifications de structure depuis l’ajout de TerrainPainter.
- `artifacts/deployment-desktop.png`, `battle-desktop.png`, `campaign-desktop.png`, `debug-desktop.png`, `deployment-mobile.png` : captures Chrome.

Rejouer : `python scripts/audit.py` puis `python scripts/check_browser.py --ui`. Le second nécessite Playwright (installation locale : `python -m pip install --target .tools/python playwright`) et le Chrome Windows au chemin indiqué dans le script. Le test lance et arrête son serveur HTTP temporaire et ferme son navigateur. Les tests de base sont aussi accessibles sans Playwright en ouvrant `/tests/harness.html` sur le serveur du jeu.

## Limites précises et choix de conception

- Node.js n’est pas installé : `node --check` n’a pas été exécuté. Chrome a compilé et exécuté tous les scripts applicatifs ; les tests ne reposent pas uniquement sur une vérification syntaxique.
- Vérification navigateur réalisée dans Chrome ; Firefox et Safari n’ont pas été testés. Les captures bureau et mobile ont été inspectées. Les commandes complètes restent conçues pour souris/clavier, sans manette ni commandes tactiles dédiées.
- Équilibrage initial fonctionnel ; un long équilibrage avec de multiples parties humaines n’a pas été réalisé. Les FPS de l’atelier sont des mesures locales, sans garantie universelle.
- Le brouillard cache les ennemis hors de portée alliée et réduit leur détection ; le terrain connu reste visible. Le debug révèle volontairement les ennemis.
- Les formations sont des emplacements autour du commandant. Une classe peut avoir sa propre disposition. Les ordres individuels remplacent le suivi ; Rallier le réactive. Le terrain et la séparation peuvent déformer la géométrie pendant le passage d’un obstacle.
- La campagne sauvegarde les victoires et primes. Pas de sauvegarde d’une bataille en cours ni de synchronisation entre navigateurs. Les changements de port créent une autre origine de stockage.
- Les personnages et le décor sont des PNG générés, chargés dans `preload()`, découpés dans des atlas puis assemblés par le moteur. Les plans des cartes et les collisions restent définis dans le code. La projection oblique et le tri par profondeur constituent la 2.5D ; aucun moteur 3D n’est requis.

## Reprise technique

Pour ajuster l’équilibrage : `src/config.js`. Pour concevoir une carte : `src/levels.js`, puis vérifier ses chemins. Pour l’IA : `src/unit.js` (`decide`, `applyBehaviors`, `experimental`). Pour la physique et les comportements : `src/vehicle.js`. Pour le rendu : `src/renderer.js`, `src/spriteAtlas.js` et `src/terrainPainter.js`. Pour les contrôles : `src/input.js` et `src/userInterface.js`.

Les dépendances de test dans `.tools/` et le profil temporaire `artifacts/browser-profile/` sont exclus de l’archive de jeu. Ne pas confondre ces ressources de vérification avec les fichiers nécessaires au lancement.

## [DONE] Refonte visuelle sans pixel art — 24 novembre 2026

La demande ultérieure de l’utilisateur remplace son choix initial de pixel art. Les règles d’architecture et toutes les mécaniques de jeu restent applicables.

- `SpriteAtlas` redessiné avec courbes, silhouettes humaines, armures, capes et tissus en dégradés, arcs, boucliers et chevaux articulés. Chaque type et chaque camp possède huit poses, calculées une fois dans des surfaces de 300 × 372 pixels.
- Arbres à feuillage arrondi et ombré, troncs ramifiés, rochers à facettes et relief. Leur taille à l’écran est indépendante de la résolution de leur atlas.
- Nouveau service `TerrainPainter`, une classe par fichier : sols organiques sans tuiles répétées, chemins courbes, végétation fine, rivière nuancée, ponts en bois et lumière directionnelle. Les quatre terrains sont mis en cache.
- Murs en relief avec joints de pierre, bannières courbes, halos de capture et brouillard en dégradé sans bandes horizontales.
- Lissage Canvas activé, suppression de toutes les règles CSS `image-rendering:pixelated`, densité d’écran adaptée jusqu’à 2 et suppression de l’arrondi des positions de rendu. Les coordonnées physiques et collisions restent inchangées.
- Interface bleu ardoise, contrastes et libellés renforcés, surfaces et boutons arrondis, emblème en SVG. Conseils déplacés hors du centre du terrain. Aperçus de campagne tirés des vrais terrains.
- Validation relancée dans Chrome : **16 tests de simulation, 33 contrôles d’interface, 25 contrôles structurels réussis**, aucune erreur JavaScript. Le premier passage avait révélé un appel Canvas incomplet dans l’arc de capture ; corrigé avant la validation réussie. Captures bureau et campagne inspectées après correction.
- README, passation et archive ZIP actualisés. Pour un jeu déjà ouvert, recharger avec **Ctrl+F5**.

Le rendu est illustré et lissé, sans moteur 3D ni ressources distantes. La refonte n’ajoute pas de dépendance et ne modifie ni les sauvegardes, ni l’IA, ni l’équilibrage.

## [DONE] Sprites générés détaillés — 24 novembre 2026

La demande suivante rejette les personnages dessinés par code comme trop simples. Cinq vraies planches ont été produites avec le skill imagegen et l’outil intégré `image_gen.imagegen`, sur fond transparent. Les originaux restent dans le répertoire de génération ; tous les fichiers consommés par le jeu sont copiés dans le projet.

Fichiers : `assets/sprites/commander.png`, `infantry.png`, `archer.png`, `mage.png`, `cavalry.png`. Chaque image mesure **1 774 × 887 px**, en RGBA, avec **huit poses dans une grille 4 × 2**. Les prompts complets et l’asset de référence sont décrits dans `assets/sprites/prompts.json`. Le commandant sert de référence de style et de caméra pour les quatre autres types.

Le rendu représente des adultes médiévaux aux proportions réalistes : acier gravé et cotte de mailles, cuir, textiles et capes détaillés, arc et carquois, mage au bâton et cavalier monté. Les feuilles source restent intactes. L’intégration ne génère plus les personnages avec des formes géométriques.

- `preload()` charge les cinq PNG locaux. Un message explicite demande d’utiliser le lanceur et de conserver `assets/sprites/` si une image manque ; aucune substitution silencieuse par les anciens personnages.
- `SpriteAtlas.build()` découpe les huit poses sans arrondir les cellules fractionnaires. L’échelle et l’ancrage restent communs aux huit poses. Les 80 surfaces d’atlas sont calculées une fois (cinq classes × huit poses × deux camps).
- Les ennemis reçoivent une légère teinte chaude et un anneau rouge ; les alliés un anneau bleu, la sélection un anneau or. L’image détaillée de base est conservée. Le cavalier est affiché plus grand qu’un fantassin.
- Images utilisées sur la carte, dans le recrutement et dans le Codex, dont les aperçus ont été agrandis. Huit poses de marche utilisées en mouvement ; pose fixe à l’arrêt. Il s’agit de cycles de marche, sans prétendre à des planches d’attaque ou de mort.
- Validation Chrome : **16 tests de simulation, 37 contrôles d’interface, 30 contrôles structurels réussis**, aucune erreur JavaScript. Tests supplémentaires sur le chargement des cinq PNG, leur alpha, la présence de 80 images et la différence des huit poses pour chaque classe.
- `artifacts/generated-sprites-preview.png` et la capture de déploiement ont été inspectés : silhouettes et équipements lisibles, transparence correcte, absence de fond opaque. Les captures et rapports existants ont été actualisés.
- L’archive inclut récursivement `assets/` et vérifie explicitement la présence des cinq PNG. README, TASKS et notices actualisés.

Recharger le jeu avec **Ctrl+F5**. Aucun changement de physique, d’IA, de budget ou de sauvegarde.

## [DONE] Décors générés et vraies poses immobiles — 24 novembre 2026

Demande suivante : améliorer les cartes et ajouter des sprites où les unités sont immobiles. Trois nouvelles ressources ont été générées avec le skill imagegen et l’outil intégré `image_gen.imagegen`, puis copiées dans le projet :

- `assets/environment/materials.png`, 1 536 × 1 024 px : atlas 3 × 2 d’herbe, terre d’ocre, pavés moussus, neige, eau et route en terre. Surface opaque prévue pour le sol.
- `assets/environment/props.png`, 1 536 × 1 024 px RGBA : chêne, pin, granite, grès, ruine et pin enneigé sur fond transparent.
- `assets/sprites/idle.png`, 2 172 × 724 px RGBA : une pose de garde par classe, pieds posés au sol ; cavalier monté sur un cheval au repos. Les cinq planches de marche ont servi de références d’identité et d’équipement.

Les prompts exacts, le mode intégré, les références et la transparence demandée sont enregistrés dans `assets/environment/prompts.json`. Les originaux de génération sont conservés ; le jeu et l’archive utilisent uniquement les copies locales.

`SpriteAtlas` conserve les 80 poses de marche et ajoute dix images de repos. Les séparations de la planche de repos sont détectées dans les espaces transparents, car la génération ne respecte pas parfaitement cinq cellules égales ; les silhouettes sont ensuite recadrées et ancrées au même niveau du sol. Les six éléments de décor sont préparés une fois. Aucun retour aux personnages géométriques précédents.

`Renderer.poseFor(unit)` retourne `idle` pendant le déploiement, la pause, après la bataille ou sous 8 px/s. Au-delà, pendant la bataille, il retourne `walk`. Le repos est une vraie image dédiée, et non une image de marche figée avec la jambe levée. Recrutement, Codex et aperçu utilisent aussi le repos.

`TerrainPainter` assemble les matériaux générés selon la géométrie des quatre niveaux. Textures en miroir pour raccorder les bords ; cour de l’abbaye en pavés ; chemins et eau conservés sur leurs emplacements ; ponts en pierre texturée ; bois avec ombres. `Renderer` utilise les éléments générés pour les arbres, rochers et ruines, et prépare des crêtes rocheuses irrégulières pour l’ocre et la neige. Les cadres plats des barrières rocheuses ont été retirés. Terrains, matériaux et crêtes sont mis en cache ; les transitions de poses n’allouent pas d’image dans draw().

Les ressources de décor sont des textures répétées et des éléments assemblés, pas quatre fonds conceptuels indépendants. La géométrie, les passages jouables, les objectifs, le steering, les collisions, la difficulté et les sauvegardes restent inchangés.

Validation finale : **16 tests de simulation, 46 contrôles d’interface et 33 contrôles structurels réussis**, aucune erreur JavaScript. Contrôles supplémentaires sur les dix repos, leur différence avec la marche, les transitions selon la vitesse, le repos au déploiement/en pause, les atlas du décor et le rendu des quatre niveaux. Les captures de déploiement, poses, ocre, abbaye et neige ont été inspectées ; les crêtes d’ocre/neige ont été revues puis contrôlées une seconde fois.

Captures : `artifacts/map-ford.png`, `map-teeth.png`, `map-abbey.png`, `map-pass.png`, `generated-sprites-preview.png`. Les scripts d’audit et d’archivage vérifient également les trois nouvelles images. Conserver tout `assets/` et recharger avec **Ctrl+F5**.

## [DONE] Météo visuelle et fluidité — 24 novembre 2026

La demande porte sur les effets météo et des animations jugées lentes et saccadées. Les sprites générés restent identiques ; les nouveaux effets sont des tracés et surfaces Canvas précalculées, sans ressource distante.

### Météo et contrôles

Nouveau service `WeatherRenderer` dans `src/weatherRenderer.js`, chargé après `WeatherParticle` et avant `Renderer`. Pool fixe de **320 WeatherParticle**, toutes sous-classes de Vehicle : forces bornées, intégration unique et rendu isolé. Les précipitations sont réparties dans la vue pour conserver leur densité au zoom ; les impacts de pluie sont ancrés au terrain. Rebouclements et naissances sont des repositionnements explicites.

- Pluie : gouttes inclinées à deux profondeurs, tracés groupés, impacts circulaires au sol et teinte froide.
- Neige : flocons de plusieurs tailles, dérive oscillante, points blancs et halos.
- Brouillard : nappes translucides qui dérivent, voiles froids et textures vaporeuses précalculées.
- Vent : filets courbes, poussière et feuilles qui tournent en traversant la vue.
- Nuageux : ombres douces de nuages en déplacement.
- Soleil : lumière chaude, faisceaux diagonaux précalculés et pollen flottant.

Les effets de jeu restent dans `Weather` et `Config`. Le curseur `weatherIntensity` ne modifie que l’apparence. L’aléatoire cosmétique ne consomme plus la RNG de combat. La météo s’anime au déploiement, se fige en pause et apparaît progressivement après un changement de type.

Le réglage **Cadence des animations** (`animationSpeed`, ×1,35 au départ) reste indépendant des déplacements et des dégâts. Le cycle de chaque unité suit son allure au lieu d’utiliser `game.time × 12`. Les poses de repos restent dédiées ; la direction affichée ignore les très faibles oscillations.

Mode **Automatique** : densité d’écran plafonnée à 1,5, densité météo réduite progressivement si les frames ralentissent. **Priorité fluidité** : densité d’écran 1 et moins de particules. **Qualité maximale** : densité météo complète et densité d’écran jusqu’à 2. L’export JSON inclut qualité, temps de rendu, objets dessinés/écartés et nombre de particules.

### Optimisations

- `Vehicle.previousPos` capture l’état avant intégration. Positions et phases de marche interpolées au rendu avec le reste de l’accumulateur ; aucune écriture dans la simulation. Le placement explicite synchronise aussi previousPos.
- A* avec tas binaire, heuristique octile et tableaux réutilisés. Conservation des routes tant que le but reste stable ; recalcul après changement de but, route manquante ou blocage. Dernier segment dirigé vers le but courant. Le contrôle manuel ne force plus un A* par frame.
- Entités et projectiles hors de la vue écartés du rendu ; leur simulation continue. Descriptions statiques réutilisées.
- Murs, marqueurs d’objectif, minicarte de base et grille debug précalculés. Versions de sprites de 75, 150 et 300 px selon le zoom. Flash d’impact par composition lumineuse, sans filtre par unité.
- Cadence cible de 60 images/s, delta réel de simulation plafonné à 100 ms et rattrapage borné à neuf pas par frame. Lissage visuel indépendant de la physique à pas fixe.

### Validation finale

**20 tests de simulation, 61 contrôles d’interface et 34 contrôles structurels réussis**, aucune erreur JavaScript. Nouveaux contrôles : snapshots physiques, file de priorité A*, conservation des routes, cadence indépendante de la physique, pureté du rendu interpolé, versions de sprites, culling, météo bornée et figée en pause, six ambiances et réglages sur un véritable contexte DPR 2. Les six captures `artifacts/weather-*.png` ont été inspectées ; neige et vent ont été renforcés puis contrôlés de nouveau.

Mesures : `python scripts/profile_game.py <étiquette>`. Même Chrome, vue de jeu 1 138 × 798, DPR 1, 57 unités ; deux pas de simulation et un rendu par échantillon, 210 échantillons par météo et par état du debug. Puis mesure de 120 images effectivement dessinées. La mesure finale a été effectuée sans tests d’interface en parallèle.

| Pluie, debug désactivé | Référence | Version finale |
| --- | ---: | ---: |
| Recherches A* dans le scénario | 330 | 57 |
| CPU moyen pour deux pas physiques | 0,571 ms | 0,359 ms |
| CPU moyen du rendu | 1,144 ms | 0,798 ms |
| Médiane des intervalles entre images | 15,1 ms | 15,1 ms |
| Percentile 95 des intervalles | 20,5 ms | 20,2 ms |

Environ **83 % de recherches en moins**, **37 % de coût CPU de simulation en moins** et **30 % de rendu en moins** dans ce scénario. La cadence observée reste comparable, cette machine étant déjà proche de la cible. Ce résultat ne prouve pas un gain universel de FPS : l’interpolation et la cadence des poses apportent aussi une amélioration perceptuelle distincte des temps CPU. Ces temps ne représentent pas tout le coût GPU asynchrone. Rapports : `artifacts/performance-before.json` et `performance-after.json`.

README, TASKS et archive actualisés. Recharger avec **Ctrl+F5** ; utiliser la roue dentée pour régler cadence, intensité et qualité.

## Déplacement au clic/toucher et placement libre — livraison suivante

Le clic gauche ou le tap sur le terrain donne désormais une destination à la sélection. Sans sélection vivante, le commandant est sélectionné automatiquement. Le clic droit et le bouton Déplacer restent disponibles. Cliquer le corps d’un sprite sélectionne l’unité ; un portrait sélectionne sa classe. Le bouton Commandant et le raccourci **0** permettent de reprendre le chef rapidement. La sélection est conservée lors des ordres sur le sol.

Avant bataille, on pose une unité ou un groupe par clic/tap ou glissement. Le glissement affiche des sprites fantômes et des cercles verts/rouges sans changer les positions physiques avant le dépôt. `Game.canPlace()` valide tout le groupe : rayons entièrement dans le camp, terrain libre et absence de chevauchement avec les autres alliés. Un dépôt invalide conserve les positions. Les déplacements de groupe gardent les écarts existants. Les nouvelles recrues sont espacées dans le camp sans déplacer les unités déjà placées ; les quatre cartes sont vérifiées.

Les troupes commencent en placement libre (`Unit.followFormation=false`) avec un ordre de maintien. Choisir un modèle, modifier son espacement/orientation ou éditer les emplacements prépare la formation sans lancer le suivi. **Activer la formation** concerne le groupe choisi ; **Former / R** active tous les groupes en conservant leurs emplacements configurés. Les unités rejoignent physiquement leurs places autour du commandant, puis suivent celui-ci. **Revenir au placement libre** désactive le suivi du groupe. Un nouvel ordre de déplacement détache uniquement les unités sélectionnées. La bataille ne lance pas implicitement le rassemblement.

`Formation.activate/release/target/scaleToCamp` gère cette séparation. Au déploiement, `Game.tick()` ne décide et n’intègre que les alliés actifs : chemins A*, arrival, séparation et évitements ; une intégration par pas. Ennemis, PV, endurance, objectifs et chronomètre restent figés. Aucune téléportation de rassemblement. La formation est uniformément resserrée si nécessaire pour rester dans le camp ; une échelle inférieure à 60 % refuse l’activation et affiche la marche à suivre. Les objectifs bloqués sont ajustés vers le terrain libre. En bataille, les dimensions prévues sont restaurées ; les collisions peuvent empêcher des emplacements exactement superposés de se réaliser.

Un ordre `move` conserve sa priorité sur la recherche d’ennemi et le repli automatique jusqu’à l’arrivée. Ensuite l’unité tient la position et peut attaquer à portée. La configuration d’une formation active reste modifiable pendant le déplacement. Le laboratoire de steering demeure un outil explicite pouvant remplacer la décision normale.

`Input` utilise les Pointer Events : tap pour sélectionner/ordonner, glissement d’une troupe pour placer avant bataille, glissement du sol au doigt pour explorer, pincement à deux doigts pour zoomer. À la souris, glisser le sol trace toujours un rectangle de sélection ; le bouton central déplace la caméra. Les dialogues protègent le terrain. `Camera.deploymentView()` cadre l’armée au démarrage et au changement de carte, avec un zoom adapté aux petites surfaces de jeu.

`CommandMarker extends Vehicle` fournit les confirmations vertes/rouges bornées à huit marqueurs, avec durée de vie de 0,85 seconde et rendu isolé. Les sprites marchent aussi pendant le rassemblement avant bataille ; les unités en placement libre gardent leur pose de repos. La météo et les ressources générées de la livraison précédente sont conservées.

### Vérifications de cette livraison

Commandes exécutées :

```powershell
python scripts/check_browser.py --ui --movement
python scripts/audit.py
python scripts/package_game.py
```

Résultat : **28 tests de simulation, 61 contrôles d’interface, 25 contrôles souris/tactiles et 35 contrôles structurels réussis**, aucune erreur JavaScript. Les nouveaux tests `tests/movementTests.js` vérifient le placement sur les quatre terrains, l’activation différée, les déplacements sans téléportation, l’intégration unique, le camp, les statistiques figées, les groupes indépendants, le refus des placements invalides, la priorité du mouvement et une formation personnalisée suivant le commandant.

`scripts/movement_checks.py` déclenche de vrais événements souris et tactiles Chromium : clic/tap, clic du corps, glisser-déposer, prévisualisation, caméra au doigt, pincement, activation tactile et marche en bataille. Contexte tactile à 769 × 1 250 puis 390 × 844 ; contrôle du cadrage et du débordement horizontal. Ces essais sur Chromium émulé ne remplacent pas une validation matérielle Android/iOS.

Rapports : `artifacts/core-results.json`, `browser-results.json`, `movement-results.json`, `audit-results.json`. Captures inspectées : `placement-preview.png`, `formation-assembling.png`, `formation-ready.png`, `formation-touch.png`, `placement-small-touch.png`. README, TASKS et `Bannieres_de_Brume.zip` actualisés. Les anciens rapports de performance décrivent l’étape météo précédente, avant les nouvelles règles de placement/activation ; aucune nouvelle promesse de FPS n’en est déduite.

Pour essayer : recharger **Ctrl+F5**, sélectionner une troupe ou un portrait, cliquer/toucher le sol dans le camp, choisir un modèle puis **Activer la formation**. Lancer la bataille et cliquer/toucher une destination pour marcher.

## Commandes de combat, grandes cartes et caméra — 25 novembre 2026

Cette section décrit la livraison actuelle et remplace les dimensions et limites de caméra des sections précédentes.

### Commandes contextuelles

En bataille : **sol = déplacement**, **ennemi visible = poursuite puis attaque automatique à portée**. Clic gauche, clic droit et tap sont pris en charge. La sélection est conservée ; sans sélection alliée vivante, le chef reçoit l’ordre. Le survol d’un ennemi utilise un curseur de visée ; la cible choisie porte un cercle rouge, sa barre de PV et le libellé CIBLE. Les impacts de mêlée affichent un trait de frappe et des étincelles ; les tirs et sorts conservent leurs projectiles physiques.

`Input.hitUnit(p,team)` distingue alliés et ennemis visibles. `Input.issue()` route vers `Game.command()` ou `Game.attackCommand()`. Un clic sur un ennemi ne se transforme plus en ordre de marche vers ses pieds. Le dépôt et les rectangles de sélection restent réservés aux alliés. Les glissements tactiles sur le terrain restent des gestes de caméra.

`Game.attackCommand()` crée un ordre `attack` avec `targetId` et dernière position connue. `Unit.decide()` garde cette cible prioritaire sur les recherches automatiques ; la poursuite utilise le chemin, les évitements et le steering existants. L’unité attaque à portée avec les vrais dégâts et la cadence de sa classe. Les tireurs ne s’avancent pas au contact. La mort termine la poursuite ; la perte de visibilité mène uniquement à la dernière position connue, puis au maintien de position. Les ordres explicites peuvent être donnés en pause, mais la simulation attend la reprise.

Un nouveau clic sur un ennemi change immédiatement de cible ; un clic sur le sol remplace l’attaque par une marche ; H tient la position. Une commande explicite retire seulement ses destinataires de la formation. Une attaque ou marche explicite retire aussi le remplacement expérimental du laboratoire pour que celui-ci n’ignore pas l’ordre du joueur. L’activation de formation remplace l’attaque comme les autres ordres. Le combat reste impossible pendant le déploiement.

### Surface et caméra

`Config.world` vaut désormais **4 800 × 3 300**, contre 3 200 × 2 200 auparavant : +50 % sur chaque axe, surface multipliée par **2,25**. Les quatre plans de `Levels` sont transformés à l’échelle 1,5 : départs, camps, eau, passages, murs, rochers, centres des bosquets et objectifs. Les rôles des cartes restent distincts et les chemins conservent leurs passages. Les espacements entre soldats, leurs vitesses et leurs portées ne sont pas agrandis artificiellement.

`TerrainPainter` produit des terrains de **4 800 × 2 046 px** en projection 0,62. Les routes et la cour de l’abbaye suivent l’échelle des plans. Le rendu utilise les dimensions effectives de la carte pour les limites, la grille debug, les aperçus et les deux sens de projection de minicarte. Le laboratoire Explore utilise également toute la nouvelle surface. Les terrains restent précalculés et réutilisés ; leur taille mémoire est supérieure à celle de l’ancienne livraison.

L’ancienne caméra limitait seulement son centre à des constantes et pouvait donc regarder largement hors carte. `Camera.constrain()` borne maintenant **tout le rectangle visible**. Le zoom minimum dépend de la largeur et de la hauteur de la fenêtre : `max(0.35,(largeur+1)/largeurMonde,(hauteur+1)/(hauteurMonde*0.62))`. Le pixel de marge évite les fentes de bord dues à l’arrondi. La caméra applique cette contrainte après intégration, zoom, pincement, glissement, recentrage et redimensionnement. Le clic de minicarte utilise le même recentrage borné.

Le cadrage initial peut monter à 105 % sur ordinateur. La caméra libre se déplace avec les flèches, le bouton central, le glissement tactile ou la souris dans les 18 px du bord de la surface de jeu. Le mouvement aux bords utilise une vitesse visuelle cible de 1 050 px/s avec accélération et freinage ; il reste soumis aux bornes et à la vitesse physique maximale. Les panneaux et gestes de sélection ne lancent pas ce défilement. Le verrouillage ignore les bords et suit le chef ; près d’une limite, le chef reste dans le champ sans imposer son centrage exact au prix d’une zone vide.

L’aide du jeu et le README décrivent ces commandes. L’export debug inclut maintenant dimensions du monde, position/zoom/zoom minimum/verrouillage/viewport de caméra, ordre et suivi de formation de chaque unité.

### Vérifications de cette livraison

```powershell
python scripts/check_browser.py --combat-camera --movement --ui
python scripts/audit.py
python scripts/package_game.py
```

**38 tests de simulation, 61 contrôles d’interface, 25 contrôles de placement souris/tactiles, 35 contrôles de combat/caméra et 35 contrôles structurels réussis**, aucune erreur JavaScript. Un dernier passage `--ui` vérifie aussi l’aide et la compilation du nouvel export debug.

`tests/combatCameraTests.js` vérifie des pertes de PV réelles pour les cinq classes, le tir sans déplacement vers le contact, la priorité de cible, le changement d’ordre, la mort, la visibilité partagée et les bornes projetées à cinq formats et cinq zooms. Les traversées physiques des quatre cartes agrandies et les tests de placement/formation existants passent encore.

`scripts/combat_camera_checks.py` déclenche les clics gauche/droit, le tap et les gestes dans Chromium : poursuite, dégâts, tir, changement de cible, annulation, attaque de groupe et exploration aux bords. Il vérifie aussi les 16 coins des quatre cartes au zoom minimum et les redimensionnements 769 × 1 536, 390 × 844 et 1 536 × 769. Les tests tactiles sont émulés dans Chromium ; Android/iOS matériels ne sont pas couverts.

Rapports : `artifacts/core-results.json`, `browser-results.json`, `movement-results.json`, **`combat-camera-results.json`** et `audit-results.json`. Captures : `attack-pursuit.png`, `attack-melee.png`, `attack-ranged.png`, `attack-touch.png`, `camera-bounds-contact.png`, `camera-portrait-filled.png`. Captures de mêlée, de tir, de tactile et planche des coins inspectées. Les anciennes mesures de performances concernent une autre surface de carte ; elles ne sont pas présentées comme des mesures de cette livraison.

README, TASKS et archive `Bannieres_de_Brume.zip` actualisés. Essai : **Ctrl+F5**, lancer une bataille, sélectionner le commandant ou des troupes puis cliquer/toucher un ennemi visible. Cliquer le sol pour interrompre l’attaque et marcher ; C pour changer de mode de caméra.

## Bouton Charger pour toute l’armée — 25 novembre 2026

Le bouton rouge **⚔ Charger** est visible en bas, à côté de Lancer la bataille / Mettre en pause, y compris sur téléphone où son libellé reste affiché. Le raccourci est **F**. Il concerne tous les alliés vivants, chef compris, indépendamment de la sélection. Depuis le déploiement, il lance la bataille puis donne l’ordre ; en pause, il prépare l’assaut sans reprendre le temps. La sélection reste inchangée.

`Game.charge()` donne un ordre `charge` à chaque unité, désactive son suivi de formation et son comportement de laboratoire, et remet ses chemins et décisions en attente de recalcul. Sans adversaire visible localement, les unités avancent vers le camp adverse connu, avec des buts légèrement espacés et libres d’obstacles. Elles n’utilisent pas la position cachée des ennemis. La décision normale acquiert ensuite les adversaires rencontrés : poursuite, attaques à portée et repli des tireurs au contact. Chaque unité peut combattre sa propre cible. Après la perte d’une cible, l’assaut continue. Les mouvements passent toujours par A*, les forces et l’intégration physique.

Un nouvel ordre individuel ne remplace la charge que pour ses destinataires. Tout sélectionner puis Tenir arrête l’ensemble ; Former rappelle l’armée. La charge n’est pas une formation de déplacement et ne remplace pas les objectifs de capture des niveaux.

`index.html` regroupe Charger et le bouton de bataille dans `.battle-actions`. Le CSS conserve les deux actions côte à côte sur petit écran, sans masquer Charger comme les anciens libellés de la barre d’ordres. L’aide du jeu et le README décrivent la commande.

Validation : **41 tests de simulation, 61 contrôles d’interface, 25 de placement souris/tactiles, 42 de combat/caméra et 35 structurels réussis**, aucune erreur JavaScript. Les nouveaux tests vérifient le départ de toutes les troupes sans cible visible, l’acquisition et les dégâts de deux troupes sur deux ennemis, la charge en pause, les ordres individuels, le clic, le tap et F. Le libellé et le bouton restent dans l’écran à 769 × 1 536, 390 × 844 et 1 536 × 769. Captures `artifacts/charge-desktop.png` et `charge-mobile.png` inspectées.

Commandes exécutées : `python scripts/check_browser.py --combat-camera --movement --ui`, puis `--combat-camera` pour le raccourci F et l’aide finale ; `python scripts/audit.py` ; `python scripts/package_game.py`. Rapports JSON conservés dans `artifacts/`. README, TASKS, HANDOFF et archive actualisés. Essai direct : **Ctrl+F5**, puis cliquer le bouton rouge **Charger** en bas ou appuyer sur **F**.

## Orientation des rangs et du combat — 25 novembre 2026

Cause : l’orientation était modifiée uniquement par la vitesse horizontale. Une troupe rejoignant sa place à gauche gardait ce sens après l’arrêt, et un tireur immobile pouvait attaquer sans se retourner. Les atlas inspectés montrent des poses natives vers la droite ; le problème venait de la logique de retournement, pas d’images de repos inversées.

`Unit.updateFacing(game)` s’exécute après l’intégration et la résolution des contacts. Priorités : regarder une cible vivante en état attaque ou repli ; s’aligner sur le commandant en formation stabilisée ; conserver une garde en maintien de position ; suivre la vitesse horizontale significative pendant une marche. Les petites corrections et mouvements presque verticaux ne provoquent plus de retournements intempestifs. La formation qui marche encore vers ses places peut temporairement regarder son sens de marche ; les rangs arrêtés prennent ensuite le sens du chef. Les sprites restent les poses droite/gauche existantes, avec miroir au rendu, sans nouvelles directions dessinées.

Les alliés commencent face à droite et les ennemis face à gauche. Un placement libre et une libération de formation au déploiement alignent le regard sur le chef. Le combat peut faire regarder un ennemi sur un flanc, même si le reste du rang conserve un autre sens. Le rendu, les aperçus et les atlas restent inchangés ; les positions, chemins, dégâts et cadences ne sont pas modifiés.

Validation : `python scripts/check_browser.py --combat-camera --movement --ui`, `python scripts/audit.py`, `python scripts/package_game.py`. **46 tests de simulation, 61 contrôles d’interface, 25 de placement souris/tactiles, 47 de combat/caméra et 35 structurels réussis**, sans erreur JavaScript. Nouveaux tests : deux camps et cinq classes au départ, rassemblement réel de 35 secondes, changement de sens du chef, garde et verticalité stables, cible d’un archer immobile ou en repli, placement/libération et rendu sans mutation d’orientation. Captures `artifacts/formation-facing-right.png` et `formation-facing-left.png` inspectées. README, TASKS et archive actualisés. Recharger avec **Ctrl+F5**.

## Passage du commandant, formation dans son dos et charge E — 25 novembre 2026

`PRINCIPES_DE_CODE.md` a été relu avant cette modification. L’implémentation suit ses sections 2 et 3 : sélection d’action séparée des forces et de la locomotion, **Leader Following**, **Offset Pursuit**, **Arrival**, **Seek**, séparation, évitement prédictif des collisions et priorité aux obstacles. La source de référence est conservée sans modification. Les changements sont dans Vehicle, Unit, Formation, Game, Input, Renderer et UserInterface, avec une classe par fichier.

### Passage normal et retour derrière le chef

`Unit.updateLeaderPassage()` détecte les soldats alliés dans le couloir anticipé d’un chef en mouvement : projection longitudinale et latérale dans le repère de son cap, distance d’anticipation dépendant de sa vitesse. Il choisit un côté stable et maintient l’état d’écartement pendant un court délai après la dernière menace, pour éviter les allers-retours sur la trajectoire. `freePassageSide()` teste les côtés avec les collisions et la visibilité géométrique du terrain ; il préfère le côté libre lorsqu’un mur bloque l’autre.

`Vehicle.leaderFollowing()` utilise alors **Arrival** vers le bord latéral du couloir (`leaderClearance`) ; sinon il utilise **Offset Pursuit**, avec anticipation limitée à 0,35 s. Le suivi reprend dès que le passage est dégagé. Les chemins A* restent utilisés pour contourner le terrain, et Arrival freine à l’approche des emplacements. La séparation et l’évitement des collisions entre soldats sont conservés. Le chef n’est plus repoussé par les forces de voisinage de sa propre troupe : ce sont les soldats qui lui donnent la priorité.

La formation suit désormais `travelHeading`, le dernier cap de vitesse significatif du commandant, conservé au repos. Les offsets de l’utilisateur sont tournés dans ce repère. `Formation.rearShift()` translate le groupe entier pour que son premier rang nominal soit 90 unités derrière le chef ; les écarts internes restent ceux du plan choisi ou personnalisé. Le cercle est donc un groupe circulaire dans son dos. Les objectifs restent adaptés aux obstacles et au camp avant bataille ; le plan de l’éditeur est indiqué comme relatif. Les soldats laissés en placement libre s’écartent aussi du passage, mais reviennent à leur position libre au lieu d’activer une formation implicitement.

### Charge et touche E

**E** ou le bouton rouge bascule le mode. Première activation : `Game.charge()` lance la bataille si nécessaire et active `chargeMode`. Les soldats gardent l’assaut et ne passent pas dans l’état d’écartement / retour en formation. `Vehicle.leaderAvoidance()` projette le commandant mobile à court terme et calcule un détour tangent par **Seek** lorsqu’il menace la route du soldat. Le soldat continue vers son objectif après l’avoir dépassé. Le choix du côté tient compte des murs ; l’évitement du terrain et les limites du monde gardent leur priorité.

Deuxième appui sur E ou le bouton : `Game.toggleCharge()` désactive la charge et réactive les formations de toute l’armée. Si le chef était lui-même en charge, il tient sa position ; s’il avait reçu un déplacement manuel, il conserve cette destination et les soldats le rejoignent derrière. L’état d’écartement précédent est nettoyé dès le changement de mode. La sortie fonctionne également lorsque le chef est le seul allié restant. Former / R rappelle aussi toutes les troupes. Le raccourci F reste un alias compatible.

Les changements de mode sont possibles en pause, sans déplacer les unités. Les champs de saisie protègent E. Le bouton reste nommé Charger, son état est indiqué par `aria-pressed`, un contour lumineux, le titre et le statut de formation « Charge active · E pour reformer derrière le chef ». L’aide intégrée et le README indiquent E.

### Physique et debug

Les nouveaux comportements de Vehicle retournent des `p5.Vector` finis et limités à `maxForce`. Ils ne changent ni position, ni vitesse, ni accélération accumulée. Unit choisit l’état, combine les forces et appelle `applyForce()` ; `update()` intègre une fois par pas, puis traite les contacts du terrain. Les positions ne sont pas remplacées pour effectuer le passage ou le rassemblement. Les vecteurs et tableaux temporaires sont conservés sur les instances.

Le debug dessine le couloir anticipé du chef et indique les unités en **écartement** ou **contournement**, en plus des vecteurs et routes existants. L’export JSON inclut `chargeMode`, `passage`, `yieldTime`, `travelHeading` et `facing`. Le rendu de ces diagnostics ne modifie pas la simulation.

### Vérifications de cette livraison

```powershell
python scripts/check_browser.py --passage --combat-camera --movement --ui
python scripts/check_browser.py --passage
python scripts/audit.py
python scripts/package_game.py
```

**54 tests de simulation, 61 contrôles d’interface, 25 de placement souris/tactiles, 47 de combat/caméra, 13 de passage/E et 35 structurels réussis**, aucune erreur JavaScript. Le passage final ciblé inclut le choix du côté libre près d’un mur et les dernières transitions de mode.

`tests/passageTests.js` vérifie la pureté et les bornes des forces, les quatre formes et quatre orientations du chef, la traversée physique des rangs, la reprise derrière lui, les distances de contact, le nombre d’intégrations, les déplacements bornés et les obstacles. Les scénarios de charge couvrent un chef immobile et un croisement avec un chef mobile, sans écartement ni rappel des troupes. La sortie en pause et le cas du chef seul sont également couverts.

`scripts/passage_checks.py` vérifie le vrai clic de déplacement à travers les rangs, les bascules clavier E et bouton, l’assaut poursuivi après contournement, la pause, le focus et les diagnostics sans mutation. Rapport dédié : `artifacts/passage-results.json`. Captures inspectées : `leader-yield.png`, `leader-yield-debug.png`, `leader-reformed.png`, `leader-charge-bypass.png`. Les rapports des autres suites restent dans `artifacts/`.

README, TASKS, aide et archive `Bannieres_de_Brume.zip` actualisés. Pour essayer : **Ctrl+F5**, activer une formation, lancer la bataille et envoyer le chef à travers ses soldats. **E** active le contournement pendant l’assaut ; **E** de nouveau reforme les troupes dans son dos. **D bref** affiche le couloir et les états.

## Animations d’attaque, sang et impacts — 25 novembre 2026

Les cinq classes possèdent désormais une animation de combat construite avec leurs sprites existants et le rendu Canvas : préparation, geste de l’arme et retour en garde. Le commandant taille à l’épée avec une traînée courbe ; les fantassins et cavaliers poussent leur pique/lance ; l’archer arme puis détend sa corde ; le mage concentre une lumière et des particules. Le corps accompagne le geste sans déplacer la position physique de l’unité. La direction du coup et le regard sont conservés pendant sa récupération ; la lance du cavalier en charge produit une traînée plus marquée.

`Unit.attack()` initialise une horloge visuelle interpolée, sans retarder les dégâts ou le départ du projectile. L’anticipation du coup suivant suit le cooldown restant. `Renderer.attackProgress()` et `attackWeapon()` assurent le rendu, y compris pendant la pause. Le réglage de cadence de marche conserve son rôle : le rythme des attaques reste lié aux cooldowns du combat.

`Unit.takeDamage()` reçoit facultativement la source du coup pour orienter projections de sang et recul visuel. Les blessures créent des gouttes, une petite trace au sol et, pour les coups physiques, des étincelles. Les dégâts nuls et les cibles déjà mortes ne créent aucun nouvel effet. La mort produit un seul corps utilisant le sprite de la classe, qui bascule puis s’efface. Le recul et la chute sont des transformations graphiques ; ils ne téléportent ni ne repoussent les unités physiques.

`Projectile` transmet sa source aux blessures. Les sorts créent une seule onde violette par impact, en plus des blessures de zone existantes. Le rendu distingue les flèches avec pointe/empennages et les orbes avec halo/traînée ; les tirs ratés créent de la poussière. Les règles de collision, portée, précision, contre, armure et dégâts restent celles du combat existant.

`Particle` reste un `Vehicle`, intègre une fois par pas et conserve sa durée précédente pour l’interpolation. Ses gouttes, rayons et éclats sont de la géométrie locale déterministe précalculée, sans tirage dans `Game.random()`. Les émetteurs restent immobiles ; l’expansion de leur géométrie est rendue selon leur âge. `Game.effect()` centralise les créations et impose immédiatement la limite de 180 émetteurs, y compris les traces (6 s) et corps (2,4 s). Le rendu sépare les effets au sol avant les unités/décors et les effets aériens après les unités, avec masquage hors écran et test de visibilité pour le brouillard. Le changement de carte vide les effets ; la pause gèle leurs horloges.

Validation : `python scripts/check_browser.py --combat-effects --combat-camera --passage --movement --ui`, puis `--combat-effects` après amélioration du scénario de capture pour éviter un panneau de victoire sur la mêlée ; `python scripts/audit.py` ; `python scripts/package_game.py`. Résultat : **60 tests de simulation, 11 contrôles d’animations/impacts, 47 de combat/caméra, 13 de passage/E, 25 de placement, 61 d’interface et 35 structurels réussis**, sans erreur JavaScript. Tous les scripts sont compilés par Chrome ; Node.js n’est pas installé.

`tests/combatEffectsTests.js` couvre dégâts/cadences des cinq classes, RNG préservée, direction des blessures, charge, absence de déplacement physique dû au recul, projectiles physiques/magiques/ratés, mort unique, effets bornés et nettoyage/pause. `scripts/combat_effects_checks.py` vérifie les phases visuelles, le retour en garde, les effets réellement dessinés, la pureté du rendu à plusieurs zooms, le brouillard et la pause, puis une mêlée prolongée. Le contrôle de pause compare l’état exactement et les pixels avec une tolérance moyenne inférieure à 0,001/255 pour l’anticrénelage du readback GPU. Rapport : `artifacts/combat-effects-results.json`. Captures inspectées : `combat-anticipation.png`, `combat-impacts.png`, `combat-fallen.png`, `combat-battle-effects.png`.

README, TASKS et archive `Bannieres_de_Brume.zip` actualisés. Essai : **Ctrl+F5**, lancer la bataille puis cliquer un ennemi ou appuyer sur **E**. Zoomer pour voir les gestes et impacts en détail.


## Dragon Wander, cœur de braise et 100 soldats par camp — 25 novembre 2026

Les parties commencent avec **100 soldats et un commandant par camp**, soit 202 combattants, plus un dragon volant indépendant. La composition alliée par défaut devient 40 fantassins, 30 archers, 15 mages et 15 cavaliers. `Game.enemyRoster()` conserve les proportions de chaque carte en les normalisant à exactement 100 soldats ; le commandant est ajouté séparément. Le budget est au minimum de 4 000 or, puis les primes permanentes habituelles. La limite totale reste 100 soldats, mais la limite de 40 par classe est retirée : 100 cavaliers restent finançables. Les boutons + sont désactivés à 100 ; retirer un soldat permet de modifier la composition. Les effectifs ennemis affichés en campagne sont actualisés.

Le déploiement initial garde une marge correspondant à la séparation et à l’évitement du terrain pour que les 100 unités ne dérivent pas au lancement. La ligne compacte fonctionne dans le camp ; les colonnes, cercles ou coins très étendus restent refusés avant bataille quand leur échelle serait inférieure à 60 %. Les tests de recrutement, de sélection, de formation par classe et de progression utilisent désormais les nouveaux effectifs/budgets. Le clic du scénario de passage vise un point libre au-delà des 100 rangs pour ne pas sélectionner un soldat à la place du sol.

`Dragon`, `DragonHeart` et `DragonFireball` héritent de `Vehicle`, avec une classe par fichier. Les scripts sont chargés avant `Game` dans le jeu et le harness. Le dragon utilise réellement `Vehicle.wander(dt)`, combiné aux forces `boundaries()` avec une marge de 300, puis une seule intégration physique par pas. Son vol ignore les obstacles au sol ; il reste dans les limites du monde. Une préparation ralentit son vol avec une force de freinage, sans téléportation. Le rendu interpole position, battement des ailes et préparation, sans modifier la simulation. Le dragon est dessiné avec des formes Canvas, membranes nervurées, écailles, crête, cornes, griffes, yeux lumineux et ombre. Aucun asset ou service réseau supplémentaire n’est requis.

Sauvage, le dragon consulte la grille des soldats vivants dans un rayon de 560. Après son cooldown, chaque décision possède 65 % de chances d’initier un souffle. La cible est choisie uniformément parmi les combattants détectés des deux camps, commandants compris. Préparation de 0,7 s, projectile à 430 unités/s, zone de 82 et dégâts magiques de 58 au centre avec atténuation. Le cooldown suivant est aléatoire entre 3,5 et 6,5 s. Le dragon reste hors de la liste des soldats : aucun recrutement, suivi de formation ou objectif de victoire ne le traite comme un camp adverse.

Un `DragonHeart` apparaît sur chacune des quatre cartes, sur terrain libre hors du camp allié. Les candidats sont contrôlés par collision et par A* depuis le commandant ; un chemin praticable fournit le point de repli. Le cœur flotte et pulse, et son losange rouge reste visible sur la minicarte. Pendant la bataille, **toute unité alliée vivante** peut le ramasser en passant dans le rayon de collecte ; les ennemis et le déploiement ne le déclenchent pas. La collecte retire le cœur, lie le dragon, annule son souffle en préparation et éteint ses souffles sauvages encore en vol.

Le pacte suit trois états par bataille : `wild`, `ready`, `spent`. `Game.dragonFire(x,y)` accepte une cible finie dans le monde uniquement en bataille et à l’état ready. Il consomme la charge une seule fois, conserve exactement le point visé et commande une préparation de 1,1 s. La boule géante part de la bouche du dragon à 720 unités/s, avec une trajectoire en hauteur, une traînée, puis une explosion et une trace brûlée. Rayon de 240, dégâts magiques de 260 au centre, 65 % au bord, puis multiplicateur de dégâts des réglages. **Seuls les ennemis sont blessés par ce pouvoir.** Les explosions sont idempotentes. Le dragon reste apaisé après utilisation ; changer ou rejouer le niveau réinitialise le pacte et le cœur.

**R** vise la position courante de la souris sur le terrain. Le raccourci ne consomme rien hors du canvas, en pause, avant bataille, dans un champ ou une fenêtre de dialogue ; les répétitions clavier sont ignorées. Les combinaisons Ctrl/Meta/Alt n’activent pas de commandes du jeu. **Maj+R** remplace R pour le rassemblement, et le bouton Former reste disponible. Le panneau « Le pacte de braise » indique le cœur manquant, le feu disponible ou le pouvoir utilisé. Sur tactile : bouton Feu du dragon puis point visé. Échap annule la visée sans consommer. L’aperçu montre le rayon de zone. La pause fige le dragon, le cœur et les projectiles ; le changement de niveau annule une visée en cours. La minicarte signale aussi le dragon lorsqu’il est visible. Les diagnostics JSON incluent position, état et intégrations du dragon, pacte et disponibilité du cœur.

Validation : `python scripts/check_browser.py --ui --combat-camera --passage --movement`, `python scripts/check_browser.py --ui`, `python scripts/check_browser.py --dragon --combat-effects`, `python scripts/audit.py`, puis `python scripts/package_game.py`. Les suites ont été adaptées aux effectifs de 100 et au budget de 4 000 ; les captures finales du dragon et du tactile ont été inspectées. Résultat : **71 tests de simulation, 17 contrôles du dragon souris/tactiles, 61 d’interface, 25 de placement, 47 de combat/caméra, 13 de passage/E, 11 d’animations/impacts et 38 structurels réussis**, sans erreur JavaScript dans Chrome. Node.js est absent ; Chrome compile tous les scripts. Les simulations vérifient notamment 7 200 pas de vol Wander bornés, les deux camps, la probabilité, les morts exclus, la collecte accessible, les entrées invalides, la zone, la protection alliée, l’explosion unique, la pause et le reset. Les essais navigateur utilisent un vrai clic de marche jusqu’au cœur, R à la souris, focus/pause/hors terrain, répétition et un vrai toucher sur écran 390 × 844.

Rapport : `artifacts/dragon-results.json`. Captures : `dragon-armies-100.png`, `dragon-wild-heart.png`, `dragon-fireball.png`, `dragon-firestorm.png`, `dragon-mobile.png`. `PRINCIPES_DE_CODE.md` est conservé. README, aide, TASKS, HANDOFF et archive `Bannieres_de_Brume.zip` actualisés. Essai : **Ctrl+F5**, lancer la bataille, envoyer une troupe au losange rouge, viser le terrain et appuyer sur **R**.


## Drakes, châteaux et mode développeur — 25 novembre 2026

Le nouveau but de toutes les cartes est le siège : **détruire le château adverse**, et conserver le sien. Les anciennes victoires par commandant, armée, balises ou maintien ne s’appliquent plus. Le commandant peut mourir sans terminer la partie ; les survivants restent sélectionnables et la charge fonctionne. Le rappel de charge sans chef donne Tenir au groupe au lieu de chercher un chef mort. Les récompenses de campagne restent uniques par carte.

### Nouveaux visuels

Quatre atlas RGBA de 1 536 × 1 024 pixels possèdent chacun six poses de vol : `assets/dragons/ocean.png`, `mountain.png`, `cloud.png`, `frost.png`. Ils sont associés respectivement au gué, aux plateaux, à l’abbaye et au col. Ils remplacent le dragon vectoriel précédent par des drakes élémentaires détaillés inspirés des silhouettes de MOBA. Chaque variante a son nom et sa palette, sans changer le comportement Wander ou le pacte. Le battement d’ailes est choisi selon la phase interpolée, avec un léger flottement du corps et un éclairage de bouche lors du souffle.

`assets/buildings/castles.png` contient six modèles, deux colonnes et trois lignes : allié turquoise / ennemi bordeaux ; intact / endommagé / détruit. Les quatre drakes et le château ont été générés avec l’outil imagegen intégré. Un deuxième passage de détourage imagegen a retiré les fonds résiduels des drakes ; leur alpha et celui des modèles ont été vérifiés. Les prompts de génération et de détourage sont conservés dans `assets/dragons/prompts.json`. Aucun script de dessin ne remplace ces images. Elles sont chargées dans preload, puis 24 poses et six états sont prédécoupés à 384 pixels dans SpriteAtlas pour réutilisation. Les images sont fournies avec le jeu et l’archive, sans appel réseau en partie.

### Siège et physique

`Castle extends Vehicle` se trouve dans `src/castle.js`. Chaque forteresse a un rayon physique de 110, 12 000 PV, une armure de 18 %, 35 dégâts de défense, une portée de 380 au-delà de son empreinte, un cooldown de 1,4 s et une intégration immobile par pas. Les châteaux sont placés sur terrain libre, avant la création de la grille de navigation, derrière et en retrait du déploiement. `BattleMap.structures` participe aux collisions, à A*, à l’évitement et à la résolution physique. Les troupes n’entrent pas dans les murs.

Les châteaux restent distincts des 202 combattants ; les effectifs, les formations et les tests de voisinage ne les comptent pas comme des soldats. `Game.findTarget()` et `attackCommand()` acceptent les cibles bâtiments. `Castle.contactPoint()` donne une approche extérieure au mur ; la portée est mesurée jusqu’à la surface. L’évitement doux de la cible de siège est retiré, mais sa collision solide reste active : cela permet aux combattants de rejoindre leur portée de mêlée sans être repoussés hors de portée. Les approches sont légèrement étalées pour les groupes. Les charges et l’IA ennemie visent le château opposé tout en choisissant en priorité les soldats rencontrés.

Les projectiles gèrent une collision explicite avec les empreintes de châteaux. Leur test de terrain ignore les structures pour qu’un carreau puisse sortir de son propre château, mais continue de tester rochers, eau et murs. Les tirs de mage, les coups physiques et le feu du dragon peuvent blesser les forteresses. Un bâtiment produit des étincelles, jamais du sang ; sa destruction ajoute une explosion et une trace brûlée. La version endommagée s’affiche sous 50 % des PV. Les deux barres de santé restent visibles et les deux forts sont sur la minicarte. Les objectifs fixes sont connus même dans le brouillard. Les modèles sont triés avec le terrain et les unités, en conservant l’occlusion.

### Mode DEV / F2

`DeveloperSettings` et `DeveloperPanel` séparent les données de simulation de leur interface. Ils exposent **90 paramètres** validés : 11 globaux, cinq pour chacun des deux camps, huit pour chacune des cinq classes, cinq pour chacun des deux châteaux, 15 pour le dragon et quatre pour les projectiles. Les domaines couvrent PV, dégâts, vitesse, détection, portées, délais, armure, endurance, steering, animation, fatigue, temps et météo, ainsi que tous les principaux paramètres des souffles. Les valeurs numériques précises complètent les curseurs. Le champ de détection et la portée d’attaque restent distincts. Une probabilité de souffle nulle exclut le souffle même si la RNG tire zéro.

`Game.unitStat()`, `castleStat()` et `dragonStat()` sont les points de lecture des statistiques. Les classes, les camps, les multiplicateurs globaux et la difficulté sont combinés sans modifier les valeurs de référence dans Config. Un changement de PV conserve le ratio de santé des entités existantes ; les morts restent morts. La vitesse est bornée et les statistiques s’appliquent aussi aux recrues et aux cartes suivantes. La désactivation restaure les valeurs de référence et les réglages globaux antérieurs, mais conserve le preset. Le Codex affiche toujours les caractéristiques normales. Les dégâts des tirs normaux sont fixés au départ ; l’armure et les réglages de zone du dragon sont lus à l’impact.

La clé `bannieres-dev-v1` conserve le preset versionné et l’activation. Les exports JSON et imports réels sont validés par liste de clés, valeurs finies et plages bornées ; les clés inconnues n’exécutent rien. Le reset rétablit les valeurs. Les curseurs habituels des réglages et leur reset restent synchronisés quand les modificateurs sont actifs. Le laboratoire permet Pause/Reprendre, un pas fixe unique de 1/60 s, le soin des vivants et une recharge explicite du pacte pour les essais. Cette recharge est réservée au mode développement ; la règle normale du feu unique reste conservée. F2 ouvre et ferme la fenêtre, y compris lorsqu’un champ de celle-ci a le focus ; les autres commandes sont protégées par le dialogue. L’interface responsive laisse les commandes d’action visibles sur 390 × 844.

### Validation et livraison

Commande finale : `python scripts/check_browser.py --siege-dev --ui --dragon --combat-effects --passage --combat-camera --movement`, puis `python scripts/audit.py` et `python scripts/package_game.py`. **81 tests de simulation, 30 contrôles de modèles/siège/développement, 17 du dragon, 61 d’interface, 25 de placement, 47 de combat/caméra, 13 de passage/E, 11 d’animations/impacts et 47 structurels réussis**, sans erreur JavaScript. Tous les scripts sont compilés par Chrome ; Node.js n’est pas installé. Les nouveaux tests couvrent l’accessibilité des forteresses sur chaque carte, les cinq classes en approche et en attaque, la riposte, les nouvelles conditions de victoire/défaite et les primes uniques, les statistiques de classe/camp, les limites, le ratio de PV, les recrues, les changements de niveau et les réglages du dragon. Les tests navigateur passent par de vrais clics sur les forteresses, les curseurs DOM, un export téléchargé, un import de fichier, un rechargement de page et des interactions mobiles.

`tests/siegeDeveloperTests.js` et `scripts/siege_developer_checks.py` contiennent les tests dédiés. Rapport : `artifacts/siege-developer-results.json`. Captures inspectées : `drake-ocean.png`, `drake-mountain.png`, `drake-cloud.png`, `drake-frost.png`, `castle-siege.png`, `castle-damaged.png`, `castle-victory.png`, `developer-class.png`, `developer-dragon.png`, `developer-mobile.png`. Les anciens tests de victoire ont été réécrits pour les châteaux ; le chemin d’une formation personnalisée évite désormais l’empreinte du fort allié. `PRINCIPES_DE_CODE.md` reste inchangé. README, aide, TASKS, HANDOFF, prompts et archive sont actualisés. Essai : **Ctrl+F5**, cliquer un château ennemi ou utiliser Charger ; **DEV / F2** ouvre les modificateurs.

## Mode auto neuronal et défi adaptatif — 25 novembre 2026

### Comportement livré

Le panneau **IA et simulations** ouvre le laboratoire ; **Activer le mode auto** confie l’armée alliée au réseau, y compris depuis le déploiement. Les ordres manuels, le déplacement direct du chef et les changements de formation désactivent le pilotage pour reprendre la main. La politique est évaluée toutes les 2,5 secondes simulées, sans remplacer les règles de combat ni les décisions locales des soldats. Le réseau choisit huit tactiques (avance, deux flancs, défense, rassemblement, contres, cœur, siège) et quatre formations. La récupération du cœur et le feu ciblé font partie de ses stratégies. Seuls les soldats visibles sont observés ; les châteaux sont des objectifs connus.

Le cinquième niveau, **Le bastion des cendres**, conserve le format 4 800 × 3 300 et 100 soldats plus un chef par camp. Sa défense réagit toutes les 1,8 secondes aux unités réellement détectées : mages contre les rangs serrés, cavaliers contre les tireurs, gardes sur les flancs et contre-attaque sous conditions après 85 secondes. Elle donne des ordres normaux et des préférences de cible, sans téléportation ni connaissance des positions masquées. Difficulté fixe du défi : PV ennemis ×1,12 et dégâts ×1,08 ; château allié 12 000 PV, ennemi 9 000. Trois routes permettent des stratégies différentes. Le mode manuel reste disponible.

**Rejouer le meilleur** réinitialise les modificateurs DEV et les réglages globaux, rétablit la composition alliée 40/30/15/15 et lance ce défi dans le moteur p5 normal. Il utilise la première graine gagnante de validation (1103 pour le champion fourni), sinon la graine d’entraînement. Cette graine est annoncée dans le laboratoire. Le réseau peut aussi piloter les autres cartes, mais le modèle fourni n’a été entraîné et validé que sur le bastion.

### Architecture et apprentissage

- `NeuralBrain` : réseau dense 20 → 16 tanh → 12, **540 poids Float64**, inférence sans bibliothèque, copies, mutations gaussiennes bornées, import strict. Les 20 observations comprennent temps, PV des forts, cohésion/endurance, forces et classes visibles, santé, distances, progression et pacte. `starter()` est une politique initiale guidée, explicitement non entraînée ; `charge()` est le témoin constant.
- `TacticalAI` : interprétation des sorties, objectifs, formations et ordres habituels. `AdaptiveEnemy` : défense réactive spécifique au défi. Ces services n’ont aucun corps graphique ; les entités continuent d’hériter de Vehicle.
- `EvolutionTrainer` : vraies instances `Game({training:true})`, pas fixe 1/60, 100 contre 100, durée bornée ; score dominé par victoire, dégâts au château et pertes, complété par survie, progression et cœur. Même ensemble de graines pour toute la population et toutes les générations d’une série. L’élite est copiée intacte ; les descendants mutent, avec un immigrant aléatoire périodique. Le meilleur historique n’est pas perdu. Une nouvelle série réévalue le cerveau conservé avec ses nouvelles conditions avant comparaison.
- `trainingWorker.js` : importe les mêmes fichiers de simulation, sans rendu ni accès à la campagne. Travail par tranches de 12 ms ; progression, pause/reprise et validation séparée. `SimulationVector` reproduit l’arithmétique nécessaire de p5.Vector. Les clés de mouvement déterministes de chaque combattant du défi évitent que les identifiants d’effets ou les épisodes précédents modifient la physique. Les identifiants de sélection restent uniques.
- `AutoLab` : contrôleur DOM séparé ; curseurs population 4–20, durée 60–180 s, graines 1–3, taux de mutation. Courbes meilleur/moyenne, pause/reprise, arrêt avec conservation, validation sur trois autres graines jusqu’à 180 s, relecture et JSON. Le Worker est terminé à l’arrêt ou lors d’un import pour éviter qu’un ancien entraînement écrase le cerveau importé. Les messages de Workers obsolètes sont ignorés.

`Game.training` désactive les modificateurs de développement, le rendu des effets et les écritures de campagne, mais garde les règles physiques, projectiles, dégâts, dragon et victoire. Le modèle fourni est dans `assets/ai/champion.json`. Le meilleur local, versionné, est dans `bannieres-brain-v1` ; à défaut le jeu charge le modèle fourni, puis utilise le prior guidé si ce fichier est indisponible. Les imports valident architecture, 540 poids finis et bornes, puis effacent les métriques non vérifiées du fichier importé. Les résultats de validation restent attachés au même cerveau ; une modification des poids les invalide. Tout fonctionne sur le serveur local, sans API ni téléchargement.

### Dragon visible et mobile avant le pacte

Le dragon sauvage était masqué par le brouillard et ne progressait pas au déploiement tant qu’aucune formation ne bougeait. Il est maintenant visible indépendamment de la détection des soldats, terrain et minicarte compris, sans révéler les ennemis voisins. Le déploiement fait avancer le vol et le cœur sans activer dégâts, projectiles ou chronomètre. Le vrai Wander est conservé, avec une faible Arrival vers plusieurs grandes zones cycliques pour parcourir la carte. Une seule intégration par pas, et pause respectée. La petite cible du panneau du pacte recentre la caméra sur le dragon. La collecte et le feu unique restent inchangés.

### Mesures et vérifications

Entraînement réellement exécuté : **3 générations × 8 cerveaux**, 120 secondes maximum par bataille, graine commune 71021. Charge témoin : aucun survivant et 0,66 % de dégâts au château ; prior guidé : 20 ennemis survivants, aucun dégât au château ; meilleur mutant retenu : score 4878, **52,1 % de dégâts au château**. Le meilleur était acquis dès la première génération et conservé aux deux suivantes ; les courbes n’inventent aucune amélioration supplémentaire. La série a duré environ 137 secondes réelles sur cette machine.

Validation distincte sans mutation, 180 secondes maximum : **victoire en 63,10 s sur 1103**, échec à la limite de temps sur 9137 (70,6 % de dégâts au château), **victoire en 66,37 s sur 47123**. Les deux victoires conservent le château allié intact. Le champion est aussi rejoué dans le moteur p5 affiché, avec victoire vérifiée et capture. Cela établit que le niveau est faisable, sans garantie de victoire universelle ou de supériorité sur toutes les compositions.

Validation finale : `python scripts/check_browser.py --auto-ui --siege-dev --dragon --combat-effects --passage --combat-camera --movement --ui`, puis nouveau passage ciblé `--auto-ui` après ajustements du dialogue. **89 tests de simulation, 20 contrôles auto, 30 siège/DEV, 17 dragon, 61 interface, 25 placement, 47 combat/caméra, 13 passage/E, 11 effets et 57 structurels réussis**, aucune erreur JavaScript. Le test de parité compare exactement positions et PV après 40 secondes du défi avec p5 et le vecteur du Worker. Les tests vérifient la sélection sur plusieurs générations, l’isolation des essais, la défense adaptative, le vol avant collecte, la pause/reprise réelle du Worker, la reprise manuelle, l’export téléchargé, l’import de fichier, la persistance, le mobile et une victoire complète en relecture.

Fichiers dédiés : `tests/evolutionTests.js`, `scripts/evolution_checks.py`, `scripts/auto_ui_checks.py`. Rapports : `artifacts/evolution-results.json`, `artifacts/auto-ui-results.json`. Captures inspectées : `auto-laboratory.png`, `auto-mobile.png`, `auto-battle.png`, `auto-champion-victory.png`, `dragon-wild-roaming.png`. `--train-ai` refait l’entraînement et remplace le modèle fourni ; `--evolution` lance uniquement une comparaison courte. Audit et archive complètent la livraison. `PRINCIPES_DE_CODE.md` reste inchangé.


## Mode Simulation IA visible — 25 novembre 2026

La demande porte sur un mode de simulation observable. Un bouton **Simulation IA** dans la navigation ouvre maintenant une vue distincte du jeu et du laboratoire. **Lancer la simulation** joue les candidats de la population en direct, puis passe automatiquement aux générations suivantes. La génération, le candidat, le score courant, le meilleur, les forces, les dégâts au château, le classement et l’historique sont affichés. Le réseau montre ses vrais poids et activations : aucune animation de neurones aléatoire.

`SimulationMode` dans `src/simulationMode.js` pilote `EvolutionTrainer` et ses vraies instances Game sur le fil principal, par tranches de 9 ms maximum par frame, avec pas physique fixe. Le rendu observe exactement le candidat en cours. Les batailles terminées restent visibles brièvement avant la suivante. Le meilleur et la moyenne sont calculés par le même évaluateur que le Worker ; les callbacks conservent le meilleur dans AutoLab et `bannieres-brain-v1`. Les essais du Worker sont arrêtés à l’entrée pour éviter deux entraînements concurrents écrasant leur sauvegarde. Les paramètres du mode visible et du laboratoire sont indépendants.

Le mode permet population 4–20, limite 20–180 secondes, mutations 5–50 %, vitesse demandée ×1–64, départ depuis le meilleur local ou un cerveau aléatoire, pause/reprise, pas unique et nouvelle série. La vitesse réelle reste limitée par le budget CPU. Les paramètres d’évolution se verrouillent après le premier pas jusqu’à une nouvelle série ; la vitesse reste modifiable. Les cerveaux sont testés sur la même graine du bastion, sans modificateurs DEV ni écriture de campagne.

`Renderer` accepte un atlas partagé pour ne pas recréer les sprites. Son indicateur spectateur révèle les deux camps uniquement dans le rendu ; la perception de TacticalAI reste inchangée. Le cache de terrain est réutilisé entre candidats ; les références aux obstacles et à la météo sont rattachées à chaque nouvel essai. La caméra autorise une vue de toute la carte uniquement en mode simulation, avec marges centrées ; son zoom normal et ses contraintes sont restaurés en quittant. Suivi, glissement, molette et minicarte inspectent la bataille sans donner d’ordre.

`draw()` bifurque vers la simulation et n’avance pas la partie normale. Input sépare les gestes et raccourcis du simulateur ; E ne charge donc pas l’armée de la partie cachée. Les boutons de jeu sont masqués pendant la simulation. Quitter suspend la série, conserve la génération et restaure la caméra ; revenir permet la reprise. **Utiliser le meilleur en partie** lance explicitement sa relecture normale. Mobile : panneau défilant au-dessus du terrain, lancement et pause accessibles sans dialogue.

Vérification : `python scripts/check_browser.py --simulation --combat-camera --ui`, plus `--auto-ui` pour le laboratoire existant. Les contrôles dédiés traversent une population de quatre vraies batailles, observent la deuxième génération, comparent l’élite et les mutations, vérifient sauvegarde, pause, un pas physique, paramètres, nouvelle série, isolation des commandes et retour. La boucle réelle anime aussi une simulation mobile en laissant une partie déjà commencée figée. Rapport : `artifacts/simulation-results.json`. Captures bureau/mobile : `simulation-live.png`, `simulation-mobile.png`. Guide de référence inchangé ; README, TASKS et archive actualisés.

Validation finale du mode visible : **89 tests de simulation, 19 contrôles du simulateur, 47 combat/caméra, 61 interface, 20 laboratoire et 58 structurels réussis**, sans erreur JavaScript. Le transfert effectif des poids du meilleur vers une partie normale est aussi vérifié. Captures finales inspectées et archive reconstruite avec le mode, ses tests et rapports.


## Éditeur de niveaux et variables de simulation — 25 novembre 2026

Accès : **Simulation IA → Créer / éditer un niveau**. L’éditeur part d’un terrain vierge ou d’une copie des cinq cartes. Il place camps, châteaux, dragon, cœur, balises, murs, eau, ponts, rochers, bosquets et zone alliée. Rectangle au glissement, point au clic, sélection/déplacement, coordonnées précises, gomme, suppression et historique d’annulation. La carte reste au format 4 800 × 3 300. Terrain, météo, drake, difficulté, défense adaptative, activation du dragon/cœur et effectifs de chaque classe/camp sont indépendants. Au plus 100 soldats et un chef par camp ; au moins un soldat allié.

`ScenarioSettings` sépare les données du DOM. Format JSON version 1, kind `bannieres-scenario`, identifiant custom, listes et valeurs validées par clé, nombres finis et plages. Aucun chargement de code. Les **133 paramètres** comprennent les 90 variables DEV et 43 variables de steering, IA, météo, score et apprentissage. Wander expose distance, rayon, variation, fréquence et coefficient. Les autres réglages couvrent masse, force, voisinage, freinage, anticipation, flocking, évitements, limites et patrouille du dragon. Les curseurs et champs précis sont groupés et filtrables. Les comportements forcés par camp permettent des exercices Wander/Seek/Arrival/Pursuit/Flocking/Séparation/Path ; la décision normale reste le choix initial.

`ScenarioEditor` gère le dialogue, le canvas d’édition et la bibliothèque de 20 niveaux, dans `bannieres-scenarios-v1`. Duplication, suppression, import/export JSON et persistance. La suppression conserve le brouillon ouvert, réenregistrable. La vérification instancie un vrai Game sans rendu pour contrôler effectifs et navigation ; les problèmes de placement bloquent l’application, l’absence de chemin ou le déplacement d’un château sont signalés. Le dialogue garde ses actions visibles sur mobile et le contenu défile.

`Game({training:true,scenario})` valide et copie le scénario, utilise sa carte et ses effectifs exacts, et applique ses règles localement. Les modificateurs personnalisés sont activés uniquement pour cette instance, sans écriture du preset DEV. Aucun changement de Config ou Levels. `Vehicle.steer()` lit les paramètres locaux de Wander, Arrival et Pursuit ; Unit et Dragon combinent les coefficients dans leurs forces habituelles. Une intégration par pas, collisions et limites physiques conservées. Le mode normal sans scénario garde les valeurs d’origine.

Les ponts découpent maintenant l’eau bloquante dans BattleMap, sans modifier les listes du niveau ; le passage s’applique aux forces, collisions et à A*. TerrainPainter utilise une clé de géométrie pour éviter un terrain obsolète après édition, avec au plus huit terrains en cache. Renderer reconstruit son décor quand le scénario change et partage les atlas existants. Aucun nouvel asset externe.

EvolutionTrainer et le Worker acceptent le même scénario. Tous les candidats ont les mêmes règles et graines ; le score utilise les effectifs initiaux réels et les coefficients choisis. Changer de niveau ou appliquer des règles lance une nouvelle série, sans comparaison entre des scores de conditions différentes. Taux et amplitude de mutation s’appliquent dès la première génération ; l’élite, le témoin de charge et les immigrants aléatoires restent distincts des descendants mutés.

Les cerveaux personnalisés sont sauvegardés séparément dans `bannieres-scenario-brains-v1`, par identifiant de niveau. Le champion standard reste intact. Le départ peut aussi reprendre le meilleur de la série précédente, pour poursuivre sur une autre carte. **Tester le cerveau sans mutation** joue un essai avec les poids courants, un seul candidat et une seule génération, puis s’arrête au résultat ou à la limite. Il ne remplace ni ne mute le cerveau sauvegardé. Une nouvelle série permet de revenir à l’entraînement.

Tests dédiés : `tests/scenarioTests.js`, `scripts/scenario_checks.py`, option `--scenarios` de check_browser.py. Ils créent un niveau au pointeur, changent des coefficients par les vrais champs DOM, vérifient positions/PV/effectifs, Wander nul et forcé, ponts praticables et score pondéré ; deux générations sont jouées sur ce niveau. Sauvegarde, export téléchargé, import de fichier, rejet invalide, rechargement, reprise des poids, test sans mutation et Worker sont contrôlés, avec isolation de la partie, des presets et du champion standard.

Rapport : `artifacts/scenario-results.json`. Exemple exporté : `artifacts/custom-scenario.json`. Captures : `scenario-editor.png`, `scenario-training.png`, `scenario-mobile.png`, inspectées. Validation large : `python scripts/check_browser.py --scenarios --simulation --auto-ui --siege-dev --combat-camera --dragon --ui`, puis contrôle ciblé `--scenarios` après raccordement du taux de mutation initial. Guide de référence inchangé ; documentation et archive actualisées.

Résultat final de cette livraison : **98 tests de simulation, 21 contrôles de scénarios, 19 du mode visible, 20 du laboratoire, 30 siège/DEV, 47 combat/caméra, 17 dragon, 61 interface et 60 structurels réussis**. Aucune erreur JavaScript ; scripts Python compilés, captures finales inspectées et archive reconstruite avec les nouveaux fichiers.


## Menu principal et interface allégée — 25 novembre 2026

Le lancement ouvre un accueil avec **Jouer/Reprendre**, **Simulation IA** et **Créer un niveau**. Choisir une carte, consulter les commandes et reformer le titre sont des actions secondaires. Le blason revient au menu sans recharger la page ni perdre la partie. La partie et la simulation visible cessent d’avancer pendant l’accueil ; les raccourcis ne traversent pas le menu. Le contenu de jeu est rendu inerte pour le clavier et le pointeur. Les liens `?view=play`, `?view=simulation`, `?view=editor` permettent une ouverture directe légitime d’un mode ; les anciens tests utilisent ce parcours et les nouveaux tests couvrent l’accueil par défaut.

`MainMenu` dans `src/mainMenu.js` gère accueil, navigation et regroupement des menus. Le titre **BANNIÈRES / BRUME** est échantillonné une fois dans un masque de texte Canvas ; chaque point devient une cible. `LetterSoldier extends Vehicle`, dans `src/letterSoldier.js`, rejoint sa place avec Arrival, combine Flee au survol et s’intègre une seule fois par pas fixe. Les poses utilisent les sprites du jeu, avec de petites versions lumineuses mises en cache uniquement pour le titre. Le rendu interpole sans changer les positions ou phases. Le rassemblement ne téléporte pas les soldats ; la dispersion change les cibles puis les rend aux lettres. Avec prefers-reduced-motion, les soldats sont initialisés directement à leur place et les interactions de dispersion sont désactivées. Les soldats du titre restent séparés de Game.units et des effectifs de bataille. Les modèles de châteaux existants composent un arrière-plan statique ; aucun nouvel asset distant ou généré n’est nécessaire.

En jeu, le panneau latéral permanent devient un tiroir superposé fermé par défaut : **Armée**, **Formations**, **IA**. Recrutement et difficulté dans Armée, tous les contrôles de formation dans Formations, auto/laboratoire dans IA. Une seule rubrique est visible. La fermeture, le clic sur le terrain et les commandes de bataille libèrent la vue. Le terrain utilise toute la largeur, sans redimensionnement lors de l’ouverture du tiroir. Mission, météo, châteaux, dragon, sélection et minicarte ont des formats compacts. Le HUD des châteaux supprime explicitement l’ancienne contrainte bottom sur mobile pour éviter une carte de PV étirée. Le cadrage de déploiement prend les bornes de toute l’armée, avec marge, et conserve les limites du monde.

Simulation : onglets **Session**, **Réglages**, **Cerveau**. Les boutons et poids existants sont conservés ; le panneau n’affiche plus tout à la fois. Éditeur : onglets **Carte**, **Armées et règles**, **Variables**. Les effectifs et l’ambiance sont sur leur propre vue, les 133 variables restent disponibles par groupe/recherche et les fichiers sous un volet replié. Le groupe initial Wander affiche cinq réglages ; Steering complet reste disponible. Les identifiants de contrôles et gestionnaires existants sont réutilisés, sans copie concurrente de l’état.

`sketch.js` donne la main au menu avant de traiter la simulation ou le jeu. Input bloque les actions de bataille dans l’accueil et ferme le tiroir sur un ordre au terrain. Les préférences, presets, cerveaux, niveaux et campagne gardent leurs formats. `scripts/menu_navigation.py` ouvre les nouveaux onglets par de vrais clics pour les tests existants ; aucun mode de test caché n’est ajouté à l’application.

Tests dédiés : `scripts/menu_checks.py`, option `--menus`. Vrais soldats, convergence dans les lettres, intégration unique, survol au pointeur, dispersion, absence de mutation au rendu et gel de la partie. Parcours d’entrée vers jeu/simulation/éditeur, rubriques visibles une par une, préférence de mouvement réduit, mobile et barres de châteaux compactes. Rapports et captures `menu-*` dans artifacts. Les anciennes suites sont adaptées au parcours des onglets, puis rejouées ; le guide de référence reste inchangé.

Validation finale de cette refonte : **23 contrôles menu/titre, 98 tests de simulation, 61 interface, 25 placement/tactile, 47 combat/caméra, 17 dragon, 30 siège/DEV, 20 laboratoire, 19 simulation visible, 21 scénarios et 62 structurels réussis**. Les suites ont été rejouées par groupes après adaptation de leurs parcours aux onglets et au nouveau cadrage ; aucune erreur JavaScript. `--menus --ui` constitue le dernier passage ciblé. Captures `menu-*` finales inspectées, scripts Python compilés et archive reconstruite avec le nouvel accueil.


## Duel des commandants 3D ? 26 novembre 2026

Nouveau mode **Duel 3D**, accessible depuis l?accueil, la navigation tactique et `?view=duel`. Fonctionnement local et sans r?seau, sur le p5.js d?j? fourni. Aucune publication distante. Le rendu est un vrai contexte WebGL dans une instance p5 ind?pendante, cr??e uniquement au premier acc?s, arr?t?e hors de l?ar?ne. La partie tactique et la simulation visible restent fig?es. Input ne transmet pas les raccourcis de duel ? la bataille. Le retour au menu conserve la session ; les pertes de focus et de visibilit? la suspendent, y compris pendant le d?lai entre deux r?sultats.

Fichiers : `duelFighter.js` (Vehicle et kits), `duelImpact.js` (effet Vehicle), `duelCombat.js` (r?gles et d?cision adaptative), `duelRenderer.js` (mod?les articul?s et d?cor WebGL), `duelMode.js` (interface, entr?es, pas fixe). Une classe par fichier. Positions sur un plan, converties en x/z au rendu ; forces et int?gration Vehicle une fois par pas de 1/60 s. ?vitement mutuel, limites de l?ar?ne, orientation verrouill?e sur l?adversaire. G?om?tries statiques de terrain et corps de soldats mises en cache avec buildGeometry ; 30 soldats par faction l?vent leurs ?p?es en retrait. Commandants proc?duraux stylis?s : armure, casque, cimier, cape, ?p?e, bouclier ; marche, souffle, anticipation/frappe/reprise, esquive, garde, chute, arcs et impacts. Les mouvements d?coratifs suivent prefers-reduced-motion.

Manuel : ZQSD/WASD/fl?ches, J/clic gauche, K lourd, Maj/clic droit garde, Espace esquive, 1?3 comp?tences, P pause, ?chap menu. Commandes tactiles et pav? de d?placement. Trois coups encha?nables, port?e r?elle, une r?solution par frappe, parade parfaite et brise-garde, invuln?rabilit? temporaire. A?lis et Ka?l ont des PV, vitesses et comp?tences distincts ; Varkhan poss?de ses propres attaques. Mana initial nul, gagn? sur d?g?ts r?els inflig?s/re?us et sur parade ; co?ts 30/45/100 et r?cup?rations 7/10/20 s.

Auto joue les deux chefs ; Simulation IA encha?ne les duels ? ?1/?2/?4 et conserve les cinq r?sultats r?cents ? l??cran (24 en m?moire). Un duel dure au plus 150 s, puis les pourcentages de PV d?partagent les chefs, ?galit? au boss. Difficult? accrue par duel, pression toutes les 25 s avec bornes sur les bonus. L?IA est une politique de d?cision adaptative fond?e sur des fr?quences r?ellement observ?es, sans pr?tention d?apprentissage neuronal : gardes ? brise-garde ; cha?nes l?g?res ? parade ; pr?f?rence lat?rale ? flanc ; esquives/retraits fr?quents ? poursuite pr?dictive. R?activit? croissante, comp?tences et anticipation de l?attaque observ?e. Le profil des actions manuelles est valid? et sauvegard? sous `bannieres-duel-v1` ; les essais auto ne le modifient pas. Effacement explicite possible. Num?ro de duel, h?ros et r?sultats propres ? la session, profil manuel persistant.

Validation finale : **33 contr?les d?di?s**, **98 tests de simulation existants**, **23 contr?les menu** et **67 contr?les structurels** r?ussis, aucune erreur JavaScript. Commandes : `python scripts/duel_checks.py`, `python scripts/check_browser.py --menus`, `python scripts/audit.py`. Les v?rifications couvrent combat, comp?tences, progression, sauvegarde et corruption, longue simulation, pause interduels, vrai WebGL, isolation de la bataille, choix du h?ros, modes auto/simulation, navigation, commandes clavier/tactiles et mobile sans d?bordement. Captures inspect?es : `artifacts/duel-desktop.png`, `duel-simulation.png`, `duel-mobile.png` ; rapport `artifacts/duel-results.json`. Chrome install? et d?pendances Playwright locales utilis?s hors sandbox avec autorisation. Mod?les g?om?triques locaux ; pas de mod?les r?alistes import?s ni de moteur neuronal externe pour ce mode. WebGL requis ; ?chec graphique affich? avec lancement d?sactiv?.


## Refonte des mod?les 3D ? 26 novembre 2026

? la demande de remplacer les mod?les trop g?om?triques, DuelRenderer utilise d?sormais **Three.js 0.170.0** et de v?ritables mod?les GLB textur?s AutoSprite sous CC0, fournis localement. Silver Knight pour A?lis (~98 787 triangles), Azure Champion pour Ka?l (150 000), T1 Sentinel pour Varkhan (149 880). Chaque mod?le poss?de 22 articulations, textures int?gr?es, clips d?animation et proportions propres. Les silhouettes assembl?es en bo?tes, sph?res et c?nes sont remplac?es. Le jeu tactique p5, les r?gles du duel, le profil adaptatif et les sauvegardes restent compatibles.

Rendu : ?clairage h?misph?rique, soleil avec ombres douces, lumi?re de contour, environnement local de r?flexion, mat?riaux physiques, tone mapping ACES. Les ?p?es profil?es avec garde, poign?e, pommeau, gemme et rainure ainsi que les boucliers bomb?s ? bordure biseaut?e et embl?me sont attach?s aux mains des squelettes. Les clips manquants sont emprunt?s aux autres rigs Mixamo en ne conservant que les rotations ; les translations et proportions d?origine sont conserv?es. Attaques, parade, marche, esquive et mort s?lectionnent les clips selon l??tat r?el du combat. Les 60 soldats utilisent deux variantes GLB all?g?es, pos?es en salut puis fig?es et instanci?es, avec mouvement d?coratif et ?p?es lev?es. Leurs mat?riaux et formes correspondent aux nouveaux chefs.

Le moteur et les mod?les se chargent uniquement ? la premi?re entr?e dans le duel. Le rendu est pilot? par la boucle principale, sans seconde boucle p5 ni rendu cach? ? l?accueil. Les modules ES et Draco sont tous locaux, sans bundler et sans CDN ? l?ex?cution. Le Worker Draco est lib?r? apr?s d?codage. Toutes les sources, licences et empreintes sont conserv?es (THIRD_PARTY_NOTICES, vendor/*LICENSE.txt, assets/models/sources.json). `scripts/fetch_duel_models.py` permet de r?cup?rer les ressources depuis leurs sources avec validation des GLB ; il n?est pas n?cessaire pour jouer.

Tests : scripts/duel_checks.py adapte la v?rification WebGL au nouveau moteur et v?rifie r?ellement la densit? des mod?les, les squelettes, les textures, les armes attach?es aux mains, l?instanciation des soldats et les ombres, en plus des combats et parcours existants. Captures : duel-desktop.png, duel-simulation.png, duel-mobile.png et duel-models.png. Archive de livraison mise ? jour avec tous les mod?les, modules et licences.

Validation de la refonte : **35 contr?les du duel et 67 contr?les structurels r?ussis**, aucune erreur JavaScript ; captures finales inspect?es sur ordinateur et mobile. Les mod?les, textures, armes, rigs et mat?riaux sont v?rifi?s dans le rendu effectif.
R?gression apr?s refonte : `python scripts/check_browser.py --menus` repass?, **98 tests de simulation et 23 contr?les de menu r?ussis**, sans erreur JavaScript.

## Sons, armes du duel et aides par mode — 28 novembre 2026

Les trois demandes sont livrées : effets et ambiance sonore du jeu, correction des armes et animations 3D, petites icônes ? avec les instructions de chaque mode.

Audio : `scripts/generate_audio.py` synthétise 16 WAV PCM mono à 22 050 Hz, environ 1,95 Mo au total, avec graine déterministe, transitoires adoucis et crêtes bornées. Effets : interface, épée, coup lourd, impact, bouclier, parade, arc, magie, esquive, pas, feu, départ, victoire et défaite ; ambiance de 8 s et composition de 24 s en ré mineur. Ressources et manifeste dans `assets/audio/`, aucun sample tiers. `GameAudio` crée Web Audio sur geste utilisateur, charge et décode les WAV, conserve deux boucles et borne à 18 les effets simultanés, avec délais par son. Réglages via ♪ dans l’accueil, la barre tactique et l’arène : volume général, effets, musique, ambiance et muet ; clé `bannieres-audio-v1`, valeurs validées. Perte de focus/visibilité : silence et arrêt des voix. Pause/navigation/aide : arrêt des effets de combat. Départ et résultats suivent les transitions réelles ; les attaques, esquives, pas et impacts du duel sont observés sans modifier la simulation. Les événements d’impact distinguent bouclier et parade. `game.onSound`, appelé par `Game.effect` et l’attaque des unités, reste facultatif et n’est raccordé qu’à la vraie partie. Son tactique filtré par l’écran ; Workers et entraînements sans audio. Le navigateur sans Web Audio ou un son manquant n’empêche pas de jouer.

Duel : l’ancienne orientation mondiale des équipements annulait la rotation des poignets. Chaque modèle est maintenant calibré une fois dans la posture `sword_idle` ; prise et position dans la poignée sont fixes dans la main. Le bras du bouclier utilise des poses propres et une résolution géométrique à deux articulations pour garder poignet et bouclier devant le torse, y compris quand les clips d’épée à deux mains se penchent ou tournent. Les longueurs d’os sont respectées ; les trois rigs sont couverts. Contact de chaque clip calé sur `attack.windup`, avant préparation et reprise ; attaque lourde/troisième combo distincts de l’ultime. Esquive ramenée à sa vraie durée ; réaction aux blessures et chute après le résultat, sans avancer la physique terminée. Les poses ne dérivent plus lors des rendus répétés en pause.

Aides : `ModeHelp` fournit les explications françaises de Bataille, Duel, Simulation IA, Éditeur et Auto ; le duel détaille aussi les trois pilotages. Boutons séparés du lancement sur l’accueil, puis accès contextuels dans la navigation, la mission, l’arène, les réglages de simulation et l’éditeur. Sur mobile, les aides de navigation sont remplacées par les accès contextuels pour conserver la place. Les dialogues natifs gardent focus/Échap/retour clavier et se superposent à l’éditeur sans le fermer. Aide et audio figent le rendu actif via la boucle principale ; les touches de bataille/duel n’agissent pas à travers ces dialogues. `UserInterface.dialogs` inclut leurs dialogues statiques ; les boutons `data-close` utilisent le gestionnaire existant. Aucun changement de format des sauvegardes de campagne, cerveaux, niveaux ou profil adaptatif.

Validation finale, dans le Chrome installé : 27 contrôles `scripts/experience_checks.py`, 35 de duel, 98 de simulation physique, 23 de menus, 61 d’interface et 19 de simulation visible ; aucune erreur JavaScript. Audit structurel : 69 réussis. Les tests vérifient le vrai signal Web Audio, les WAV décodés, volumes/muet persistants, déclenchements de combat, filtrage tactique et absence de son d’entraînement, prises des armes et bouclier devant le corps sur toutes les frappes des trois rigs, contact synchronisé, garde sans dérive, chute après résultat, blocage clavier, aides de simulation et éditeur, parcours et toucher à 390 × 844. Scripts Python compilés. Les appels Chrome requièrent une exécution hors sandbox, qui ne peut pas accéder aux dépendances `.tools/python` installées.

Rapports : `artifacts/experience-results.json`, `duel-results.json`, `core-results.json`, `menu-results.json`, `browser-results.json`, `simulation-results.json`, `audit-results.json`. Captures `experience-home`, `experience-mobile-home`, `experience-weapons`, `experience-help`, `experience-mobile-help`, `experience-audio`, `experience-mobile-duel`, ainsi que les captures de régression, inspectées. Documentation et notices mises à jour ; archive reconstruite avec les sons, nouveaux scripts et vérification des fichiers audio inclus. Pas de test Firefox/Safari dans cette session. Node absent ; les scripts applicatifs ont été compilés et exécutés par Chrome. Recharger une session existante avec Ctrl+F5 ; le son commence à la première interaction.

## Reprise après retour utilisateur : sons médiévaux, soldats et animations — 29 novembre 2026

Le retour utilisateur signale trois problèmes non résolus par la livraison précédente : audio hors thème, soldats absents à l’écran et animations toujours incorrectes. Les anciens tests passaient mais ne validaient ni le caractère médiéval des sons, ni l’occlusion des spectateurs, ni le côté anatomique du bras. Cette reprise remplace les corrections précédentes sur ces points.

Audio : les synthèses sont remplacées par des enregistrements de gestes/impacts et des compositions médiévales CC0. Musique calme : « The Old Tower Inn » (boucle WAV), combat : « Medieval: Battle » (MP3), victoire et défaite : extraits de 7 secondes des thèmes de RandomMind. Épées et parades : StarNinjas, enregistrées avec deux couteaux puis éditées ; pages/tissus/pas/bois : Kenney ; dégainage/cotte de mailles/effets fantasy : artisticdude. 17 ressources locales, décodées par Web Audio ; musique de combat sur le canal musique, avec transition et atténuation en pause. Le chargement des WAV inclut une version pour éviter les anciens bips en cache. Les préférences et le muet restent compatibles. `scripts/prepare_medieval_audio.py` prépare les WAV, normalise les niveaux, ralentit le coup lourd, mélange bois et métal pour le bouclier et assemble une ambiance de camp discrète à partir de Foley. L’ancien `generate_audio.py` appelle désormais cette préparation au lieu de réécrire les anciennes synthèses. Outils Chrome/Playwright et téléchargements requis uniquement pour reconstruire les assets, jamais pour jouer.

Sources exactes et empreintes SHA-256 dans `assets/audio/manifest.json`, crédits dans `THIRD_PARTY_NOTICES.md`, licence Kenney conservée. Le fichier de victoire a été vérifié sur la page de l’auteur : c’est `victory_0.mp3`. Les vieux liens de téléchargement Kenney renvoient désormais des pages HTML : la copie OpenGameArt du pack est utilisée. Les archives de travail et sources brutes sont dans `artifacts/audio-sources/`, exclues de l’archive de livraison. Les sons ne sont plus présentés comme des compositions originales produites par ce projet.

Spectateurs : les 60 instances existaient encore mais leurs rangs latéraux étaient largement hors cadre et masqués par les panneaux, particulièrement avec le zoom de rapprochement. Ils occupent maintenant trois rangs sur un demi-cercle arrière de rayon 435 à 525, 30 par faction, orientés vers l’arène. Caméra plus large et stable quand les chefs se rapprochent ; angle adapté au portrait. Contrôles sur projection et `elementFromPoint` : 60 présents, au moins 48 centres de soldats accessibles sans panneau devant eux sur ordinateur ; au moins 30 projetés dans le cadre mobile. Les captures montrent effectivement les deux camps, pas seulement des objets déclarés dans la scène.

Animations : le squelette révèle LeftArm du côté +X et RightArm du côté −X. L’ancien correctif visait le côté opposé pour le bouclier, d’où les bras croisés. Les clips de combat à deux mains entraînaient également le corps dans des torsions et bonds incompatibles avec la garde. Nouveau contrôleur `DuelAnimation` dans son propre fichier, chargé avant le renderer. Le corps conserve repos/marche/chute natifs ; les deux bras utilisent une résolution à deux os avec coude vers l’extérieur. L’épée suit les phases de préparation/frappe/reprise et les tailles/revers/estocs/lourds/compétences ; la garde suit une transition propre. Prise fixe des équipements dans les mains, avec orientation du poignet cohérente. Les pieds sont ancrés au sol, les longueurs des os conservées et l’orientation du personnage lissée. Le moment du contact reste celui de `attack.windup` ; règles, dégâts et cadence de combat inchangés.

Une autre cause réelle a été isolée au contrôle de pause : Three.js n’écrit pas à nouveau une piste dont la valeur reste identique. Les rotations procédurales pouvaient donc être relues comme base au rendu suivant. Le contrôleur restaure maintenant les poses natives avant l’échantillonnage puis conserve le nouvel échantillon avant de corriger les bras. Cela supprime le retour des corrections dans les images suivantes, même sur des pistes constantes et pendant les pauses. Le revers initial trop rapide a aussi été étalé : progression de pointe mesurée au maximum à 42,73 unités par image à 60 Hz sur les gestes contrôlés, contre 76,69 lors du premier essai de cette reprise.

Validation finale : `scripts/medieval_checks.py` passe 5 contrôles, dont 160 secondes de vrais combats et passages de duel, sans valeurs invalides ni perte de prise. Les gestes de tous les types et des trois personnages sont échantillonnés à 60 Hz : erreur de prise inférieure à 0,01 ; main gauche à X positif, droite à X négatif. `scripts/experience_checks.py` : 27 contrôles, vrai signal Web Audio, les deux musiques décodées, équipement, contact, garde figée, chute, aides, clavier et tactile. `scripts/duel_checks.py` : 35 contrôles de règles, modèles et navigation. Audit : 70 contrôles réussis. Aucune erreur JavaScript ; scripts Python compilés. Node indisponible : compilation et exécution JS réalisées par Chrome. Firefox/Safari non testés.

Captures inspectées : `medieval-light-frames.png`, `medieval-heavy-frames.png`, `medieval-ultimate-frames.png` (huit phases pour chaque personnage), `medieval-arena-desktop.png`, `medieval-arena-mobile.png`. Rapports : `medieval-results.json`, `experience-results.json`, `duel-results.json`, `audit-results.json`. README, tâches et notices actualisés, archive reconstruite en vérifiant la présence du nouveau contrôleur, du préparateur, des tests, de la licence et de la musique de combat. Les aides ? de la demande initiale restent disponibles.
