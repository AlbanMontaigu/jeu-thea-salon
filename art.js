/* ====== Le salon : dessins SVG (pas de logique) ======
   Les clients et les outils sont peints (art/*.webp, tools/peint.py). Ici : ce qui se pose dessus et s'en va
   (taches, nœuds, mèches, mousse, dents sales), le maquillage posé, et les petits effets (étoiles, cœurs, gouttes).
   Chaque dessin remplit son viewBox ; le moteur le pose dans une case en % du client. */

const svg = (vb, inner, cls = '') => `<svg viewBox="${vb}" class="${cls}"${cls === 'preserve-none' ? ' preserveAspectRatio="none"' : ''} aria-hidden="true">${inner}</svg>`;

// une tache barbouillée : forme molle irrégulière (graine = numéro), reflet clair
function TACHE(col, seed = 1) {
  const n = 9, pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, r = 36 + 10 * Math.sin(seed * 3.1 + i * 2.3) + 6 * Math.cos(seed * 1.7 + i * 4.1);
    pts.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r * .86]);
  }
  const d = pts.map((p, i) => { const q = pts[(i + 1) % n]; return `${i ? '' : `M${((p[0] + pts[n - 1][0]) / 2).toFixed(1)} ${((p[1] + pts[n - 1][1]) / 2).toFixed(1)}`} Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`; }).join(' ');
  const g = 'g' + Math.random().toString(36).slice(2, 7);
  return svg('0 0 100 100', `<defs><radialGradient id="${g}" cx=".42" cy=".38" r=".65"><stop offset="0" stop-color="${col.c}"/><stop offset="1" stop-color="${col.c2}"/></radialGradient></defs>
    <path d="${d}" fill="url(#${g})" opacity=".92"/>
    <circle cx="${70 + 6 * Math.sin(seed)}" cy="${72}" r="7" fill="${col.c2}" opacity=".9"/>
    <circle cx="${24}" cy="${30 + 5 * Math.cos(seed)}" r="5" fill="${col.c}" opacity=".9"/>
    <ellipse cx="38" cy="34" rx="10" ry="5" fill="#fff" opacity=".3" transform="rotate(-25 38 34)"/>`);
}

// un nœud dans les cheveux : boucles emmêlées + mèches rebelles qui dépassent
function NOEUD_CHEVEUX(c, f, seed = 1) {
  // cheveux clairs (mamie) : un nœud blanc sur blanc ne se voit pas → brins gris foncé
  const lum = parseInt(c.slice(1, 3), 16) * .3 + parseInt(c.slice(3, 5), 16) * .59 + parseInt(c.slice(5, 7), 16) * .11;
  if (lum > 170) { c = f; f = '#3f3a36'; }
  const s = k => Math.sin(seed * 2.7 + k);
  const loops = [0, 1, 2, 3].map(k => {
    const cx = 50 + 14 * s(k), cy = 50 + 12 * s(k + 5), rx = 16 + 6 * s(k + 2), ry = 10 + 4 * s(k + 3);
    return `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" transform="rotate(${(40 * k + 20 * s(k)).toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`;
  }).join('');
  const frisotte = [0, 1, 2, 3, 4].map(k => {
    const a = k / 5 * Math.PI * 2 + seed, x = 50 + Math.cos(a) * 30, y = 50 + Math.sin(a) * 26;
    const x2 = 50 + Math.cos(a) * 48, y2 = 50 + Math.sin(a) * 44;
    return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} Q${(x2 + 8 * s(k)).toFixed(1)} ${(y + 6).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
  }).join('');
  return svg('0 0 100 100', `<g fill="none" stroke-linecap="round">
    <g stroke="#3a2a22" stroke-opacity=".55" stroke-width="15">${loops}${frisotte}</g>
    <g stroke="${f}" stroke-width="11">${loops}${frisotte}</g>
    <g stroke="${c}" stroke-width="6">${loops}${frisotte}</g>
    <g stroke="#fff" stroke-opacity=".22" stroke-width="1.8">${loops}</g></g>`);
}

// une mèche de barbe qui dépasse (pointe vers le haut du viewBox ; le moteur la tourne vers l'extérieur) : touffe de brins dodus
function MECHE(c, f) {
  const g = 'm' + Math.random().toString(36).slice(2, 7);
  const brin = (x0, x1, tx, ty, bend) => `<path d="M${x0} 60 Q${(x0 + tx) / 2 + bend} 32 ${tx} ${ty} Q${(x1 + tx) / 2 + bend} 34 ${x1} 60Z"/>`;
  return svg('0 0 40 60', `<defs><linearGradient id="${g}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${f}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${f}"/></linearGradient></defs>
    <g fill="url(#${g})" stroke="${f}" stroke-width="1.4" stroke-linejoin="round">
    ${brin(10, 20, 4, 6, -3)}${brin(22, 32, 36, 8, 3)}${brin(14, 27, 19, 0, 0)}${brin(12, 22, 10, 14, -1)}${brin(19, 30, 29, 13, 1)}</g>
    <path d="M17 50 Q16 30 19 6" stroke="#fff" stroke-opacity=".25" stroke-width="1.6" fill="none"/>`);
}

