# Vérifications par étape

## [DONE] 20. Menu principal, titre formé par des soldats et interface allégée
- Accueil avec Jouer/Reprendre, Simulation IA, Créer un niveau, choix de carte et aide ; retour au menu sans réinitialisation de la partie.
- Titre échantillonné en positions de lettres, soldats LetterSoldier héritant de Vehicle, Arrival, évitement de la souris, dispersion/rassemblement et mouvement réduit.
- Terrain sur toute la largeur, panneau tactique fermé par défaut et trois onglets Armée/Formations/IA ; HUD compact et cadrage de l’armée au déploiement sur mobile.
- Simulation organisée en Session/Réglages/Cerveau ; éditeur en Carte/Armées/Variables, fichiers repliés et groupe Wander ciblé.
- Vérifications de la formation physique du titre, rendu sans mutation, gel de la partie, nouveaux parcours souris/clavier/tactiles et anciennes fonctions ; captures, documentation et archive.
- Résultat : 23 contrôles du menu/titre, 98 tests de simulation, 61 interface, 25 placement/tactile, 47 combat/caméra, 17 dragon, 30 siège/DEV, 20 laboratoire, 19 simulation visible, 21 scénarios et 62 structurels réussis. Aucune erreur JavaScript, captures inspectées ; nouveaux menus, guide, passation et archive livrés.

## [DONE] 19. Éditeur de niveaux et variables de simulation
- Terrain vierge ou copie de carte, camps/châteaux/cœur/dragon, murs, eau, ponts praticables, rochers, bosquets, balises et zone de déploiement ; glissement, coordonnées, gomme et annulation.
- Bibliothèque de niveaux, duplication/suppression, JSON et persistance ; effectifs par camp, terrain, météo, difficulté et défense adaptative.
- 133 paramètres : les 90 variables DEV plus steering/Wander, IA, météo, coefficients du score, graine et amplitude des mutations ; comportements forcés par camp pour les exercices.
- Simulation et Worker appliquent les règles du scénario à chaque essai ; meilleur cerveau séparé par niveau, reprise des poids d’une série et test unique sans mutation.
- Validation physique, curseurs et placements réels dans Chrome, deux générations sur un niveau créé, isolation de la campagne et du champion standard ; captures bureau/mobile, documentation et archive.
- Résultat : 98 tests de simulation, 21 contrôles de scénarios, 19 du mode visible, 20 du laboratoire, 30 siège/DEV, 47 combat/caméra, 17 dragon, 61 interface et 60 structurels réussis. JSON, persistance, mutations dès la première génération et test sans mutation validés, aucune erreur JavaScript.

## [DONE] 18. Mode Simulation IA visible et distinct
- Accès direct « Simulation IA » dans la navigation ; vue de bataille dédiée, lancer/pause/reprise et pas unique.
- Enchaînement réel des cerveaux et générations à l’écran ; élite intacte, copies mutées, sauvegarde automatique et utilisation du meilleur en partie.
- Réseau neuronal actif, décisions et formations, score courant, classement et historique ; curseurs population/durée/mutations/vitesse, nouveau cerveau aléatoire.
- Vue d’ensemble complète, suivi de l’armée, zoom et minicarte ; retour à la partie figée et reprise de la série conservée.
- Contrôles navigateur dédiés, captures bureau/mobile, non-régression des commandes et de la caméra ; documentation et archive actualisées.
- Résultat : 89 tests de simulation, 19 contrôles du mode visible, 47 de combat/caméra, 61 d’interface, 20 du laboratoire et 58 structurels réussis. Une population réelle est évaluée jusqu’à la deuxième génération ; sauvegarde, mutations, retour à la partie et utilisation effective du meilleur validés, sans erreur JavaScript.

