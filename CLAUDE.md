# Le salon

https://thea.montaigu.org/salon/ — un client s'assoit dans le fauteuil (il pivote vers nous), souvent avec **une envie** (bulle d'images dans la bande du haut). **Aucun ordre imposé** (19/12/2026) : 0 à 2 soucis de propreté (dents, cheveux emmêlés, visage barbouillé, barbe ; rayon 🧼 ouvert en premier) et **le cœur du jeu, coiffer et maquiller**, tous ouverts dès l'arrivée, dans l'ordre qu'on veut par rayons à icône : 💇 coiffure (vignettes peintes, vaporisateur, sèche-cheveux, fer à boucler, peigne), 🎀 craies et accessoires, 💄 maquillage (palette + pinceaux, rouges à lèvres, mascara, coton), 💍 bijoux, tampons, paillettes. Tout est libre et réversible ; l'envie reproduite = grosse joie. **Bouton miroir** (bande du haut, à droite, toujours prêt) : il se voit, réagit selon ce qui est fait (encore sale : il le montre, on revient jouer), photo-flash, client suivant. **Pas de maquillage pour les hommes** (papa : `homme`, `PAS_HOMME`). Jamais de « faux ». Règles, contenu : `README.md`.

## Fichiers (où chercher)

- `game.js` : **moteur** — état (`game` : `phase` arrive | beaute (on joue : soins et beauté) | fin | depart, `vuSale`, `client`, `liste` (soucis), `faits`, `pate`, état par souci `dents` / `cheveux` / `visage` / `barbe`, `look` (beauté), `envie`, `tab`, `essais` / `aid`, `refus`), visite (`startVisit`, `nextClient`, `souci()` = ce qui se pose sur le client en % de son image, `setFace` : l'image entière ou, sur une autre coiffure, le visage `.visage` de l'expression), étagère (`buildShelf`, toujours **hors** du `Scope` de la visite via `ctx.ignore`, sinon le client suivant tue ses Draggable), réactions (`refuse`, `essai`, `fini`, `servi` : l'outil a déjà servi pendant ce glisser → pas de « non » au lâcher ; `garde` : maquillage sur un homme), gestes des soins `ACT.<outil>` (+ `ACT_BEAUTE`), fin (`fin` : `montreSale` s'il reste un souci la 1re fois ; miroir à main avec le reflet, canvas copiés, photo-flash, réaction selon `score()` ; `leave`), aide (`attendu` = `attenduSoin` ou `attenduBeaute`, `showHelp` : onglet d'abord si l'outil est dans un autre rayon).
- `beaute.js` (chargé avant `game.js`) : **la beauté** — calques du client (`calques` : `.coupe` sur la toile haute, `.visage` ×5, canvas `.craie` et `.fard`, `.cheveux-fx` masqué par les cheveux, `.cils`), masque des cheveux (`masque`, `cheveu`, `presCheveu`), repère toile (`toCv`, `pc`, `cvPct`, `cvEcran`, `trait`, `dabCheveux`, `dabDans`), rayons (`rayons`, `ouvreRayon`, `tapeOnglet`), `beaute()`, coiffure (`choisitCoupe`, `metCoupe`), `BEAUTE.spray|peigne` (relais des soins), `ACT_BEAUTE` (sèche-cheveux, fer, craie, pinceaux, rouge, mascara, coton, accessoires, bijoux, tampon, paillettes), poser/déplacer/enlever (`poseNode`, `repose`), envie (`tireEnvie`, `montreEnvie`, `envieOk`, `checkEnvie`), aide (`attenduBeaute`).
- `gestes.js` : **briques** — raccourcis, `Scope` / `later`, effets, `sound`, `frotti`, repère du client (`pt`, `pw`, `near`, `inEllipse`, `inBox`, `overClient`, `rectSpot`), glisser d'un outil `toolDrag` (pointe `TIP`, `tipOf`, `home`, `toward`).
- `content.js` : **contenu** — `CLIENTS` (4 : fille, papa, mamie, ours ; soins : `dents`, `bouche`, `levres`, `taches`, `joues`, `cheveux`, `barbe` ; beauté : `coupes`, `visage`, `paupieres`, `cils` / `oeil`, `oreilles`, `cou`, `lunettes` ; mesurés sur `<client>-ravi.webp`), `SOINS`, `ETAGERE`, `ONGLETS` (rayons et leurs 8 outils), `COULEURS`, `GODETS` (palette), `ACCS`, `BIJOUX`, `TAMPONS`, `ENVIES` (ce que chaque client peut demander), `SALETES` / `MIEL`, `SETTINGS`.
- `art.js` : **dessins** SVG : soins (`TACHE`, `NOEUD_CHEVEUX`, `MECHE`, `DENTS_SALES`, `MOUSSE`, `MOUILLE`), beauté (`BOUCLE`, `CILS`, `FORMES` des tampons, `LEVRES_D` (lèvres du sourire, découpe du rouge), `FARD_ICONE`), effets.
- `art/` : images peintes (Gemini) : clients `<client>-grimace|content|ravi|ouvre.webp` ; coiffures `<client>-coupe-<coupe>.webp` (toile +14 % en haut, +10 % de chaque côté), vignettes `<client>-v-<coupe>.webp`, masques `<client>-cheveux-<coupe>.webp`, visages `<client>-<expr>-v.webp` ; outils des soins et de la beauté ; `bg-l` / `bg-p`. `tools/peint.py [coupes|visages|beaute|…]` les fabrique depuis `art-src/` (gitignoré : planches, `coupes/<client>-<coupe>.txt` et `-1.png`) ; `tools/gemini-img.py`, `tools/cutout.py`.
- `style.css` : bande du haut (kit, 👆, envie, miroir), le salon (paysage : client | onglets en colonne + étagère 2 × 4 ; portrait : client puis onglets + étagère 4 × 2 ; `--case` ≥ 56 px, `--tab` ≥ 44 px), scène avec place au-dessus de la tête (`--arh`), calques de la beauté (z-index), miroir de la fin.
- `sounds/` : `tools/make-sounds.py [noms]` (synthèse, aucune voix ; avec des noms : seulement ceux-là). `icons/` : `tools/make-icons.js`.
- `sw.js` : hors ligne, caches `salon-<build>` ; un nouveau fichier servi va dans `FILES`. `thea-kit.js` : copie du kit, ne pas modifier ici.

