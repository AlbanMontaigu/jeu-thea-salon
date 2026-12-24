# Le salon — jeu de Théa

https://thea.montaigu.org/salon/ — pour Théa (3 ans, tablette) : on tient un salon de beauté. Aucun texte, aucune voix.

## La partie
1. Un client arrive : le fauteuil pivote. Souvent il a **une envie**, montrée en images dans une bulle en haut (ex. couettes + fleur + rouge rose).
2. **Aucun ordre imposé** (Alban, 19/12/2026) : tous les rayons et le miroir sont ouverts dès qu'il est assis ; Théa commence par le souci ou la coiffure qu'elle veut, passe de l'un à l'autre, laisse un soin à moitié et y revient (il garde où il en est).
   **La propreté** (parfois rien, sinon 1 ou 2 soucis ; rayon 🧼, ouvert en premier) : Théa glisse le bon outil et fait le vrai geste :
   - **dents sales** : brosse sur le tube de dentifrice (oubliée : la brosse va le chercher toute seule ; le verre avant : une gorgée), il ouvre grand la bouche (« aaah »), frotter jusqu'à la mousse, verre d'eau (glouglou) ;
   - **cheveux emmêlés** : spray démêlant (pschitt), puis peigne de haut en bas sur chaque nœud : les touffes sont peintes (`<client>-emmele.webp`), chacune se lisse sous le peigne et la coiffure propre réapparaît (sans spray : deux fois moins vite ; une nouvelle coupe les arrange aussi) ;
   - **visage barbouillé** : gant mouillé, frotter chaque tache ;
   - **barbe hirsute** (le papa) : ciseaux à bouts ronds sur chaque mèche, puis peigne.