// dents sales (dans la boîte des dents) : taches jaunes et un bout de salade
function DENTS_SALES(seed = 1) {
  const s = k => Math.sin(seed * 1.9 + k * 2.2);
  const jaunes = [0, 1, 2, 3].map(k => `<ellipse cx="${(14 + k * 24 + 5 * s(k)).toFixed(1)}" cy="${(14 + 16 * (k % 2)).toFixed(1)}" rx="${(8 + 2 * s(k + 1)).toFixed(1)}" ry="7" fill="#e3c24a" opacity=".85"/>`).join('');
  const x = 30 + 40 * Math.abs(s(9));
  return svg('0 0 100 40', `${jaunes}
    <path d="M${x} 8 q8 -6 16 0 q-2 9 -8 12 q-6 -3 -8 -12z" fill="#5fbf3a" stroke="#3b8a22" stroke-width="1.6"/>
    <path d="M${x + 8} 6 v12" stroke="#3b8a22" stroke-width="1.2"/>`);
}

// une rangée de dents sales de la bouche ouverte (haut ou bas) : taches jaunes, le bout de salade en haut
function DENTS_RANG(seed = 1, salade = false) {
  const s = k => Math.sin(seed * 1.9 + k * 2.2);
  const jaunes = [0, 1, 2].map(k => `<ellipse cx="${(18 + k * 32 + 6 * s(k)).toFixed(1)}" cy="50" rx="${(10 + 2 * s(k + 1)).toFixed(1)}" ry="34" fill="#e3c24a" opacity=".85"/>`).join('');
  const x = 30 + 34 * Math.abs(s(9));
  return svg('0 0 100 100', jaunes + (salade ? `<path d="M${x} 10 q9 -8 18 0 q-2 50 -9 80 q-7 -30 -9 -80z" fill="#5fbf3a" stroke="#3b8a22" stroke-width="2"/>` : ''), 'preserve-none');
}

// mousse de dentifrice : quelques bulles (le moteur en montre plus à mesure qu'on brosse)
function MOUSSE(n = 10) {
  let b = '';
  for (let i = 0; i < n; i++) {
    const x = 8 + (i * 37) % 84, y = 8 + (i * 23) % 26, r = 5 + (i * 7) % 6;
    b += `<g class="bulle"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#bfe9f3" stroke-width="1.2"/><circle cx="${x - r * .35}" cy="${y - r * .35}" r="${r * .3}" fill="#e6f8ff"/></g>`;
  }
  return svg('0 0 100 40', b);
}

// cheveux mouillés : un lustre doux sur la zone des cheveux
const MOUILLE = () => svg('0 0 100 100', `<defs><radialGradient id="mouille-g"><stop offset="0" stop-color="#bfe8ff" stop-opacity=".55"/><stop offset=".7" stop-color="#bfe8ff" stop-opacity=".25"/><stop offset="1" stop-color="#bfe8ff" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="50" cy="50" rx="50" ry="50" fill="url(#mouille-g)"/>
  <g fill="#fff" opacity=".8"><circle cx="30" cy="30" r="2.5"/><circle cx="66" cy="38" r="2"/><circle cx="48" cy="62" r="2.2"/><circle cx="74" cy="64" r="1.8"/><circle cx="24" cy="58" r="1.6"/></g>`, 'preserve-none');

// petits effets
const STAR = c => svg('-10 -10 20 20', `<path d="M0 -9 L2.4 -2.6 L9 -2.6 L3.7 1.4 L5.6 8 L0 4 L-5.6 8 L-3.7 1.4 L-9 -2.6 L-2.4 -2.6Z" fill="${c}" stroke="#fff" stroke-width="1.2"/>`);
const HEART = c => svg('-10 -10 20 20', `<path d="M0 8 C-9 1 -9 -7 -3.5 -7 C-1 -7 0 -4.5 0 -4.5 C0 -4.5 1 -7 3.5 -7 C9 -7 9 1 0 8Z" fill="${c}" stroke="#fff" stroke-width="1.2"/>`);
const GOUTTE = () => svg('-10 -10 20 20', `<path d="M0 -8 C4 -2 6 2 6 4 A6 6 0 0 1 -6 4 C-6 2 -4 -2 0 -8Z" fill="#9fdcff" stroke="#fff" stroke-width="1"/>`);
const BRUME = () => svg('-10 -10 20 20', `<circle r="7" fill="#e6f6ff" opacity=".85"/><circle r="4" cx="3" cy="-2" fill="#fff"/>`);
const BULLE_FX = () => svg('-10 -10 20 20', `<circle r="7" fill="#fff" stroke="#bfe9f3" stroke-width="1.4"/><circle r="2" cx="-2.5" cy="-2.5" fill="#e6f8ff"/>`);

