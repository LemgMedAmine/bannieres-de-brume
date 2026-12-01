# Principes de code — p5.js et Steering Behaviors

Date de synthèse : **24 novembre 2026**.

Ce guide rassemble les règles du dépôt et les enseignements tirés de ses exemples. Il peut être conservé, partagé ou fourni à un assistant avant un futur développement en JavaScript avec p5.js et les Steering Behaviors de Craig Reynolds.

Les **règles obligatoires** viennent des consignes du projet. Les **conventions observées** décrivent des solutions à préserver lorsque le scénario concerné les utilise. Les **recommandations déduites** servent à guider les nouveaux développements ; elles ne signifient pas que tous les anciens sketches les respectent déjà.

## 1. Règles obligatoires d'architecture

### Une classe par fichier

- Définir au maximum une classe par fichier, sauf classe interne strictement liée à son implémentation.
- Nommer les classes en `PascalCase` et leurs nouveaux fichiers en `camelCase` : `Vehicle` dans `vehicle.js`, `Missile` dans `missile.js`.
- Séparer les responsabilités : simulation, affichage, interface et gestion du scénario.
- Conserver l'organisation autonome des sketches du dépôt, sans introduire de bundler pour une modification courante.

### Un modèle de mouvement commun : Vehicle

- Tout élément graphique animé ou potentiellement mobile doit être une instance de `Vehicle` ou une sous-classe.
- Tout objet spécialisé doit hériter de `Vehicle`, directement ou par une classe intermédiaire.
- Cela concerne notamment les joueurs, ennemis, avions, missiles, particules, cibles, obstacles, bonus, textes animés et segments de serpent.
- Un obstacle initialement immobile mais susceptible de bouger suit la même règle. Il peut rester à vitesse nulle tant qu'il est fixe.
- Les déplacements passent par les forces de steering et l'intégration physique. Éviter les modifications directes de position dans `draw()`, hors initialisation et gestion explicite des bords ou téléportations.

### Chargement des scripts

Charger dans cet ordre :

1. p5.js et les extensions nécessaires ;
2. les classes de base ;
3. les sous-classes et leurs dépendances ;
4. `sketch.js`, ou le script principal équivalent.

Chaque sketch possède sa propre version de `Vehicle`. Vérifier ses paramètres, propriétés et signatures avant de réutiliser du code d'un autre dossier.

## 2. Pipeline physique et séparation des responsabilités

Le modèle distingue trois niveaux :

| Niveau | Responsabilité | Exemple |
| --- | --- | --- |
| Sélection d'action | Choisir le but selon la situation | Patrouiller, poursuivre, fuir |
| Steering | Calculer les forces qui servent ce but | Seek, Arrival, évitement |
| Locomotion | Transformer les forces en mouvement | Accélération, vitesse, position |

Le pipeline à conserver est :

```text
Comportements → applyBehaviors() → applyForce() → update() → show()
```

- Un comportement retourne un `p5.Vector` limité à `maxForce`, sans appeler lui-même `applyForce()` ni modifier l'accélération accumulée.
- `applyBehaviors()` choisit ou combine les forces, applique les poids et appelle `applyForce()`.
- `applyForce()` accumule les contributions dans `acc` ; une masse différente de 1 demande de convertir la force en accélération.
- `update()` effectue l'intégration physique.
- `show()` affiche l'entité avec un état graphique isolé.
- Si aucune correction n'est nécessaire, un comportement d'évitement ou de suivi peut retourner un vecteur nul.

Pour le modèle du dépôt à masse unitaire, l'intégration est :

```js
this.vel.add(this.acc);
this.vel.limit(this.maxSpeed);
this.pos.add(this.vel);
this.acc.set(0, 0);
```

Combiner les contributions avant **une seule intégration par entité et par pas de simulation**. Pour un serpent, chaque segment possède sa propre intégration.

La formule habituelle du steering est la différence entre la vitesse désirée et la vitesse actuelle, limitée à `maxForce`. Certaines constructions, notamment le Wander retenu dans ce dépôt, produisent directement une direction de force à limiter.