3. **Le cœur du jeu : coiffer et maquiller**, librement, par rayons (onglets à icône) :
   - 💇 **coiffure** : 4 vignettes peintes (sa coiffure + 3 autres : couettes, chignon, tresse… banane, pics, boucles pour le papa ; houppette, couettes, frange pour l'ours) — une tape, peigne et ciseaux tournent autour de la tête, la coiffure change ; vaporisateur (les cheveux foncent, mouillés) puis **sèche-cheveux** (ils sèchent peu à peu, gonflent et brillent) ; **fer à boucler** (glisser sur une mèche : une boucle) ; peigne (défait les boucles) ;
   - 🎀 **couleurs et accessoires** : 4 craies (rose, bleu, violet, doré) frottées sur les cheveux (seuls les cheveux se colorent) ; barrette étoile, fleur, couronne, nœud, posés où l'on veut : ils s'accrochent dans les cheveux tout près (bien pris dans la chevelure, jamais plus bas que les oreilles ni sur le visage ; la couronne au sommet), penchés selon l'endroit de la tête, avec une ombre douce ; on peut les déplacer ou les enlever (sortis du client, ils tombent) ;
   - 💄 **maquillage** : palette (4 fards + blush) : le pinceau fin s'y trempe puis frotte les paupières, le gros pinceau les joues ; 3 rouges à lèvres frottés sur les lèvres ; mascara (les cils poussent) ; coton (efface) ;
   - 💍 **bijoux et fête** : lunettes cœur, boucles d'oreilles, collier, nœud papillon (à leur place), tampons étoile / cœur / papillon (sur la joue), paillettes.
4. L'envie reproduite : une étoile par chose, puis grosse joie. Tout autre choix est accepté.
5. **Bouton miroir** (en haut à droite) : il se regarde dans le miroir à main ; plus il y a de choses faites, plus il est content (cœurs, confettis, danse) ; photo-flash (rien n'est gardé), client suivant.

Un outil qui n'a rien à faire là (gant sans tache, pinceau sec) : il secoue gentiment la tête, l'outil revient. Un outil valable n'est jamais refusé « parce que ce n'est pas son tour ». Jamais de « faux ».
Miroir avec encore de la saleté : il la montre (elle sautille, 🧼 aussi) et on revient jouer ; au miroir suivant il part quand même. Plus il est propre et beau, plus il est content.
Aide : seulement en tapant 👆 (il bouge après 10 s sans rien) : voile et main qui montrent l'onglet, puis l'outil et le geste — une chose utile maintenant : dans 🧼 (ou sans envie) un souci restant, sinon l'envie, une idée, le miroir.
**Chacun ne voit que ce qui lui va** (Alban, 19/12/2026) : chaque client a un genre (`CLIENTS.<id>.genre`) et les rayons, l'étagère, l'envie et l'aide 👆 ne proposent que ce qui lui va (`ONGLETS` : outils par genre, `pour`) ; rien n'est « refusé pour le genre », ça n'apparaît pas.
- **Femmes** (la fille, la mamie) : tout ce qui est décrit plus haut (💇 avec le fer, 🎀, 💄, 💍).
- **Homme** (le papa) : 💇 coiffures, vaporisateur, sèche-cheveux, **gel** (frotté sur les cheveux : ils brillent), peigne ; **🪒 barbier** : blaireau trempé dans le bol (sec : il secoue la tête, le bol sautille) puis frotté sur les joues → **mousse à raser** ; **rasoir** (jouet, sans lame) qui l'enlève par bandes → rasé de près (sans mousse : le blaireau sautille) ; **serviette chaude** posée sur le visage (vapeur, elle essuie la mousse) ; **après-rasage** tapoté sur chaque joue (elles brillent) ; **cire** frottée sur la moustache (les pointes frisent) ; **🎩** 4 craies, chapeau, casquette (au sommet de la tête, un seul à la fois), couronne ; **👔** lunettes noires, lunettes cœur, cravate, nœud papillon (une chose par place). Ses envies : coupe, rasé de près, moustache frisée, chapeau ou casquette, gel, cravate ou lunettes, craie. Jamais de rayon 💄.
- **L'ours en peluche : neutre** (ni rouge à lèvres, ni fard, ni barbe à raser) : coiffures, craies et accessoires de cheveux, lunettes, nœud papillon, tampons, paillettes.
- Les envies sont tirées parmi ce que le client voit, jamais deux fois la même de suite pour un client ; envie exaucée : étoiles, danse, confettis, et la bulle devient dorée.

## Clients
La petite fille (cheveux, visage, dents), le papa barbu (barbe, visage, dents), la mamie (cheveux, visage, dents), l'ours en peluche (poils, visage, dents).

## Fichiers et tests
Voir `CLAUDE.md`. Images peintes avec Gemini (`tools/gemini-img.py`) puis, depuis le 19/12/2026, ChatGPT (`tools/gpt-img.py` : barbier et accessoires d'homme, planche `art-src/homme.txt`, `tools/peint.py homme`), sons synthétisés (`tools/make-sounds.py`).
Coiffures : l'image « content » de chaque client repeinte par Gemini (seuls les cheveux changent, `art-src/coupes/`), recalée sur le visage ;
le visage de l'expression du moment (`<client>-<expr>-v.webp`) se pose dessus, le masque des cheveux (`<client>-cheveux-<coupe>.webp`) guide la craie et les accessoires.
Cheveux emmêlés (24/12/2026) : `art-src/emmele/<client>-1.png` (gpt-img.py, l'image « content » aux cheveux ébouriffés et noués) → `tools/peint.py emmele` : recalée sur le visage, seuls les cheveux, teinte d'origine → `art/<client>-emmele.webp` (toile +14 % en haut). Chaque nœud en montre une fenêtre ronde à bords doux (`CLIENTS.<id>.cheveux.noeuds` = où sont les touffes peintes, `taille` = la fenêtre). Captures : `node tools/noeud-shot.js [dossier] [tailles] [--tous]`, accessoires : `node tools/acc-shot.js`.