## [DONE] 17. Mode auto neuronal, évolution et défi adaptatif
- Réseau 20 → 16 → 12, huit tactiques et quatre formations ; ordres physiques, observation des ennemis visibles et reprise manuelle immédiate.
- Cinquième carte à défense adaptative : contres des rangs serrés, des tireurs et des flancs ; siège et 100 soldats par camp.
- Vraies simulations dans un Worker partagé avec le moteur du jeu ; graines communes, élite intacte, mutations, courbes et validation séparée.
- Laboratoire avec curseurs, pause/reprise/arrêt, relecture, JSON et sauvegarde du meilleur cerveau.
- Corriger le dragon masqué par la visibilité : vol Wander dès la préparation, grandes zones de patrouille et bouton de recentrage avant collecte.
- Résultat : 89 tests de simulation, 20 contrôles auto, 57 structurels et toutes les suites antérieures réussis. 3 générations de 8 cerveaux réellement exécutées ; champion validé avec 2 victoires sur 3 graines distinctes et une victoire reproduite dans le vrai jeu p5. Captures inspectées, documentation et archive actualisées.

## [DONE] 16. Drakes élémentaires, châteaux et mode développeur complet
- Générer quatre atlas de drakes adaptés aux cartes, avec six poses de vol, et six modèles de châteaux ; intégrer et vérifier la transparence.
- Deux châteaux physiques par carte, ciblage clic/toucher, mêlée, projectiles, défenses, dégâts et victoire/défaite par destruction.
- Mode DEV/F2 : 90 curseurs, valeurs numériques, camps/classes/dragon/châteaux/projectiles ; modification en direct, presets JSON et persistance.
- Vérifier les cinq classes en siège, les morts de commandants, les dégâts de zone, les statistiques réelles et le mobile ; actualiser documentation et archive.
- Résultat : 81 tests de simulation, 30 contrôles de modèles/siège/développement, 17 du dragon, 61 d’interface, 25 de placement, 47 de combat/caméra, 13 de passage/E, 11 d’animations/impacts et 47 structurels réussis, sans erreur JavaScript. Quatre atlas de vol RGBA, six états de châteaux, victoire par siège et 90 curseurs intégrés ; JSON, persistance, mobile, captures, aide, README, HANDOFF et archive actualisés.

## [DONE] 15. Dragon Wander, cœur récupérable et armées de 100 soldats
- 100 soldats plus un commandant par camp, budget adapté et recrutement plafonné.
- Dragon volant avec Wander, détection des deux camps, attaques aléatoires et souffles de zone.
- Cœur accessible sur chaque carte ; collecte par une unité alliée, dragon apaisé et pouvoir unique sur R.
- Boule de feu géante ciblée à la souris ; bouton et visée tactile, pause, annulation et Maj+R pour former.
- Tests physiques, contrôles Chrome souris/tactiles, captures, documentation et archive.
- Résultat : 71 tests de simulation, 17 contrôles du dragon souris/tactiles, 61 d’interface, 25 de placement, 47 de combat/caméra, 13 de passage/E, 11 d’animations/impacts et 38 structurels réussis, sans erreur JavaScript. Collecte par marche réelle, Wander borné, attaques des deux camps, feu unique et protection alliée vérifiés ; captures inspectées, aide, README, HANDOFF et archive actualisés.

## [DONE] 14. Animations d’attaque et effets de combat
- Gestes distincts pour les cinq classes, anticipation et retour en garde ; charge accentuée.
- Sang orienté, traces au sol, étincelles, recul visuel, explosions, projectiles et chute des unités.
- Respect de la pause, du brouillard, des cadences et du plafond d’effets ; rendu sans mutation.
- Vérifications physiques et visuelles dans Chrome, documentation et archive.
- Résultat : 60 tests de simulation, 11 contrôles d’animations/impacts, 61 d’interface, 25 de placement, 47 de combat/caméra, 13 de passage/E et 35 structurels réussis, sans erreur JavaScript. Captures des gestes, impacts et corps inspectées ; documentation et archive actualisées.

## [DONE] 1. Socle et conformité
- p5.js local, sans bundler ; une classe par fichier.
- Vehicle commun ; forces p5.Vector bornées ; intégration unique et état graphique isolé.
- Validation : tests physiques et audit de structure avant l'étape 2.
- Résultat : 6/6 tests exécutés dans Chrome, aucune erreur JavaScript (artifacts/core-results.json).

