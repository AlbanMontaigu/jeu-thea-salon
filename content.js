/* ====== Le salon : contenu (données seulement, pas de logique) ======
   Coordonnées des clients en % de leur image (x : de la largeur, y : de la hauteur), mesurées sur art/<client>-grimace.webp
   (les 3 expressions se superposent au pixel près, tools/peint.py). */

// Un client : image peinte en 3 expressions (art/<id>-grimace|content|ravi.webp), ar = largeur / hauteur de l'image.
// soins : ceux qu'il peut avoir (il en tire 2 ou 3 à chaque visite). dents : les dents de la grimace (boîte cx, cy, w, h).
// levres : la bouche du grand sourire (cx, cy, rx, ry). joues, front… : où vont les taches. cheveux : la zone (cx, cy, rx, ry)
// et les endroits possibles des nœuds. barbe : son centre et les mèches qui dépassent. noeud : où va la barrette.
const CLIENTS = {
  fille: {
    ar: 802 / 1100, poil: '#7a4a30', poilFonce: '#4e2a18',
    soins: ['cheveux', 'visage', 'dents'],
    dents: [54.5, 33, 15, 4.5], levres: [54.5, 33.4, 7.6, 2.6],
    taches: [[41, 29], [68, 29], [54, 12], [55, 38.5], [47, 20]],
    joues: [[41, 29.5], [68, 29.5]], joueR: 5,
    cheveux: { zone: [54, 30, 33, 29], noeuds: [[40, 6], [68, 7], [27, 28], [81, 28], [26, 44], [82, 44], [31, 54], [78, 54]] },
    noeud: [70, 6, 18],
  },
  papa: {
    ar: 824 / 921, poil: '#4a2c1c', poilFonce: '#2c180c',
    soins: ['barbe', 'visage', 'dents'],
    dents: [49.5, 39, 17, 5], levres: [49.5, 39, 9, 3.4],
    taches: [[37, 30], [62, 30], [50, 12], [43, 18], [58, 19]],
    joues: [[37, 31], [62, 31]], joueR: 5.5,
    barbe: { zone: [50, 43, 20, 11], meches: [[30.5, 36], [31.5, 44], [36, 50], [43, 53], [51, 54], [59, 52.5], [64.5, 47], [68.5, 39]] },
    noeud: [50, 57.5, 16],   // nœud papillon au col
  },
  mamie: {
    ar: 739 / 1100, poil: '#d9d6d2', poilFonce: '#8f8a86',
    soins: ['cheveux', 'visage', 'dents'],
    dents: [50.5, 37, 19, 4.5], levres: [51, 36.6, 8.6, 2.8],
    taches: [[34, 33], [68, 33], [51, 21], [51, 41.5], [42, 23]],
    joues: [[34, 33], [68, 33]], joueR: 5,
    cheveux: { zone: [51, 15, 29, 15], noeuds: [[35, 12], [65, 12], [50, 4], [27, 22], [75, 22], [43, 8], [58, 7]] },
    noeud: [66, 8, 18],
  },
  ours: {
    ar: 657 / 1100, poil: '#c98a3c', poilFonce: '#7d4f1c',
    soins: ['cheveux', 'visage', 'dents'],
    dents: [50.5, 45.7, 19, 4], levres: [51, 46, 7, 3],
    taches: [[32, 41], [70, 41], [50, 26], [38, 31], [63, 31]],
    joues: [[32, 42], [70, 42]], joueR: 5.5,
    cheveux: { zone: [50, 33, 33, 16], noeuds: [[30, 25], [67, 25], [50, 21], [22, 38], [79, 38], [40, 22], [60, 21]] },
    noeud: [57, 19.5, 18],
  },
};

// Les soins : outils (dans l'ordre du geste) et nombre de choses à arranger
const SOINS = {
  dents:   { outils: ['brosse', 'tube', 'verre'] },
  cheveux: { outils: ['spray', 'peigne'], noeuds: [3, 4] },
  visage:  { outils: ['gant'], taches: [2, 3] },
  barbe:   { outils: ['ciseaux', 'peigne'], meches: [4, 6] },
};

// L'étagère pendant les soins (toujours les mêmes, à la même place : les outils inutiles pour ce client
// le font secouer la tête) puis pendant « se faire beau ».
const ETAGERE = ['brosse', 'tube', 'verre', 'spray', 'peigne', 'gant', 'ciseaux'];
const BEAU = ['levres-rose', 'levres-rouge', 'levres-violet', 'blush', 'noeud-rose', 'noeud-rouge', 'noeud-violet'];
const COULEURS = { rose: '#ff6fae', rouge: '#e8304a', violet: '#9a5cf0' };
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
  frotte: 2.2,        // frotter une tache : distance parcourue dessus, en diamètres de tache
  brosse: 7,          // brosser les dents : distance parcourue sur la bouche, en largeurs de bouche
  peigne: 1.1,        // un nœud se défait après ce chemin vers le bas dessus, en hauteurs de zone de cheveux / 4
  pschitt: 3,         // pschitts pour mouiller les cheveux
  aimant: 1.6,        // les cibles prennent le doigt de plus loin (× leur rayon)
  finit: .6,          // lâché à 60 % : le geste finit tout seul
  beauFin: 3,         // s après le dernier « beau » posé avant le miroir
};