## Règles du moteur

- Une visite = tout ce qu'elle lance vit dans `Scope` (s'arrête au client suivant), y compris les Draggable des accessoires posés ; attente : `later(s, fn)`. Les outils de l'étagère n'y vivent jamais.
- Coordonnées du client en % de son image : tout suit la mise en page sans calcul (rotation, zones sûres). La peinture (craie, maquillage) est dans 2 canvas de 320 px de large posés en % sur le client (`.haut`) : rien à recalculer au relayout.
- Ajouter une coiffure = `art-src/coupes/<client>-<coupe>.txt` (consigne : même image, seuls les cheveux changent) → `gemini-img.py … --ref <client>-ref.png`, l'ajouter à `COUPES` (peint.py) et `CLIENTS.<id>.coupes` (4 vignettes = 4 cases), `python3 tools/peint.py coupes`, + `sw.js`.
- Gestes tolérants : pointe de l'outil (`TIP`) avec aimant `SETTINGS.aimant` ; 2 essais manqués → seuils plus doux (`aid`) et le bouton 👆 bouge, jamais d'aide toute seule. Une tape ne déplace pas un outil (il sautille). Vignettes de coiffure : une tape (c'est un choix, comme un bouton).
- **Aucun ordre entre les soins ni avec la beauté** (Alban, 19/12/2026) : jamais de refus « pas encore ». Seul l'ordre d'un geste reste, toléré : brosse sans dentifrice → elle le prend toute seule ; verre avant brossage → une gorgée, la brosse sautille ; peigne avant spray → démêle 2× moins vite ; peigne sur barbe avant les ciseaux → les ciseaux sautillent ; nouvelle coupe → les nœuds partent. Refus (il secoue la tête) seulement si l'outil n'a rien à faire là (gant sans tache, pinceau sec, maquillage sur un homme).
- Liens de test : `#c=papa&s=barbe,dents` (premier client et ses soucis ; `s=aucun` : directement la beauté) `&e=coupe:banane,bijou:lunettes` (son envie ; `e=aucune`).

## Tester (obligatoire avant mise en ligne)

- `node tools/play-check.js [--only dents,cheveux,visage,barbe,refus,ordre,homme,beaute,suite,robuste,aide] [--size 390x844] 2>&1 | tail -20` : chaque soin joué une fois en gestes réels (souris), tolérance d'ordre, mauvais outil, tape ; `ordre` : soins dans deux ordres, aller-retour coiffure ↔ propreté, miroir encore sale, coupe sur nœuds ; `homme` : papa jamais maquillé (rayons, envie, aide, glisser) ; `beaute` : une visite complète en vrais gestes (vignette, vaporisateur + sèche-cheveux, fer, peigne, craie, fleur, pinceau sec refusé, fard, blush, rouge, mascara, coton, lunettes, tampon, paillettes, enlever un bijou, envie reproduite, miroir, client suivant) ; `suite` : 4 clients d'affilée (soins d'après `attendu()`, durée de chaque soin ≤ 6,5 s, lunettes, miroir, outils encore glissables) ; `robuste` ; aide 👆.
- `node tools/overlap-check.js 2>&1 | tail -12` : 6 tailles (soins + chaque rayon de la beauté, envie, miroir, onglets) + rotation.
- `node tools/shot.js /tmp/salon-captures` (soins), `node tools/beaute-shot.js /tmp/salon-beaute` (clients « finis »). Communs : `node ../jeux-thea/tools/{safe-area-check,relayout-check,kit-build-corner-check}.js --only salon`, `perf-check.js .` (scénario `tools/perf-scenario.js`).

## Mise en ligne

`python3 ../jeux-thea/tools/build.py .`, commit, `git push`, puis `python3 ~/.openclaw/scripts/coolify-deploy.py salon` (app Coolify `salon`, uuid `2qih1w7yzvlkqcazgglzltfi`, construite depuis le dépôt ; pas de webhook). L'app elle-même est l'affaire de Clawd.

<!-- COMMUN:DEBUT (bloc synchronisé depuis jeux-thea/docs/CLAUDE-commun.md, ne pas éditer ici) -->
## Consignes communes aux jeux de Théa

> Bloc synchronisé : source `jeux-thea/docs/CLAUDE-commun.md`. **Ne pas le modifier dans un jeu** : modifier la source, puis `python3 ../jeux-thea/tools/sync.py` (depuis un jeu) ou `python3 tools/sync.py` (depuis `jeux-thea`).
> Référence complète : `docs/FRAMEWORK.md` (copie synchronisée dans chaque dépôt). **La lire par section** (sommaire en tête), jamais en entière sans raison.

### Pour qui
Théa, **3 ans**, sur tablette. Elle ne lit pas.

### Règles de conception (Alban, non négociables) → FRAMEWORK § 3
- **Aucun texte à lire**, tout passe par l'image, l'animation et le geste.
- **Pas de voix de synthèse** (ni `speechSynthesis`, ni voix générée). Bruitages permis, mais le jeu reste compréhensible son coupé.
- **Jamais un bouton posé sur un élément de jeu**, ni un élément sur un autre (contrôlé par test).
- **Pas d'échec** : une erreur fait gigoter l'objet ou dire « non » au guide, rien de plus.
- **Gestes réalistes** : en versant, le récipient d'arrivée est en dessous ; le four s'allume avant d'enfourner ; etc.
- **Chaque geste a un résultat visible.** Déplacer un objet = le **glisser** à sa place ; une tape seule ne le déplace pas (pas de mode facile : retiré de tous les jeux le 13/12/2026). Les gestes qui sont des tapes dans la vie (couper, casser l'œuf, appuyer sur un bouton) restent des tapes (Alban, 29/11/2026).
- Grandes cibles (≈ 12 vmin min.), retour immédiat à chaque tape.
- **Toute page respecte les zones sûres via le kit** (14/12/2026 : en appli installée sur Android, la barre d'état et la barre de navigation recouvraient les écrans) : meta viewport avec `viewport-fit=cover` ; le conteneur racine et tout élément fixé au bord s'écartent de `var(--sat)` / `--sar` / `--sab` / `--sal` (définies par le kit = `env(safe-area-inset-*)`) ; hauteurs en `100dvh`, jamais `100vh` seul ; seul le décor (sans tapes) passe sous les barres. Test : `node ../jeux-thea/tools/safe-area-check.js --only <jeu>` (FRAMEWORK § 9).
- **La mise en page se recalcule via le relayout du kit, jamais figée à l'init** (14/12/2026 : en appli installée, Chrome démarre avec taille et zones sûres provisoires puis les corrige sans `resize`). Le kit surveille la géométrie (sonde `env(safe-area-inset-*)` + ResizeObserver, visualViewport, rotation, retour d'onglet…) et émet un `resize` (+ `TheaKit.onLayout(fn)`) quand elle change vraiment : tout calcul de taille en JS (colonnes, `vmin()` mis en cache, canvas, positions) se refait dans cet écouteur, **sans toucher à l'état de la partie**. Test : `node ../jeux-thea/tools/relayout-check.js --only <jeu>` (FRAMEWORK § 9).
- **Objets posés sur un tableau peint (cherche-et-trouve, trouve le chat…) : ils appartiennent à la peinture** (Alban, 06/12/2026). Taille selon la profondeur (petit au fond, à une fenêtre, sur un toit ; plus grand devant, à l'échelle des gens et objets voisins), pas de grossissement global ni de gros plancher ; teinte du tableau (filtre CSS déclaratif par tableau : soleil, crépuscule, neige, nuit…) et ombre douce au sol, jamais de halo ni de couleurs plus vives que le décor. Seule l'image rapetisse : la zone de tape reste ≥ 12 vmin. L'objet trouvé reprend ses vraies couleurs. Vérifier chaque tableau sur captures.
- **Images peintes → `tools/gpt-img.py`** (gpt-image-2, abonnement ChatGPT d'Alban, 19/12/2026 ; même interface que l'ancien outil, 3 formats natifs recadrés au ratio demandé, pas de fond transparent → détourage `cutout.py` ; FRAMEWORK § 18). **`gemini-img.py` = secours, seulement si Alban le décide** (payé à l'usage). Puis `cutout.py`, `peint.py` comme avant (15/12/2026, refonte d'habille) : un personnage ou un objet peint garde des **proportions vraies** (les bottes couvrent le bas des jambes, aucun trou ; des doigts de gant ronds d'enfant, jamais des griffes ; à défaut, des moufles). Une fenêtre qui sert à lire la météo est **grande et va jusqu'au sol** ; aucun élément peint du fond ne coupe un autre (contrôle dans `overlap-check`). **Discipline** : 3 générations au plus par image, un détourage propre *à la taille d'affichage* (pas au pixel ; s'il résiste après 2 essais → repeindre sur fond uni, recouvrir ou couper plus large), une passe bornée (~40 min) puis on livre et on liste ce qui reste. Un agent a été arrêté le 15/12 après 1 h passée à tourner en rond sur des masques. **Photo réelle d'un enfant** (modèle pour Théa, envoyée au générateur d'images avec l'accord d'Alban) : on la lit à son emplacement, elle ne va **jamais** dans le dépôt, `art-src`, un commit ou une capture publiée ; le résultat reste un dessin animé, pas un portrait.
- **L'aide ne vient jamais seule** : elle s'affiche seulement quand on tape le bouton d'aide 👆 ; si rien ne se passe (≈ 10 s), seul le bouton d'aide bouge (Alban, 06/12/2026). Bouton commun : `TheaKit.help` ; l'aide elle-même = `TheaKit.show` (voile troué + main qui rejoue le geste, 07/12/2026), jamais une simple lueur (FRAMEWORK § 9). **Pas de plein écran automatique** (07/12/2026) : seul le bouton ⛶. Manifeste PWA en `"display": "standalone"`, jamais `fullscreen` ni `display_override` (sinon l'appli installée démarre en plein écran, 13/12/2026).

### Pile technique → FRAMEWORK § 2, 5, 6
- **HTML + CSS + SVG + JS pur**, `<script>` classiques, pas de modules, pas d'outil de construction, pas de React/Vue.
- **GSAP 3.15.1** (cœur + Draggable + InertiaPlugin + MotionPathPlugin + Flip) pour toute animation qui réagit à l'enfant, tout enchaînement et tout glisser-déposer. Optionnels : Physics2DPlugin, MorphSVGPlugin.
- **Howler.js 2.2.4** pour les bruitages, **canvas-confetti 1.9.4** pour la fête de fin.
- Bibliothèques **copiées dans `vendor/`**, jamais chargées depuis un CDN (hors ligne + Cloudflare Access). Ajouter les nouveaux fichiers à `sw.js`.
- Phaser / KAPLAY / PixiJS : non (KAPLAY seulement pour un futur jeu d'action). Rive / Lottie : non.
- Kit commun `thea-kit.js` : **source dans `jeux-thea`**, copie dans chaque jeu, **jamais modifiée dans un jeu** (FRAMEWORK § 9).

### Économie de tokens (obligatoire) → FRAMEWORK § 12
1. Lire ce fichier, puis seulement la section utile de `docs/FRAMEWORK.md`.
2. **Ne jamais lire en entier** un fichier de contenu (dessins, recettes, tableaux) : `grep -n` puis lire autour.
3. **Ne jamais ouvrir `vendor/`, `node_modules/`.**
4. **Ne jamais réécrire ce que la pile fait** : glisser → Draggable ; enchaînement → `gsap.timeline()` ; attente → `gsap.delayedCall()` ; déplacement dans le DOM → Flip ; son → Howler. Un `pointermove` fait main ou des `setTimeout` en cascade = signal d'alerte.
5. Éditions ciblées, jamais réécrire un fichier entier. Un sujet par modification.
6. **Tests ciblés, pas de bout en bout par réflexe** (règle d'or d'Alban, 28/11/2026) : une fonction ajoutée ou corrigée se teste *spécifiquement* (`--only <id>`, l'écran ou le geste touché). La suite complète (`play-check.js` sans filtre, `overlap-check.js` toutes tailles) **seulement pour un gros changement** (moteur, kit commun, mise en page, migration). Toujours ne lire que la fin (`… 2>&1 | tail -20`).
   - **Pas d'emballement dans les tests** (Alban, 13/12/2026 : des correctifs qui passaient 20 à 40 min dans des suites de tests) : budget indicatif **~5 min de tests par correctif**. On lance le test qui couvre ce qui a changé, **une fois** ; on ne relance pas plusieurs suites « pour être sûr », ni en double en arrière-plan.
   - **Un nouveau test de régression reste petit** : le cas qui reproduit le bug (le format et le scénario signalés par Alban) + 1 format opposé (paysage/portrait). Pas de matrice « 10 formats × 3 parties × toutes les étapes » ; si un balayage large a un intérêt, il va derrière une option (`--full`) et le mode par défaut reste rapide (< 1 min).
   - **Captures** : 3 à 4 suffisent (tablette paysage, tablette portrait, téléphone portrait, + le cas signalé) ; pas de série par légume × étape × format.
   - **Perf-check** seulement si on touche aux animations, aux images ou à la mise en page, et en mode court.
7. Le contenu est déclaratif : ajouter une recette ou un tableau ne touche pas au moteur.
8. Mettre à jour README + partie spécifique de ce `CLAUDE.md` quand la structure change.

### Tests et mise en ligne → FRAMEWORK § 10, 11
- **Aucune mise en ligne sans tests verts** (dernière ligne `VERDICT: OK`) : les tests *ciblés* sur ce qui a changé suffisent pour une petite modif (règle 6). `playwright-core` est installé dans `~/thea-jeux/node_modules` (Chrome : `/Applications/Google Chrome.app`).
- Les nouveaux dessins restent à valider par Alban sur la tablette.
- **Fluide sur la tablette** (Redmi Pad 2, GPU Mali faible) : seuls `transform`/`opacity` s'animent en continu, décoration sans fin = animation du navigateur (pas une boucle GSAP), jamais de `filter`/`box-shadow` flou animé ; on enlève le coût, pas la beauté. Mesure : `node ../jeux-thea/tools/perf-check.js . 2>&1 | tail -30` (scénario `tools/perf-scenario.js`, captures avant/après `--shots`/`--diff`) → FRAMEWORK § 17.
- **Numéro de build** : après toute modification, avant le commit, `python3 ../jeux-thea/tools/build.py` (jamais de numéro ni de `VERSION` à la main) → FRAMEWORK § 11.
- Commits en français, messages courts et parlants. Dépôts publics : jamais de secret, jamais `deploy.py` (local, gitignoré).

### Mise en ligne sur Coolify → FRAMEWORK § 11
**Une seule appli installable** (14/12/2026) : l'accueil https://thea.montaigu.org et chaque jeu en sous-chemin **https://thea.montaigu.org/<jeu>/** (plus de sous-domaine par jeu). Seul l'accueil a un manifeste ; un jeu n'en a pas, son `sw.js` ne touche qu'à ses caches (`<jeu>-<build>`), ses chemins sont relatifs. Tous les sites tournent sur **Coolify (Dedibox), projet `thea`**, derrière Cloudflare Access `*.montaigu.org`. **Un `git push` ne met jamais en ligne** (pas de webhook). Se lance **depuis le Mac mini** (les scripts passent par l'accès SSH root à la Dedibox ; l'API HTTP de Coolify répond 403, ne pas l'essayer).

Deux modes, selon le site (la commande exacte est dans la partie propre au jeu, plus haut) :
- **Coolify construit depuis GitHub** (cuisine, habille, veto, dessine, potager, chat, bulles) : tests verts → `python3 ../jeux-thea/tools/build.py .` → commit → `git push` → `python3 ~/.openclaw/scripts/coolify-deploy.py <app>`. Le script attend la fin et affiche `✅ Déploiement terminé` ; il déploie **le dernier commit poussé**, donc un oubli de push = ancienne version en ligne.
- **Script local `deploy.py`** (accueil `jeux-thea`, `cherche`) : tests verts → `build.py` → commit → `git push` (sauvegarde) → `python3 deploy.py`. Il empaquette les fichiers de sa liste `FILES` (un nouveau fichier servi doit y entrer) et refuse si le numéro de build n'est pas à jour.

Vérifier (un `curl` public tombe sur la page Access, 302, ça ne prouve rien) :
- `node ../jeux-thea/tools/live-check.js --only <jeu>` : le jeu en ligne sous `/<jeu>/` (sans erreur console ni 404, SW de portée `/<jeu>/`, pas de manifeste propre) ; sans `--only` : l'accueil (manifeste, icônes, liens) + tous les jeux.
- `python3 ~/.openclaw/scripts/coolify-deploy.py --list` : nom, uuid et statut de chaque app.
- `python3 ~/.openclaw/scripts/dedibox.py exec "docker ps --format '{{.Image}} {{.Status}}' | grep <uuid>"` : en mode GitHub, l'image porte le **SHA du commit** déployé (`<uuid>:<sha>`), à comparer à `git rev-parse HEAD`. En mode `deploy.py` (tag `latest`), regarder un fichier dans le conteneur (`docker exec <conteneur> grep … /usr/share/nginx/html/index.html`).
- Côté tablette, le kit affiche 🔄 si le numéro de build du serveur a changé. La date du build est **tout en haut à droite** dans tous les jeux (Alban, 13/12/2026) : un jeu laisse ce coin libre (test `node ../jeux-thea/tools/kit-build-corner-check.js --only <jeu>`).

Hors de portée d'une session de jeu (c'est le travail de Clawd) : créer l'app Coolify d'un nouveau jeu (domaine `https://thea.montaigu.org/<jeu>`, routage par chemin ; plus d'ingress cloudflared ni de CNAME par jeu). Un nouveau jeu sans app Coolify → le demander, ne pas improviser.
<!-- COMMUN:FIN -->