## [DONE] 2. Terrain, troupes et combat
- Quatre cartes conçues à la main, navigation, obstacles, combat, six météos.
- Validation : accessibilité des objectifs, simulation des combats et multiplicateurs.
- Résultat : 11/11 tests Chrome ; 1 200 pas physiques par carte, chemins accessibles, aucun contact invalide ni valeur non finie.

## [DONE] 3. Commandement et interface
- Recrutement, progression, déploiement, formations libres par groupe, caméra, réglages, debug.
- Validation : interactions dans Chrome, synchronisation et sauvegarde.
- Résultat : 15 tests de simulation et 21 contrôles d'interface réussis ; captures bureau et mobile inspectées.

## [DONE] 4. Contrôle final et passation
- Campagne et régression, captures, README et HANDOFF.
- Décrire les résultats réels et limites sans confondre syntaxe et validation visuelle.
- Résultat : 16 tests de simulation, 33 contrôles d'interface, 24 contrôles structurels réussis ; scripts Python compilés. Traversées de 120 s simulées sur chaque carte et sauvegarde après rechargement vérifiées. README et HANDOFF livrés.

## [DONE] 5. Refonte graphique demandée : retrait du pixel art
- Personnages illustrés en haute résolution, huit poses de marche, armures et tissus ombrés, chevaux articulés.
- Terrains naturels, chemins courbes, arbres, rochers, eau, ponts et murs redessinés ; lissage et densité d’écran adaptée.
- Interface plus lisible, vrai aperçu des cartes ; jeu et sauvegardes conservés.
- Résultat : 16 tests de simulation, 33 contrôles d’interface et 25 contrôles structurels réussis. Captures bureau et campagne inspectées ; README, HANDOFF et archive mis à jour.

## [DONE] 6. Vrais sprites générés et détaillés
- Générer cinq planches transparentes de huit poses : commandant, fantassin, archer, mage et cavalier.
- Remplacer les personnages dessinés par code par les images générées, chargées dans preload().
- Vérifier l’alpha, les découpes, les portraits, les deux camps et les animations dans Chrome.
- Mettre à jour l’archive, les prompts et la passation.
- Résultat : cinq PNG RGBA de 1 774 × 887 px intégrés ; huit poses par classe, deux camps ; 16 tests de simulation, 37 contrôles d’interface et 30 contrôles structurels réussis. Aperçu et capture du jeu inspectés.

## [DONE] 7. Décors générés et poses immobiles
- Textures détaillées pour les quatre biomes, eau, routes, arbres, rochers et ruines.
- Vraies poses de garde : pieds au sol, cheval au repos ; état distinct de la marche.
- Vérifier la transparence, l’ancrage, les transitions et les quatre terrains dans Chrome.
- Mettre à jour README, HANDOFF, prompts et archive.
- Résultat : deux atlas de décor générés et cinq poses de repos dédiées intégrés ; crêtes naturelles mises en cache ; 16 tests de simulation, 46 contrôles d’interface et 33 contrôles structurels réussis. Captures des cartes et du repos inspectées, documentation et archive actualisées.

## [DONE] 8. Météo visuelle et fluidité
- Mesurer la simulation, le rendu et les frames dans Chrome avant modification.
- Améliorer les six ambiances météo, conserver leurs effets de jeu et les poses de repos.
- Optimiser les chemins coûteux et accélérer la cadence visuelle sans changer la vitesse du combat.
- Vérifier contrôles, météo, pause, interpolation, performances et captures ; actualiser la passation.
- Résultat : 20 tests de simulation, 61 contrôles d’interface et 34 contrôles structurels réussis ; six captures météo inspectées. Référence/final sur 57 unités : pluie, A* 330→57, CPU simulation 0,571→0,359 ms pour deux pas, rendu 1,144→0,798 ms ; médiane des images inchangée sur cette machine. Documentation et archive actualisées.