## 3. Choisir le comportement adapté

| Comportement | Usage et principe |
| --- | --- |
| Seek | Aller vers une position ; peut dépasser la cible. |
| Flee | Se diriger à l'opposé d'une cible. |
| Arrival | Aller vers la cible en réduisant la vitesse dans une zone de freinage. |
| Pursuit | Prédire la position future d'une cible mobile, puis la poursuivre. |
| Evasion | Fuir la position future prédite d'un poursuivant. |
| Offset Pursuit | Passer près d'une cible mobile avec un décalage pour éviter de la percuter. |
| Wander | Produire une errance cohérente par de petites perturbations persistantes de direction. |
| Obstacle Avoidance | Anticiper les obstacles menaçant la trajectoire et dévier pour les éviter. |
| Path Following | Prédire la position future, la projeter sur le chemin et corriger la trajectoire si nécessaire. |
| Wall Following | Maintenir une distance par rapport à un mur. |
| Containment / Boundaries | Garder l'entité dans une zone autorisée. |
| Flow Field Following | Suivre la direction locale d'un champ de vecteurs. |
| Unaligned Collision Avoidance | Prédire les rapprochements dangereux entre agents aux trajectoires différentes. |
| Separation | Éloigner l'entité de ses voisins proches. |
| Cohesion | Rejoindre le centre moyen des voisins perçus. |
| Alignment | Adapter sa vitesse ou sa direction à celles de ses voisins. |
| Flocking | Combiner séparation, cohésion et alignement. |
| Leader Following | Rejoindre une position derrière le leader, dégager son passage et éviter les autres suiveurs. |

Autres comportements décrits dans les références du projet : **Interpose** (se placer entre deux agents), **Shadow** (suivre et aligner son mouvement), **Docking** (arriver avec une orientation imposée), **Hide** (chercher un abri), **Explore / Forage** (explorer ou rechercher des ressources).

### Combiner les comportements

- **Somme pondérée** : combiner les forces selon leurs poids, puis borner la résultante selon le modèle physique retenu.
- **Priorité** : donner la main au comportement critique lorsqu'il demande une correction, par exemple l'évitement d'une collision.
- **Commutation d'état** : changer de mode selon la situation, par exemple passer de la patrouille à la fuite.
- **Prioritized dithering** : évaluer certains comportements de façon probabiliste selon leur priorité, lorsque le coût de calcul le justifie.

Des forces opposées peuvent s'annuler dans une somme pondérée. Une priorité explicite peut être préférable pour un danger immédiat. La fuite réagit à une menace ; l'évitement d'obstacle vérifie si la trajectoire risque effectivement de rencontrer cet obstacle.

## 4. Organisation et performance p5.js

### Répartir le travail dans le cycle de vie

| Fonction | Travail à effectuer |
| --- | --- |
| `preload()` | Charger images, polices, sons et données nécessaires au démarrage. |
| `setup()` | Créer le canvas et les instances, préparer les ressources et mettre les références DOM en cache. |
| `draw()` | Simuler et afficher avec le moins de travail répétitif possible. |

### Réduire les calculs et allocations

- Comparer les distances au carré dans les recherches de voisins et les collisions : `dx * dx + dy * dy < rayon * rayon`.
- Utiliser `magSq()` lorsqu'une longueur exacte n'est pas nécessaire.
- Éviter les allocations répétées de vecteurs dans les boucles critiques : `copy()`, `createVector()` et les variantes statiques qui créent un résultat.
- Réutiliser les vecteurs temporaires ou calculer sur leurs composantes lorsque cela améliore un chemin fréquent.
- Pour de grandes populations, limiter les recherches de voisinage avec une grille spatiale ou un Quadtree.
- Optimiser d'abord l'algorithme ; mesurer le coût avant de micro-optimiser.
- Dans les goulots d'étranglement, envisager les fonctions natives `Math.*`, en conservant les conventions d'angles du sketch.

