/* ====== Le salon : contenu (données seulement, pas de logique) ======
   Coordonnées des clients en % de leur image (x : de la largeur, y : de la hauteur), mesurées sur art/<client>-grimace.webp
   (les 3 expressions se superposent au pixel près, tools/peint.py). */

// Un client : image peinte en 3 expressions (art/<id>-grimace|content|ravi.webp), ar = largeur / hauteur de l'image.
// soins : ceux qu'il peut avoir (il en tire 2 ou 3 à chaque visite). dents : les dents de la grimace (boîte cx, cy, w, h).
// bouche : les deux rangées de dents de la bouche grande ouverte (art/<id>-ouvre.webp, « aaah » quand la brosse arrive).
// levres : les lèvres du grand sourire, coins compris (boîte cx, cy, w, h). joues, front… : où vont les taches. cheveux : la zone (cx, cy, rx, ry)
// et les endroits possibles des nœuds. barbe : son centre et les mèches qui dépassent.
const CLIENTS = {
  fille: {
    ar: 802 / 1100, poil: '#7a4a30', poilFonce: '#4e2a18',
    soins: ['cheveux', 'visage', 'dents'],
    dents: [54.5, 33, 15, 4.5], bouche: [[54, 31.7, 14, 2], [54.5, 36.8, 14, 2]], levres: [55, 33.5, 17, 6.6],
    taches: [[41, 29], [68, 29], [54, 12], [55, 38.5], [47, 20]],
    joues: [[41, 29.5], [68, 29.5]], joueR: 5,
    cheveux: { zone: [54, 30, 33, 29], noeuds: [[40, 6], [68, 7], [27, 28], [81, 28], [26, 44], [82, 44], [31, 54], [78, 54]] },
    coupes: ['base', 'couettes', 'chignon', 'tresse'], visage: [54.5, 27, 16.5, 12.5],
    paupieres: [[45.5, 21, 5, 2.2], [63.5, 21, 5, 2.2]], cils: [[45.5, 21.3], [63.5, 21.3]], oeil: 9,
    oreilles: [[32, 30.5], [77, 30.5]], cou: [54, 45, 24], lunettes: [54.5, 23.5, 30],
  },
  papa: {
    ar: 824 / 921, homme: true,   // homme : pas de maquillage (PAS_HOMME) poil: '#4a2c1c', poilFonce: '#2c180c',
    soins: ['barbe', 'visage', 'dents'],
    dents: [49.5, 39, 17, 5], bouche: [[49.5, 38, 13, 2], [50, 45.5, 13, 2.2]], levres: [50, 39.8, 17, 8.4],
    taches: [[37, 30], [62, 30], [50, 12], [43, 18], [58, 19]],
    joues: [[37, 31], [62, 31]], joueR: 5.5,
    barbe: { zone: [50, 43, 20, 11], meches: [[30.5, 36], [31.5, 44], [36, 50], [43, 53], [51, 54], [59, 52.5], [64.5, 47], [68.5, 39]] },
    coupes: ['base', 'banane', 'pics', 'boucles'], visage: [50, 32, 15.5, 12],
    paupieres: [[41.5, 24, 4.5, 2], [58, 24, 4.5, 2]], cils: [[41.5, 25], [58, 25]], oeil: 7,
    oreilles: [[27.5, 34], [70.5, 34]], cou: [50, 56.5, 24], lunettes: [49.8, 25.5, 30],
  },
  mamie: {
    ar: 739 / 1100, poil: '#d9d6d2', poilFonce: '#6f6964',
    soins: ['cheveux', 'visage', 'dents'],
    dents: [50.5, 37, 19, 4.5], bouche: [[50.4, 35.6, 15, 1.9], [50.5, 39.9, 15, 2.2]], levres: [51.6, 36.25, 18, 6.3],
    taches: [[34, 33], [68, 33], [51, 21], [51, 41.5], [42, 23]],
    joues: [[34, 33], [68, 33]], joueR: 5,
    cheveux: { zone: [51, 15, 29, 15], noeuds: [[35, 12], [65, 12], [50, 4], [27, 22], [75, 22], [43, 8], [58, 7]] },
    coupes: ['base', 'longs', 'tresse', 'couettes'], visage: [50.5, 31, 16.5, 10.5],
    paupieres: [[42.5, 27.2, 4, 1.7], [58.5, 27.2, 4, 1.7]], cils: [[42.5, 28], [58.5, 28]], oeil: 6,
    oreilles: [[25.5, 34], [74.5, 34]], cou: [50, 46.5, 24], lunettes: [50.5, 28.5, 29],
  },
  ours: {
    ar: 657 / 1100, poil: '#c98a3c', poilFonce: '#7d4f1c',
    soins: ['cheveux', 'visage', 'dents'],
    dents: [50.5, 45.7, 19, 4], bouche: [[51, 44.4, 17, 1.2], [51.2, 48.8, 15, 1.5]], levres: [50.5, 45.8, 18, 6.4],
    taches: [[32, 41], [70, 41], [50, 26], [38, 31], [63, 31]],
    joues: [[32, 42], [70, 42]], joueR: 5.5,
    cheveux: { zone: [50, 33, 33, 16], noeuds: [[30, 25], [67, 25], [50, 21], [22, 38], [79, 38], [40, 22], [60, 21]] },
    coupes: ['base', 'houppette', 'couettes', 'frange'], visage: [50, 39.5, 19, 10.5],
    paupieres: [[39.5, 35.3, 4, 1.7], [61, 35.3, 4, 1.7]], cils: [[39.5, 36], [61, 36]], oeil: 6,
    oreilles: [[22, 31.5], [79, 31.5]], cou: [50, 53.5, 30], lunettes: [50.2, 36.5, 34],
  },
};