## [DONE] 9. Déplacement au clic/toucher et formation activable
- Clic/toucher du terrain pour donner une destination, sélection conservée et commandant par défaut.
- Placement individuel ou en groupe par clic et glissement, uniquement dans le camp allié.
- Formation préparée séparément, puis rassemblement physique autour du commandant après activation, y compris avant bataille.
- Vérifier souris, tactile, obstacles, priorité des ordres et absence de combat pendant la préparation ; actualiser README et HANDOFF.
- Résultat : 28 tests de simulation, 61 contrôles d’interface, 25 contrôles souris/tactiles et 35 contrôles structurels réussis ; aucune erreur JavaScript. Cinq captures de placement/formation inspectées, cadrage initial adapté aux petits écrans, documentation et archive actualisées.

## [DONE] 10. Commandes contextuelles de combat et caméra bornée
- Cliquer/toucher un ennemi visible : cible persistante, poursuite, attaque à portée ; nouvel ordre immédiatement prioritaire.
- Vérifier dégâts de mêlée, tirs, changement de cible, mort et perte de visibilité, souris et tactile.
- Agrandir les quatre plans à 4 800 × 3 300, conserver les passages et aligner collisions, décors et minicarte.
- Caméra libre/verrouillée bornée à la surface visible ; zoom minimum adapté à la fenêtre, exploration aux bords.
- Vérifier les quatre terrains, les bords et coins à plusieurs formats ; captures, README, HANDOFF et archive.
- Résultat : 38 tests de simulation, 61 contrôles d’interface, 25 contrôles de placement souris/tactiles, 35 contrôles de combat/caméra et 35 contrôles structurels réussis ; aucune erreur JavaScript. Dégâts réels des cinq classes, attaques par clic gauche/droit/toucher, cadre borné, cartes à 2,25 fois la surface initiale et captures inspectées ; documentation et archive actualisées.

## [DONE] 11. Bouton Charger pour toute l’armée
- Bouton visible sur ordinateur et téléphone, charge générale indépendante de la sélection ; raccourci F.
- Chaque unité avance, choisit les ennemis rencontrés et combat à sa portée ; nouveaux ordres individuels prioritaires.
- Depuis la préparation, Charger lance directement la bataille ; en pause, l’ordre attend la reprise.
- Vérifier déplacement sans cible initiale, acquisition, dégâts, souris/tactile et absence de débordement ; actualiser la passation et l’archive.
- Résultat : 41 tests de simulation, 61 contrôles d’interface, 25 de placement souris/tactiles, 42 de combat/caméra et 35 structurels réussis. Bouton nommé visible aux trois formats, clic/tap/F, mouvement de toute l’armée et dégâts de troupes indépendantes vérifiés ; captures bureau/mobile inspectées, README, aide, HANDOFF et archive actualisés.

## [DONE] 12. Orientation cohérente des unités
- Aligner les unités rangées sur le commandant et stabiliser la garde au repos.
- Regarder la cible pendant les attaques et le repli, suivre le déplacement pendant la marche.
- Orienter les deux camps face à face au départ et conserver les sprites natifs existants.
- Vérifier rassemblement réel, changement de direction du chef, tirs, repli et absence de mutation au rendu ; actualiser documentation et archive.
- Résultat : 46 tests de simulation, 61 contrôles d’interface, 25 de placement souris/tactiles, 47 de combat/caméra et 35 structurels réussis ; aucune erreur JavaScript. Rangs stabilisés à droite/gauche inspectés en capture, portraits et poses conservés, README, HANDOFF et archive actualisés.