/* ====== Beauté ====== */
// une boucle (fer à boucler) : petit ressort de cheveux, aux couleurs du poil
const BOUCLE = (c, f) => svg('-12 -12 24 24', `<path d="M-1 -10 C8 -10 8 -3 0 -3 C-8 -3 -8 4 0 4 C8 4 8 11 -1 11" fill="none" stroke="${f}" stroke-width="5" stroke-linecap="round"/>
  <path d="M-1 -10 C8 -10 8 -3 0 -3 C-8 -3 -8 4 0 4 C8 4 8 11 -1 11" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
  <path d="M1 -9 C5 -9 6 -6 4 -5" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/>`);
// les cils (mascara) : posés sur le haut de l'œil, ils poussent (scaleY) quand on passe la brosse
const CILS = () => svg('0 0 100 50', `<g fill="none" stroke="#2a1a22" stroke-width="5" stroke-linecap="round">
  <path d="M10 48 Q2 30 0 14"/><path d="M28 44 Q22 22 22 4"/><path d="M50 42 Q50 20 52 0"/><path d="M72 44 Q78 22 80 4"/><path d="M90 48 Q98 30 100 14"/></g>`, 'preserve-none');
// formes des tampons (chemins pour le canvas, dessinés dans un carré -10..10)
const FORMES = {
  etoile: 'M0 -9 L2.4 -2.6 L9 -2.6 L3.7 1.4 L5.6 8 L0 4 L-5.6 8 L-3.7 1.4 L-9 -2.6 L-2.4 -2.6Z',
  coeur: 'M0 8 C-9 1 -9 -7 -3.5 -7 C-1 -7 0 -4.5 0 -4.5 C0 -4.5 1 -7 3.5 -7 C9 -7 9 1 0 8Z',
  papillon: 'M0 -5 C-3 -10 -10 -9 -9 -3 C-8 1 -3 1 -1 0 C-4 2 -8 6 -5 8 C-2 9 -1 5 0 2 C1 5 2 9 5 8 C8 6 4 2 1 0 C3 1 8 1 9 -3 C10 -9 3 -10 0 -5Z',
};
// les lèvres du grand sourire (même dessin que LEVRES, carré 0..100) : le rouge à lèvres ne sort pas de là
const LEVRES_D = 'M0 18 C14 8 32 -2 50 7 C68 -2 86 8 100 18 Q50 11 0 18Z M0 18 C8 62 30 100 50 100 C70 100 92 62 100 18 C90 52 70 83 50 83 C30 83 10 52 0 18Z';
// bulle d'envie : un œil fardé de la couleur voulue, un rond de couleur (craie)
const FARD_ICONE = col => svg('0 0 40 30', `<path d="M4 18 Q20 -2 36 18" fill="${col}" opacity=".85"/><path d="M4 18 Q20 4 36 18 Q20 30 4 18Z" fill="#fff" stroke="#5a3a3a" stroke-width="1.5"/><circle cx="20" cy="18" r="5" fill="#6b4a2a"/><circle cx="21.5" cy="16.5" r="1.5" fill="#fff"/>`);

/* ---- le barbier (homme) ---- */
// un flocon de mousse à raser (plusieurs boules blanches, un peu de gris-bleu pour le relief) ; i : variante
function MOUSSE_RASER(i = 0) {
  const P = [[50, 55, 26], [30, 50, 18], [70, 48, 19], [42, 32, 17], [62, 33, 15], [50, 72, 17], [26, 66, 12], [74, 66, 13]];
  let b = '';
  P.forEach(([x, y, r], k) => { const d = ((i * 7 + k * 3) % 5) - 2; b += `<circle cx="${x + d}" cy="${y - d}" r="${r}" fill="#f7faff" stroke="#c9d6e6" stroke-width="1.6"/>`; });
  P.slice(0, 5).forEach(([x, y, r]) => { b += `<circle cx="${x - r * .3}" cy="${y - r * .35}" r="${r * .32}" fill="#ffffff"/>`; });
  return svg('0 0 100 100', b);
}
// une pointe de moustache frisée à la cire (gauche : part du bout de la moustache vers la gauche et s'enroule vers le haut)
const POINTE = (f, c) => svg('0 0 40 30', `<g fill="none" stroke-linecap="round">
  <path d="M38 20 C30 25 16 26 9 19 C4 13 9 6 15 9 C19 11 17 16 13 15" stroke="${f}" stroke-width="6"/>
  <path d="M38 20 C30 25 16 26 9 19 C4 13 9 6 15 9 C19 11 17 16 13 15" stroke="${c}" stroke-width="3"/>
  <path d="M30 21 C24 23 18 23 13 20" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/></g>`);
// bulle d'envie : une moustache frisée
const MOUSTACHE_ICONE = (f, c) => svg('0 0 80 34', `<g transform="translate(2 4)">${POINTE(f, c).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>
  <g transform="translate(78 4) scale(-1 1)">${POINTE(f, c).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>
  <path d="M38 24 C34 18 46 18 42 24 Z" fill="${f}"/><ellipse cx="40" cy="24" rx="6" ry="4" fill="${f}"/>`);