// Les soins : outils (dans l'ordre du geste) et nombre de choses à arranger
const SOINS = {
  dents:   { outils: ['brosse', 'tube', 'verre'] },
  cheveux: { outils: ['spray', 'peigne'], noeuds: [2, 3] },
  visage:  { outils: ['gant'], taches: [2, 3] },
  barbe:   { outils: ['ciseaux', 'peigne'], meches: [4, 6] },
};

// coupes : les coiffures (art/<id>-coupe-<coupe>.webp, peintes sur une toile 14 % plus haute que l'image, tools/peint.py coupes ;
// 'base' = celle du client) ; visage : l'ellipse du visage (art/<id>-<expr>-v.webp, posé sur une coupe) ; paupieres : où va le fard
// (cx, cy, rx, ry) ; cils : le haut de chaque œil (oeil = largeur) ; oreilles : où pendent les boucles ; cou (x, y, largeur du collier) ;
// lunettes (x, y, largeur). Mesurés sur <client>-ravi.webp (le visage pendant la beauté).

// L'étagère pendant les soins (toujours les mêmes, à la même place : les outils inutiles pour ce client
// le font secouer la tête) puis pendant « se faire beau ».
const ETAGERE = ['brosse', 'tube', 'verre', 'spray', 'peigne', 'gant', 'ciseaux'];
// Les rayons (onglets à icône, jamais de texte) : 🧼 seulement s'il y a des soins ; coupe-1… = les vignettes du client (CLIENTS.coupes)
const ONGLETS = {
  proprete:   { icone: '🧼', outils: ETAGERE },
  coiffure:   { icone: '💇', outils: ['coupe-0', 'coupe-1', 'coupe-2', 'coupe-3', 'spray', 'secheur', 'fer', 'peigne'] },
  deco:       { icone: '🎀', outils: ['craie-rose', 'craie-bleu', 'craie-violet', 'craie-or', 'barrette', 'fleur', 'couronne', 'noeud-rose'] },
  maquillage: { icone: '💄', outils: ['palette', 'pinceau', 'gros-pinceau', 'levres-rose', 'levres-rouge', 'levres-violet', 'mascara', 'coton'] },
  bijoux:     { icone: '💍', outils: ['lunettes', 'boucles', 'collier', 'papillon', 'tampon-etoile', 'tampon-coeur', 'tampon-papillon', 'paillettes'] },
};
// Pas de maquillage pour les hommes (demande de Théa, 19/12/2026) : ni rayon 💄 (vide), ni ces outils sur l'étagère,
// ni dans l'envie ou l'aide ; un tel outil arrivé quand même sur lui → il secoue la tête. Pour lui : couronne, craies, lunettes, nœud papillon.
const PAS_HOMME = [...ONGLETS.maquillage.outils, 'barrette', 'fleur', 'noeud-rose', 'boucles', 'collier', 'tampon-etoile', 'tampon-coeur', 'tampon-papillon', 'paillettes'];
const COULEURS = { rose: '#ff6fae', rouge: '#e8304a', violet: '#9a5cf0', bleu: '#4fb8ee', or: '#f2c230', peche: '#ff9a7a' };
// la palette (art/palette.webp) : ses godets (x, y en fraction de l'image) ; le pinceau prend la couleur du plus proche
const GODETS = [['rose', .21, .38], ['bleu', .45, .38], ['violet', .21, .74], ['or', .45, .74], ['peche', .74, .56]];
// accessoires de cheveux (largeur en % du client) : posés au point des cheveux le plus proche ; bijoux : à leur place
const ACCS = { barrette: 12, fleur: 14, couronne: 22, noeud: 16 };
const BIJOUX = ['lunettes', 'boucles', 'collier', 'papillon'];
const TAMPONS = { etoile: '#ffd23f', coeur: '#ff5c93', papillon: '#9a5cf0' };
// l'envie du client (bulle dans la bande du haut) : 2 ou 3 choses tirées parmi ce qui lui va ; souvent (pas toujours)
const ENVIES = {
  fille: ['coupe', 'acc', 'rouge', 'fard', 'tampon', 'bijou', 'craie'],
  mamie: ['coupe', 'acc', 'rouge', 'fard', 'bijou', 'craie'],
  papa: ['coupe', 'bijou', 'craie'],   // jamais de maquillage pour un homme
  ours: ['coupe', 'acc', 'rouge', 'tampon', 'bijou', 'craie'],
};
// taches du visage (boue, chocolat, feutre, miel pour l'ours) : couleurs tirées au hasard
const SALETES = [
  { c: '#7b5233', c2: '#5a3a22' },  // boue
  { c: '#5b3524', c2: '#3e2216' },  // chocolat
  { c: '#3f7fe0', c2: '#2a5cb0' },  // feutre bleu
  { c: '#4cae4c', c2: '#2f7f2f' },  // feutre vert
];
const MIEL = { c: '#e9a521', c2: '#c27d0c' };

const SETTINGS = {
  aideS: 10,          // s sans rien faire avant que le bouton 👆 bouge
  frotte: 1.0,        // frotter une tache : distance parcourue dessus, en diamètres de tache
  brosse: 7,          // brosser les dents : distance parcourue sur la bouche, en largeurs de bouche
  peigne: .55,        // un nœud se défait après ce chemin vers le bas dessus (× 13 % de la largeur du client : un passage)
  pschitt: 2,         // pschitts pour mouiller les cheveux
  aimant: 1.6,        // les cibles prennent le doigt de plus loin (× leur rayon)
  finit: .6,          // lâché à 60 % : le geste finit tout seul
  envie: .8,          // part des clients qui ont une envie
  frottis: .5,        // maquillage, craie : assez frotté pour compter (en largeurs de 10 % du client)
};
