/* ====== Le salon : contenu (données seulement, pas de logique) ======
   Coordonnées des clients en % de leur image (x : de la largeur, y : de la hauteur), mesurées sur art/<client>-grimace.webp
   (les 3 expressions se superposent au pixel près, tools/peint.py). */

// Un client : image peinte en 3 expressions (art/<id>-grimace|content|ravi.webp), ar = largeur / hauteur de l'image.
// soins : ceux qu'il peut avoir (il en tire 2 ou 3 à chaque visite). dents : les dents de la grimace (boîte cx, cy, w, h).
// bouche : les deux rangées de dents de la bouche grande ouverte (art/<id>-ouvre.webp, « aaah » quand la brosse arrive).
// levres : les lèvres du grand sourire, coins compris (boîte cx, cy, w, h). joues, front… : où vont les taches. cheveux : la zone (cx, cy, rx, ry),
// les endroits possibles des nœuds (là où art/<id>-emmele.webp a ses touffes peintes) et la taille de leur fenêtre (% de la largeur). barbe : son centre et les mèches qui dépassent.
const CLIENTS = {
  fille: {
    ar: 802 / 1100, genre: 'femme', poil: '#7a4a30', poilFonce: '#4e2a18',
    soins: ['cheveux', 'visage', 'dents'],
    dents: [54.5, 33, 15, 4.5], bouche: [[54, 31.7, 14, 2], [54.5, 36.8, 14, 2]], levres: [55, 33.5, 17, 6.6],
    taches: [[41, 29], [68, 29], [54, 12], [55, 38.5], [47, 20]],
    joues: [[41, 29.5], [68, 29.5]], joueR: 5,
    cheveux: { zone: [54, 30, 33, 29], taille: 20, noeuds: [[44, -1], [64, 1], [23, 27], [84, 32], [27, 49], [79, 49], [26, 12], [82, 13]] },
    coupes: ['base', 'couettes', 'chignon', 'tresse'], visage: [54.5, 27, 16.5, 12.5],
    paupieres: [[45.5, 21, 5, 2.2], [63.5, 21, 5, 2.2]], cils: [[44.5, 20.7], [64.6, 20.7]], oeil: 10,
    oreilles: [[32, 30.5], [77, 30.5]], cou: [54, 45, 24], lunettes: [54.5, 23.5, 30],
  },
  papa: {
    ar: 824 / 921, genre: 'homme', poil: '#4a2c1c', poilFonce: '#2c180c',
    soins: ['barbe', 'visage', 'dents'],
    dents: [49.5, 39, 17, 5], bouche: [[49.5, 38, 13, 2], [50, 45.5, 13, 2.2]], levres: [50, 39.8, 17, 8.4],
    taches: [[37, 30], [62, 30], [50, 12], [43, 18], [58, 19]],
    joues: [[37, 31], [62, 31]], joueR: 5.5,
    barbe: { zone: [50, 43, 20, 11], meches: [[30.5, 36], [31.5, 44], [36, 50], [43, 53], [51, 54], [59, 52.5], [64.5, 47], [68.5, 39]] },
    coupes: ['base', 'banane', 'pics', 'boucles'], visage: [50, 32, 15.5, 12],
    paupieres: [[41.5, 24, 4.5, 2], [58, 24, 4.5, 2]], cils: [[41.5, 25], [58, 25]], oeil: 7,
    oreilles: [[27.5, 34], [70.5, 34]], cou: [50, 56.5, 24], lunettes: [49.8, 25.5, 30],
    // barbier : mousse à raser sur les joues et le haut de la barbe (centre x, y, rayon en % de la largeur), pointes de la moustache (cire), tapotis d'après-rasage
    rasage: [[35, 38, 7], [64.5, 38, 7]], moustache: [[40.5, 37.5], [59.5, 37.5]],
  },
  mamie: {
    ar: 739 / 1100, genre: 'femme', poil: '#d9d6d2', poilFonce: '#6f6964',
    soins: ['cheveux', 'visage', 'dents'],
    dents: [50.5, 37, 19, 4.5], bouche: [[50.4, 35.6, 15, 1.9], [50.5, 39.9, 15, 2.2]], levres: [51.6, 36.25, 18, 6.3],
    taches: [[34, 33], [68, 33], [51, 21], [51, 41.5], [42, 23]],
    joues: [[34, 33], [68, 33]], joueR: 5,
    cheveux: { zone: [50, 12, 31, 16], taille: 24, noeuds: [[50, 2], [28, 9], [71, 10], [21, 22], [77, 22]] },
    coupes: ['base', 'longs', 'tresse', 'couettes'], visage: [50.5, 31, 16.5, 10.5],
    paupieres: [[42.5, 27.2, 4, 1.7], [58.5, 27.2, 4, 1.7]], cils: [[42.5, 26.65], [57.9, 26.65]], oeil: 4.7,
    oreilles: [[25.5, 34], [74.5, 34]], cou: [50, 46.5, 24], lunettes: [50.5, 28.5, 29],
  },
  ours: {
    ar: 657 / 1100, genre: 'neutre', poil: '#c98a3c', poilFonce: '#7d4f1c',
    soins: ['cheveux', 'visage', 'dents'],
    dents: [50.5, 45.7, 19, 4], bouche: [[51, 44.4, 17, 1.2], [51.2, 48.8, 15, 1.5]], levres: [50.5, 45.8, 18, 6.4],
    taches: [[32, 41], [70, 41], [50, 26], [38, 31], [63, 31]],
    joues: [[32, 42], [70, 42]], joueR: 5.5,
    cheveux: { zone: [50, 30, 33, 16], taille: 26, noeuds: [[48, 24], [22, 32], [79, 33]] },
    coupes: ['base', 'houppette', 'couettes', 'frange'], visage: [50, 39.5, 19, 10.5],
    paupieres: [[39.5, 35.3, 4, 1.7], [61, 35.3, 4, 1.7]], cils: [[39.5, 36], [61, 36]], oeil: 6,
    oreilles: [[22, 31.5], [79, 31.5]], cou: [50, 53.5, 30], lunettes: [50.2, 36.5, 34],
  },
  maman: {
    ar: 680 / 702, genre: 'femme', poil: '#2a1c1c', poilFonce: '#120a0a',
    soins: ['cheveux', 'visage', 'dents'],
    dents: [52.5, 45.3, 15, 4.5], bouche: [[52.2, 43.1, 14, 2], [52.2, 53.2, 14, 2]], levres: [52.35, 46.35, 18, 11.9],
    taches: [[38.5, 38.5], [66.5, 38.5], [52.5, 17.5], [52.5, 53.5], [40, 45.5]],
    joues: [[38.5, 37.5], [66.5, 37.5]], joueR: 5,
    cheveux: { zone: [52, 30, 38, 33], taille: 26, noeuds: [[50.5, -0.5], [25, 10.5], [75.5, 10.5], [15, 34.5], [86.5, 35.5]] },   // touffes qui dépassent sur le fond (noir sur noir, illisibles dans la chevelure)
    coupes: ['base', 'chignon', 'tresse', 'courte'], visage: [52.5, 37.5, 17, 18],
    paupieres: [[44, 27, 4.5, 1.8], [60.5, 27, 4.5, 1.8]], cils: [[44, 27.5], [60.5, 27.5]], oeil: 8.5,
    oreilles: [[35, 43], [70, 43]], cou: [52.5, 57.5, 20], lunettes: [52.3, 31, 30],
  },
  garcon: {
    ar: 662 / 707, genre: 'garcon', poil: '#c8602a', poilFonce: '#8a3a14',
    soins: ['cheveux', 'visage', 'dents'],
    dents: [52, 50, 16, 5], bouche: [[52, 47.4, 15, 2.2], [52.2, 57.8, 13, 2]], levres: [51.8, 50.4, 17, 9.6],
    taches: [[34, 44], [69, 44], [51.5, 25.5], [52, 58], [64, 53]],
    joues: [[34, 44.5], [69, 44.5]], joueR: 5.5,
    cheveux: { zone: [52, 14, 33, 18], taille: 20, noeuds: [[53, 5], [26, 22], [77, 22], [38, 8], [66, 9]] },
    coupes: ['base', 'pics', 'banane', 'boucles'], visage: [51.8, 41, 19, 17.5],
    paupieres: [[41, 32.5, 4.5, 1.8], [62, 32.5, 4.5, 1.8]], cils: [[41, 32.6], [62, 32.6]], oeil: 10,
    oreilles: [[28, 50], [75, 50]], cou: [52, 59, 22], lunettes: [51.8, 37, 34],
  },
  papi: {
    ar: 672 / 698, genre: 'homme', poil: '#eeebe6', poilFonce: '#8f8a85',
    soins: ['barbe', 'visage', 'dents'],
    dents: [51.5, 46, 22, 5], bouche: [[52, 44.2, 17, 2.2], [51.7, 55, 15, 2.2]], levres: [53, 46.5, 20, 11],
    taches: [[37, 35], [66, 35], [51, 14.5], [42, 16], [60, 16]],
    joues: [[37.5, 35.5], [65, 35.5]], joueR: 5,
    barbe: { zone: [51.5, 50, 22, 12], meches: [[29, 40], [30.5, 48], [35, 55.5], [43, 60], [52, 62], [61, 60], [68.5, 55], [73.5, 47]] },
    coupes: ['base', 'raie', 'longs', 'boucles'], visage: [52, 35, 18, 17],
    paupieres: [[44.8, 28.5, 4, 1.7], [57.9, 28.5, 4, 1.7]], cils: [[44.8, 28.6], [57.9, 28.6]], oeil: 6.5,
    oreilles: [[27.5, 39], [75, 39]], cou: [52, 64, 22], lunettes: [51.4, 30.5, 30],
    rasage: [[36, 42, 7], [67, 42, 7]], moustache: [[40, 38.5], [63.5, 38.5]],
  },
  lion: {
    ar: 698 / 708, genre: 'neutre', poil: '#e0722a', poilFonce: '#9a4415',
    soins: ['cheveux', 'visage', 'dents'],
    dents: [50, 52.5, 20, 5.5], bouche: [[50.2, 48.5, 17, 2.2], [50.2, 60.5, 15, 2]], levres: [50.2, 52.5, 22, 12.5],
    taches: [[31, 44], [69, 44], [50.5, 21], [42, 20], [59, 20]],
    joues: [[32, 44], [68, 44]], joueR: 5.5,
    cheveux: { zone: [50, 35, 45, 32], taille: 22, noeuds: [[51, 9.5], [19, 38], [82.5, 41.5], [25, 60], [72.5, 62.5]] },
    coupes: ['base', 'lisse', 'crete', 'nattes'], visage: [50, 43, 22, 19],
    paupieres: [[40.8, 32.5, 4.5, 1.8], [60.6, 32.5, 4.5, 1.8]], cils: [[40.8, 32.8], [60.6, 32.8]], oeil: 8,
    oreilles: [[26, 25], [73, 25]], cou: [50, 64, 26], lunettes: [50.7, 36.8, 36],
  },
  mamie2: {   // la mamie aux lunettes bordeaux (peintes sur elle : l'accessoire « lunettes » se pose dessus, à leur taille)
    ar: 682 / 709, genre: 'femme', poil: '#6e5a4c', poilFonce: '#3d2f26',
    soins: ['cheveux', 'visage', 'dents'],
    dents: [50, 58.3, 20, 5], bouche: [[49.5, 57, 16, 2], [49.5, 66.5, 14, 2]], levres: [50, 59, 23, 8],
    taches: [[34, 52], [66, 52], [50, 20], [50, 66.5], [41, 25]],
    joues: [[34, 53], [66, 53]], joueR: 5,
    cheveux: { zone: [51, 15, 33, 20], taille: 22, noeuds: [[51, -3], [22, 8], [80, 8.5], [17, 28], [84, 29]] },
    coupes: ['base', 'boucles', 'chignon', 'tresse'], visage: [50.5, 48, 21, 20],
    paupieres: [[41, 38.8, 3.8, 1.6], [60.5, 39.2, 3.8, 1.6]], cils: [[41, 39], [60.5, 39.4]], oeil: 5.5,
    oreilles: [[27, 50], [74, 50]], cou: [50, 72, 24], lunettes: [50.3, 41, 48],
  },
  maman2: {   // la maman aux cheveux miel (racines châtain foncé, longueurs miel)
    ar: 679 / 696, genre: 'femme', poil: '#9a6234', poilFonce: '#3b2219',
    soins: ['cheveux', 'visage', 'dents'],
    dents: [46.5, 63.7, 19, 4.8], bouche: [[46.6, 62.6, 17, 2.2], [46.6, 68.1, 14, 1.9]], levres: [46.3, 63.6, 25, 8.8],
    taches: [[35, 53], [60, 53], [47, 29], [46, 72], [39, 32]],
    joues: [[35, 53], [60, 53.5]], joueR: 5,
    cheveux: { zone: [48, 30, 38, 38], taille: 22, noeuds: [[49, 0], [23, 17], [77, 17], [18, 53], [81, 53]] },
    coupes: ['base', 'chignon', 'boucles', 'tresse'], visage: [48, 50, 21, 21],
    paupieres: [[36.2, 41.3, 4.5, 1.6], [57.2, 41.8, 4.5, 1.6]], cils: [[36.2, 42.2], [57.2, 42.7]], oeil: 6,
    oreilles: [[27, 55], [71.5, 55]], cou: [47, 79, 22], lunettes: [47, 43.7, 37],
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

// Les rayons (24/12/2026, Alban : « des catégories plus représentatives ») : une idée simple par rayon, un outil dans un seul rayon.
// Chaque client a un genre (femme, homme, garcon : un petit garçon, neutre : l'ours en peluche) et ne voit QUE ce qui lui va (demande d'Alban, 19/12/2026) :
// pas de refus « hors genre », ces outils n'apparaissent jamais. outils : une liste (pour tous) ou une liste par genre ;
// pour : les genres qui ont ce rayon ; si : le rayon n'apparaît que si le client a l'un de ces soucis ; jamais de rayon vide.
// icone : art/<icone>.webp (peinte, tools/peint.py rayons), une par genre si besoin ; emoji : repli si l'image ne charge pas.
// coupe-1… = les vignettes du client (CLIENTS.coupes). 8 outils au plus par rayon (2 × 4 cases).
// laver : toujours les mêmes outils, à la même place (un outil de soin inutile pour ce client le fait secouer la tête).
const ONGLETS = {
  laver:      { icone: 'rayon-laver', emoji: '🧼', si: ['dents', 'visage'], outils: ['brosse', 'tube', 'verre', 'gant'] },
  coiffer:    { icone: 'rayon-coiffer', emoji: '💇', outils: {
    femme:  ['coupe-0', 'coupe-1', 'coupe-2', 'coupe-3', 'spray', 'secheur', 'fer', 'peigne'],
    neutre: ['coupe-0', 'coupe-1', 'coupe-2', 'coupe-3', 'spray', 'secheur', 'fer', 'peigne'],
    homme:  ['coupe-0', 'coupe-1', 'coupe-2', 'coupe-3', 'spray', 'secheur', 'gel', 'peigne'],
    garcon: ['coupe-0', 'coupe-1', 'coupe-2', 'coupe-3', 'spray', 'secheur', 'gel', 'peigne'] } },
  teinture:   { icone: 'rayon-teinture', emoji: '🌈', outils: ['pinceau-teinture', 'bac-teinture'] },
  maquillage: { icone: 'rayon-maquillage', emoji: '💄', pour: ['femme'], outils: ['palette', 'pinceau', 'gros-pinceau', 'levres-rose', 'levres-rouge', 'levres-violet', 'mascara', 'coton'] },
  // le barbier (homme) : ciseaux de la barbe ; blaireau trempé dans le bol → mousse sur les joues → rasoir (jouet) → serviette chaude, après-rasage, cire à moustache
  barbier:    { icone: 'rayon-barbier', emoji: '🪒', pour: ['homme'], outils: ['ciseaux', 'blaireau', 'bol', 'rasoir', 'serviette', 'apres', 'cire'] },
  // ce qu'on pose sur lui : dans les cheveux, sur la tête, sur le nez, aux oreilles, au cou
  parures:    { icone: { femme: 'rayon-parures', neutre: 'rayon-parures', homme: 'rayon-parures-h', garcon: 'rayon-parures-h' }, emoji: { femme: '👑', neutre: '👑', homme: '🎩', garcon: '🎩' }, outils: {
    femme:  ['barrette', 'fleur', 'couronne', 'noeud-rose', 'lunettes', 'boucles', 'collier', 'papillon'],
    neutre: ['barrette', 'fleur', 'couronne', 'noeud-rose', 'lunettes', 'papillon'],
    homme:  ['chapeau', 'casquette', 'couronne', 'lunettes-noires', 'lunettes', 'cravate', 'papillon'],
    garcon: ['chapeau', 'casquette', 'couronne', 'lunettes-noires', 'lunettes', 'cravate', 'papillon'] } },
  tampons:    { icone: 'rayon-tampons', emoji: '⭐', pour: ['femme', 'neutre', 'garcon'], outils: ['tampon-etoile', 'tampon-coeur', 'tampon-papillon', 'paillettes'] },
};
// les outils fixes (une tape les fait juste rebondir) : on y trempe un autre outil
const FIXES = ['tube', 'palette', 'bol', 'bac-teinture'];
const BAC = [['rose', .28, .275], ['bleu', .72, .275], ['violet', .28, .67], ['or', .72, .67]];
const COULEURS = { rose: '#ff6fae', rouge: '#e8304a', violet: '#9a5cf0', bleu: '#4fb8ee', or: '#f2c230', peche: '#ff9a7a', mousse: '#f2f7ff' };
// la palette (art/palette.webp) : ses godets (x, y en fraction de l'image) ; le pinceau prend la couleur du plus proche
const GODETS = [['rose', .21, .38], ['bleu', .45, .38], ['violet', .21, .74], ['or', .45, .74], ['peche', .74, .56]];
// accessoires de cheveux (largeur en % du client) : posés au point des cheveux le plus proche ; bijoux : à leur place
const ACCS = { barrette: 12, fleur: 14, couronne: 22, noeud: 16 };
const BIJOUX = ['lunettes', 'lunettes-noires', 'boucles', 'collier', 'papillon', 'cravate'];
// chapeaux (homme) : posés au sommet de la tête, un seul à la fois (largeur en % du client)
const CHAPEAUX = { chapeau: 40, casquette: 38 };
const TAMPONS = { etoile: '#ffd23f', coeur: '#ff5c93', papillon: '#9a5cf0' };
// l'envie du client (objectifs du chaton, après les soucis) : 1 à 3 choses tirées parmi ce qui lui va ; toujours (2 à 4 objectifs en tout).
// Les valeurs viennent des rayons qu'il voit (jamais une envie qu'on ne peut pas faire) ; jamais deux fois la même envie de suite.
// rase : rasé de près (mousse puis rasoir) ; moustache : frisée à la cire ; gel : cheveux brillants ; chapeau : chapeau ou casquette.
const ENVIES = {
  femme:  ['coupe', 'acc', 'rouge', 'fard', 'tampon', 'bijou', 'teinture'],
  neutre: ['coupe', 'acc', 'tampon', 'bijou', 'teinture'],
  homme:  ['coupe', 'rase', 'moustache', 'chapeau', 'bijou', 'gel', 'teinture'],
  garcon: ['coupe', 'chapeau', 'bijou', 'gel', 'teinture', 'tampon'],
};
// sans objectif (liens de test) : les idées que montre la main 👆, dans l'ordre
const IDEES = {
  femme:  [['coupe'], ['acc', 'fleur'], ['rouge', 'rose'], ['bijou', 'lunettes']],
  neutre: [['coupe'], ['acc', 'noeud'], ['tampon', 'etoile'], ['bijou', 'lunettes']],
  homme:  [['rase'], ['moustache'], ['chapeau', 'chapeau'], ['bijou', 'cravate']],
  garcon: [['coupe'], ['chapeau', 'casquette'], ['tampon', 'etoile'], ['bijou', 'papillon']],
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
  suite: 3,           // tout est fait : s de fête avant le client suivant (il arrive tout seul)
  attente: 8,         // … après avoir attendu qu'elle lâche l'outil qu'elle tient (au plus, en s)
  frottis: .5,        // maquillage : assez frotté pour compter (en largeurs de 10 % du client)
};
