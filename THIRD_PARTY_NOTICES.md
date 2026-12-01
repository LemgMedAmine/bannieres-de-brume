# Ressources tierces

## p5.js

- Fichier : `vendor/p5.min.js`.
- Version : 1.11.11, conservée sans modification.
- Distribution utilisée : https://cdn.jsdelivr.net/npm/p5@1.11.11/lib/p5.min.js
- Projet et sources : https://github.com/processing/p5.js/tree/v1.11.11
- Licence : GNU Lesser General Public License, version 2.1 ; les mentions de licence incluses dans la distribution sont conservées.

Les planches de marche de `assets/sprites/`, la planche de repos `idle.png` et les atlas de décor `assets/environment/materials.png` et `props.png` ont été générés avec l’outil intégré `image_gen.imagegen`. Les prompts sont conservés dans `assets/sprites/prompts.json` et `assets/environment/prompts.json`. L’assemblage des cartes, les règles et les interfaces sont produits dans les sources du projet. Playwright et greenlet, installés dans `.tools/python` pour la vérification, ne sont pas requis pour jouer et ne sont pas inclus dans l’archive du jeu.


## Three.js et Draco ? rendu du duel

- Three.js **0.170.0**, licence MIT, conserv?e dans `vendor/THREE-LICENSE.txt` ; source : https://github.com/mrdoob/three.js/tree/r170.
- Modules locaux : three.module.js, GLTFLoader.js, DRACOLoader.js, BufferGeometryUtils.js, SkeletonUtils.js. Seuls les chemins d?import sont adapt?s pour une distribution sans bundler.
- D?codeur Draco fourni avec cette version de Three.js : draco_wasm_wrapper.js, draco_decoder.wasm et draco_decoder.js ; licence Apache 2.0 conserv?e dans `vendor/DRACO-LICENSE.txt`. Projet : https://github.com/google/draco.

## Chevaliers d?taill?s AutoSprite ? CC0 1.0

Mod?les GLB et textures int?gr?es distribu?s par AutoSprite sous CC0 1.0 :

- **Silver Knight** : https://www.autosprite.io/free-3d-models/silver-knight ? A?lis et soldats alli?s.
- **Azure Champion** : https://www.autosprite.io/free-3d-models/azure-champion ? Ka?l.
- **T1 Sentinel** : https://www.autosprite.io/free-3d-models/t1-sentinel ? Varkhan et soldats adverses.

Les pages source pr?cisent que ces mod?les ont ?t? cr??s avec AutoSprite. Les fichiers complets et deux versions all?g?es sont dans `assets/models/`. Les aper?us WebP du fournisseur sont conserv?s avec les mod?les ; ils ne remplacent pas le rendu 3D du jeu. Provenance, tailles et empreintes SHA-256 : `assets/models/sources.json`. Aucune connexion distante pendant le jeu. Les ?p?es, boucliers et ornements ajout?s, le raccordement des animations et le d?cor sont produits dans le code du projet.

## Bande-son médiévale et bruitages — 29 novembre 2026

Les synthèses de la première intégration sont remplacées par des compositions médiévales et des bruitages sous **CC0 1.0**. Les fichiers sont distribués localement ; aucun service musical n’est appelé pendant le jeu. Le manifeste `assets/audio/manifest.json` donne les URL sources, téléchargements et empreintes SHA-256 ; `scripts/prepare_medieval_audio.py` documente les découpes, normalisations, ralentissement du coup lourd et mixage de l’ambiance.

- **RandomMind** : « Medieval: The Old Tower Inn » (boucle d’accueil), « Medieval: Battle » (combat), « Medieval: Victory Theme » et « Medieval: Defeat Theme » (extraits de résultat). Licence CC0 accordée par l’auteur sur chaque page : https://opengameart.org/content/medieval-the-old-tower-inn ; https://opengameart.org/content/medieval-battle ; https://opengameart.org/content/medieval-victory-theme ; https://opengameart.org/content/medieval-defeat-theme.
- **StarNinjas** : « 20 Sword Sound Effects (Attacks and Clashes) », coups d’épée et entrechocs, créés avec des enregistrements de couteaux puis édités. CC0 : https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes. Profil : https://opengameart.org/users/starninjas.
- **Kenney / Kenney Vleugels** : « RPG Audio / 50 RPG sound effects », sons de pages, tissus, pas, bois et grincements. CC0 : https://kenney.nl/assets/rpg-audio ; copie de distribution : https://opengameart.org/content/50-rpg-sound-effects. La licence du pack est conservée dans `assets/audio/KENNEY-LICENSE.txt`.
- **artisticdude** : « RPG Sound Pack », dégainage, bruissement de cotte de mailles, gestes d’armes et effets magiques. CC0 : https://opengameart.org/content/rpg-sound-pack.

Les effets de bouclier et d’ambiance sont des assemblages de ces enregistrements. Les sons ne sont pas présentés comme des enregistrements historiques ni comme de nouvelles compositions originales du projet. Les remerciements aux auteurs sont conservés malgré l’absence d’obligation d’attribution sous CC0.