## [DONE] 13. Passage prioritaire du chef et contournement en charge
- Leader Following : anticipation du couloir du chef, écartement temporaire puis retour physique dans son dos.
- Formation orientée par le dernier cap valide du commandant ; Offset Pursuit / Arrival, séparation, A* et priorité aux obstacles.
- Mode charge activable par E : contournement local du commandant, sans écartement ni rappel en formation ; E pour reformer.
- Debug géométrique, contrôles, tests physiques et navigateur, puis README, HANDOFF et archive actualisés.
- Résultat : 54 tests de simulation, 61 contrôles d’interface, 25 de placement souris/tactiles, 47 de combat/caméra, 13 de passage/E et 35 structurels réussis. Traversée réelle des rangs, retour dans le dos, contournement avec chef mobile/immobile, côté libre près d’un mur, E/bouton/pause/focus et pureté du rendu vérifiés ; captures inspectées, documentation et archive actualisées.

## Duel 3D ? 26 novembre 2026

- [x] Mode WebGL local isol? de la bataille et de sa simulation.
- [x] Commandants articul?s avec ?p?e, bouclier, animations, plaine et deux arm?es de soutien.
- [x] Manuel, auto, simulation successive ; s?lection A?lis / Ka?l.
- [x] PV, mana au combat, comp?tences, r?cup?ration, combos, parade et esquive.
- [x] Boss adaptatif fond? sur les observations manuelles, profil persistant et difficult? progressive.
- [x] Interface bureau et tactile, pause, reprise, retour au menu, historique.
- [x] Tests combat et navigateur d?di?s dans tests/duelTests.js et scripts/duel_checks.py.

## Refonte des mod?les du duel ? 26 novembre 2026

- [x] Remplacer les personnages g?om?triques par trois chevaliers GLB textur?s avec squelettes.
- [x] Raccorder les animations de combat, les armes et les boucliers aux articulations.
- [x] Remplacer les soldats de fond par les variantes d?taill?es all?g?es et instanci?es.
- [x] Reflets sur les mat?riaux, ombres douces et ?clairage du nouveau rendu Three.js.
- [x] Conserver tous les modes, combats et sauvegardes ; distribuer les ressources en local.
- [x] Documenter les licences et sources, adapter les tests et actualiser l?archive.

## [DONE] Sons, combat 3D et aides — 28 novembre 2026

- [x] Générer et livrer 16 sons originaux locaux, musique et ambiance comprises.
- [x] Brancher les événements du duel et de la bataille, limiter les voix et préserver les simulations sans audio.
- [x] Volumes séparés, mode muet et préférences persistantes ; démarrage sur interaction et silence hors focus.
- [x] Corriger les prises d’épée et de bouclier sur les trois rigs, isoler le bras de garde et synchroniser les contacts.
- [x] Ajouter des icônes ? avec des explications françaises pour chaque mode, y compris le tactile.
- [x] Contrôles Chrome, captures inspectées, documentation et archive actualisées. Résultat : 27 contrôles dédiés, 35 du duel, 98 de simulation, 23 des menus, 61 d’interface, 19 de simulation visible et 69 structurels réussis ; aucune erreur JavaScript.

## [DONE] Reprise médiévale et bugs réels de l’arène — 29 novembre 2026

La livraison précédente ne répondait pas à l’ambiance sonore demandée et ses vérifications n’avaient pas détecté les soldats masqués, le mauvais côté du bras gauche et le retour des rotations corrigées dans le mélangeur.

- [x] Remplacer la musique de synthèse par deux morceaux médiévaux et des thèmes de résultat de RandomMind, sous CC0.
- [x] Remplacer les bips par des enregistrements d’armes et de Foley ; conserver sources, licences et empreintes.
- [x] Répartir les 60 soldats en demi-cercle dans le cadre de l’arène, avec les deux camps visibles sur ordinateur et mobile.
- [x] Reconstruire les gestes des deux bras sur les vrais squelettes ; corriger les côtés et le retour des rotations dans les images suivantes.
- [x] Inspecter des planches de huit phases des frappes légères, lourdes et ultimes sur les trois personnages.
- [x] Validation : 5 contrôles ciblés avec 160 secondes de combats successifs, 27 contrôles expérience, 35 de duel et 70 structurels réussis ; aucune erreur JavaScript. Captures inspectées, documentation et archive actualisées.