### Préparer et réutiliser les ressources

- Pré-calculer les textures statiques, découpes de sprites et couleurs réutilisées.
- Redimensionner les images une seule fois lorsque c'est possible.
- Réutiliser les surfaces `createGraphics()` et les ressources de shaders.
- Borner les traînées, phases d'animation et collections d'effets temporaires.
- Libérer les ressources devenues inutiles ; dans les exemples TensorFlow, préserver les usages de `tf.tidy()` et `dispose()`.

### Isoler le rendu et mesurer

- Encadrer chaque `show()` par `push()` et `pop()` pour isoler styles et transformations.
- Avec les API natives Canvas, isoler aussi le contexte avec `save()` et `restore()` lorsque nécessaire.
- Mesurer les FPS et profiler les zones coûteuses ; viser 30 à 60 FPS stables selon la charge.
- Retirer les `console.log()` et `print()` des chemins exécutés fréquemment.
- Préférer les fonctions nommées dans les chemins critiques pour faciliter le profilage.
- Utiliser la distribution minifiée de p5.js pour les démonstrations. Envisager `p5.disableFriendlyErrors = true` pour un sketch stable lorsque les vérifications du Friendly Error System pèsent sur les performances.

## 5. Interface, debug et robustesse

### Contrôles

- Mettre les références DOM en cache ; actualiser les paramètres depuis les événements des contrôles.
- Garder cohérents le libellé, la valeur affichée et le paramètre réellement utilisé.
- Propager les réglages aux entités existantes et aux nouvelles instances.
- Conserver autant que possible les instances existantes lors d'un changement de quantité.
- Éviter les mises à jour DOM lorsque la valeur n'a pas changé.
- Empêcher les clics ou glissements sur le panneau de déclencher les interactions du canvas.

### Mode debug

- Prévoir un état partagé, généralement `Vehicle.debug`, désactivé au démarrage.
- Synchroniser la case à cocher et le raccourci `D` / `d`.
- Respecter les règles de focus du sketch, notamment la protection de la saisie dans les champs.
- Afficher les vecteurs, rayons de détection, zones de freinage et constructions géométriques utiles au diagnostic.
- Préserver les visualisations explicitement demandées hors debug par les spécifications locales.

### Stabilité numérique et temporelle

- Gérer les vecteurs nuls, distances nulles, dénominateurs proches de zéro et résultats non finis.
- Protéger les prédictions d'interception contre les `NaN` et conserver une solution de repli.
- Conserver le dernier cap valide lorsque l'entité s'arrête.
- Restaurer les paramètres de base après un boost temporaire de vitesse ou de force.
- Préserver la gestion locale des durées de vie, délais et jauges avec `millis()` ou `deltaTime`.
- Pour les effets Web Audio concernés, conserver le démarrage sur interaction utilisateur.

## 6. Conventions particulières observées

Ces repères concernent les exemples cités. Ils ne doivent pas être imposés à tous les scénarios sans examiner leurs besoins.

| Exemple | Convention à préserver |
| --- | --- |
| `4-Wander` | Cercle projeté devant le véhicule, angle perturbé progressivement, force directe vers le point du cercle limitée à `maxForce`, et debug géométrique. |
| `2-PursueEvade` | Interception protégée contre les résultats invalides, gestion des verrous multiples, paramètres temporaires restaurés et effets distincts pour impact et expiration. |
| `3-Arrival` | Segments suivant leur prédécesseur avec Arrival, espacement et cap stable à l'arrêt ; réutilisation des fragments de texte et des ressources graphiques. |
| `5-3-PathFollowingComplex` | La tête combine suivi de chemin et séparation ; les anneaux combinent arrivée et séparation. Les segments du serpent courant sont exclus de son voisinage de séparation, tandis que les autres serpents et véhicules restent pris en compte. |
| Exemples de neuroévolution | Préserver la gestion des générations, des capteurs et du cycle de vie des modèles TensorFlow lors d'une modification ciblée. |

Certains anciens exemples ont plusieurs classes par fichier ou des classes `Boid`, `Car` ou `Rocket` sans héritage de `Vehicle`. Ces écarts historiques ne définissent pas la convention des nouveaux développements. Les refontes générales doivent faire l'objet d'une demande explicite.

## 7. Méthode de travail et vérification

Avant de modifier un sketch :

1. Lire les consignes du projet, l'architecture, les bonnes pratiques p5.js et la dernière passation.
2. Lire sa spécification et ses fichiers réels, notamment sa classe `Vehicle` et son `index.html`.
3. Identifier les comportements, paramètres, contrôles et tests concernés.
4. Préserver les autres sketches et éviter les refontes sans rapport avec la demande.

Avant de terminer :

- Vérifier la syntaxe des fichiers JavaScript modifiés, lorsque Node.js est disponible : `node --check "chemin/du/fichier.js"`.
- Pour une modification du suivi de chemin complexe, exécuter les tests existants : `node --test 5-3-PathFollowingComplex/tests/*.test.mjs`.
- Vérifier dans le navigateur les changements visuels ou interactifs lorsque l'environnement le permet.
- Indiquer précisément les vérifications effectuées et celles qui restent à faire. Un contrôle syntaxique ne valide pas le comportement visuel.
- Maintenir les marqueurs `[TODO]`, `[CURRENT]` et `[DONE]` dans les titres des tâches selon leur état réel.
- Actualiser `README.md` après une évolution significative et ajouter une passation dans `HANDOFF.md` en fin de session.
- Le script `scripts/update-readme.sh` synchronise la table des sketches ; compléter le journal des évolutions si nécessaire.

## 8. Checklist réutilisable

- [ ] Une classe maximum par fichier et noms cohérents.
- [ ] Entités spécialisées et graphiques potentiellement mobiles fondées sur `Vehicle`.
- [ ] Comportements retournant des forces bornées, sans application directe.
- [ ] Orchestration des forces avant une seule intégration par entité ou segment.
- [ ] Vitesse limitée et accélération remise à zéro après intégration.
- [ ] Rendu isolé, références DOM en cache et ressources réutilisées.
- [ ] Voisinage et collisions adaptés à la taille de la population.
- [ ] Cas numériques limites et arrêt des entités pris en compte.
- [ ] Paramètres et debug synchronisés entre interface et simulation.
- [ ] Vérifications réalisées décrites et documentation à jour.

## 9. Consigne courte à fournir à un futur assistant

> Pour ce projet JavaScript/p5.js utilisant les Steering Behaviors de Craig Reynolds, respecte une classe maximum par fichier. Tout élément graphique animé ou potentiellement mobile est un Vehicle ou une sous-classe ; tout objet spécialisé hérite de Vehicle. Les comportements retournent des forces p5.Vector limitées à maxForce ; applyBehaviors() les orchestre, applyForce() les accumule et update() intègre le mouvement une seule fois par entité ou segment. Isole le rendu avec push()/pop(), mets les références DOM en cache, limite les allocations et utilise les distances au carré dans les boucles critiques. Vérifie la version locale de Vehicle, préserve les conventions du sketch, traite les cas numériques limites, synchronise les contrôles et le debug. Lis les spécifications, effectue les vérifications adaptées, puis actualise README.md et HANDOFF.md. Les écarts historiques ne justifient pas leur reproduction dans les nouveaux développements.

## Références du dépôt

- [AGENTS.md](./AGENTS.md) — Consignes de travail et mémoire du projet.
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Architecture et catalogue détaillé des comportements.
- [P5JS_BEST_PRACTICES.md](./P5JS_BEST_PRACTICES.md) — Conventions et optimisation p5.js.
- [HANDOFF.md](./HANDOFF.md) — Historique des décisions et état de reprise.
- [README.md](./README.md) — Inventaire et évolutions des sketches.

Ce guide est une synthèse réutilisable. Lorsqu'il est copié dans un autre projet, adapter les références de fichiers et les conventions particulières à ce nouveau contexte.
