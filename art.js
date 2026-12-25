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

// un nœud dans les cheveux : une fenêtre ronde à bords doux sur la peinture emmêlée du client (art/<id>-emmele.webp,
// tools/peint.py emmele), calée au pixel sur son image : la peinture posée exactement en place, aucun trait ni raccord.
// x, y : centre du nœud, w : largeur de la fenêtre (en % du client, carrée à l'écran) ; la peinture couvre le client + HAUT % au-dessus.
function NOEUD_CHEVEUX(id, x, y, w, ar) {
  const h = w * ar, pct = v => v.toFixed(2) + '%';
  return `<img src="art/${id}-emmele.webp" alt="" style="left:${pct(-(x - w / 2) / w * 100)};top:${pct(-(y - h / 2 + HAUT) / h * 100)};width:${pct(100 / w * 100)};height:${pct((100 + HAUT) / h * 100)}">`;
}

// Pinceau de fibres courbes, racines fondues. Image réutilisable dans la loupe du guide.
const poilsPeints = new Map();
function MECHE(blanc, variante) {
  const key = `${blanc}-${variante}`;
  if (!poilsPeints.has(key)) {
    const toile = document.createElement('canvas'); toile.width = 180; toile.height = 210;
    const ctx = toile.getContext('2d');
    const tons = blanc ? ['#b19fa8','#d6c6cd','#ede0e2','#fff7f4'] : ['#381f22','#503035','#663f39','#95675b'];
    let seed = 53 + variante;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const pli = [28,-18,8,-33][variante];
    for (let i=0; i<480; i++) {
      const u = rnd()*2-1, fin = 20 + 30*u*u + rnd()*32 + 14*Math.sin(8*u+variante);
      const x = 90 + 60*u, v = 90 + pli*.65 + u*45 + Math.sin(u*6)*6;
      const ton = Math.min(3,Math.max(0, Math.floor(2.6 - 1.5*Math.abs(u) + .55*Math.cos(u*11) + rnd()-.5)));
      ctx.beginPath(); ctx.moveTo(x,209);
      ctx.bezierCurveTo(x-pli*1.6,145,v+pli*1.3,fin+43,v,fin);
      ctx.lineWidth = i<220 ? 4 : 1.6; ctx.globalAlpha = i<220 ? .6 : .32;
      ctx.lineCap = 'round'; ctx.strokeStyle = tons[ton]; ctx.stroke();
    }
    const masque = ctx.createLinearGradient(0,0,0,210);
    masque.addColorStop(0,'transparent'); masque.addColorStop(.26,'black');
    masque.addColorStop(.68,'black'); masque.addColorStop(1,'transparent');
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = masque; ctx.fillRect(0,0,180,210);
    poilsPeints.set(key, toile.toDataURL());
  }
  return `<img alt="" src="${poilsPeints.get(key)}">`;
}

// Repousse : brins courts orientés vers la mâchoire, sans contour de pastille.
function REPOUSSE(blanc, dir, i) {
  let traits = '';
  for (let j=0; j<7; j++) {
    const angle = j*2.4+i, r = 5.5*Math.sqrt(j);
    const x = 22+r*Math.cos(angle), y = 18+r*Math.sin(angle);
    traits += `<path d="M${x} ${y} l${dir*(1+j%4)} ${4+(j+i)%4}" opacity="${.55+.18*(j%3)}"/>`;
  }
  return svg('0 0 44 44', `<g stroke="${blanc ? '#946c61' : '#472928'}" stroke-width="2.4" stroke-linecap="round">${traits}</g>`);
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
// Localisateur commun : sommet de la paupière à y=20, coin externe à gauche.
const CILS = () => svg('0 0 100 48', `<g fill="#391e22">
  <path d="M0 47 C6 13 72 4 100 44 C74 15 18 19 0 47Z"/>
  <path d="M13 34 Q0 32 -5 16 Q4 27 20 28Z M24 28 Q11 23 10 7 Q15 19 31 24Z
    M36 24 Q25 16 28 3 Q30 16 42 22Z M49 22 Q42 13 46 5 Q46 16 54 22Z"/>
</g>`, 'preserve-none');
// Dégradé en arc, transparent de chaque côté ; pas de teinte sur le blanc de l’œil.
function OMBRE(i) {
  const id = 'poudre-' + i;
  return svg('0 0 100 48', `<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="50" cy="30" r="51" gradientTransform="translate(0 3) scale(1 .9)">
    <stop offset=".34" stop-color="currentColor"/><stop offset=".68" stop-color="currentColor" stop-opacity=".62"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>
    <path d="M0 47 C6 13 72 4 100 44 L105 -18 H-5 Z" fill="url(#${id})"/>`, 'preserve-none');
}
// formes des tampons (chemins pour le canvas, dessinés dans un carré -10..10)
const FORMES = {
  etoile: 'M0 -9 L2.4 -2.6 L9 -2.6 L3.7 1.4 L5.6 8 L0 4 L-5.6 8 L-3.7 1.4 L-9 -2.6 L-2.4 -2.6Z',
  coeur: 'M0 8 C-9 1 -9 -7 -3.5 -7 C-1 -7 0 -4.5 0 -4.5 C0 -4.5 1 -7 3.5 -7 C9 -7 9 1 0 8Z',
  papillon: 'M0 -5 C-3 -10 -10 -9 -9 -3 C-8 1 -3 1 -1 0 C-4 2 -8 6 -5 8 C-2 9 -1 5 0 2 C1 5 2 9 5 8 C8 6 4 2 1 0 C3 1 8 1 9 -3 C10 -9 3 -10 0 -5Z',
};
// Tracés sur les portraits, repère centré sur c.levres, largeur tactile = 200 unités.
// La lèvre supérieure et l’inférieure entourent l’ouverture sans colorer les dents.
const BOUCHES = {
  fille: {
    content: 'M69 69 Q135 81 201 67 Q132 121 69 69Z',
    grimace: 'M48 75 C63 15 111 74 164 51 Q217 31 228 75 C202 26 165 73 120 62 Q55 42 48 75Z M49 98 C64 126 116 88 190 108 Q213 112 226 99 C213 137 136 100 79 116 Q53 116 49 98Z',
    ouvre: 'M42 77 C51 25 108 49 190 42 Q225 43 234 76 C209 36 175 64 108 54 Q58 49 42 77Z M41 116 Q57 165 116 162 C188 167 215 160 235 116 Q226 177 149 175 Q48 180 41 116Z',
    ravi: 'M54 55 C77 43 110 58 147 53 Q210 44 221 52 Q157 68 54 55Z M56 74 C84 136 182 139 220 75 C197 152 85 155 56 74Z',
  },
  mamie: {
    content: 'M74 75 Q123 99 177 74 C166 99 101 109 74 80Z',
    grimace: 'M21 98 C36 17 95 76 129 72 C164 71 211 22 230 96 C205 32 165 85 126 78 C78 75 44 34 21 98Z M23 118 C37 155 98 99 183 126 Q216 137 230 118 Q218 144 168 132 Q122 118 68 133 Q31 143 23 118Z',
    ouvre: 'M20 92 C39 35 81 73 129 73 C167 73 205 36 231 92 C207 47 171 82 128 79 C79 79 48 47 20 92Z M20 125 Q35 172 116 169 Q219 175 230 123 Q224 181 121 177 Q30 182 20 125Z',
    ravi: 'M48 59 Q53 52 93 58 C132 65 173 49 198 57 Q189 57 142 65 Q113 69 48 59Z M49 76 C73 141 172 144 199 76 C183 151 66 155 49 76Z',
  },
  maman: {
    content: 'M51 56 C83 65 110 52 139 61 C171 53 187 65 222 57 Q192 108 141 109 Q89 109 51 56Z',
    grimace: 'M38 81 Q50 26 138 42 Q223 27 241 81 C216 34 166 75 105 56 Q54 45 38 81Z M35 97 Q42 121 84 108 Q140 96 205 110 Q236 119 242 95 Q239 134 184 125 Q131 120 81 126 Q39 131 35 97Z',
    ouvre: 'M42 65 Q48 15 142 25 Q230 14 236 65 Q226 27 166 37 C107 40 60 17 42 65Z M42 96 C55 167 91 184 142 184 C195 184 219 166 236 96 C224 180 191 202 142 202 C83 202 53 177 42 96Z',
    ravi: 'M54 40 C90 48 108 34 143 43 C172 35 203 44 224 40 Q148 76 54 40Z M57 57 C83 93 93 140 144 141 C186 141 202 86 224 57 C201 122 187 164 144 164 C101 163 82 121 57 57Z',
  },
  mamie2: {
    content: 'M48 61 C83 70 111 66 142 74 Q203 68 234 65 Q145 150 48 61Z',
    grimace: 'M42 86 C43 38 91 53 139 59 C177 54 234 43 234 83 C225 44 184 71 140 71 C86 68 54 42 42 86Z M43 91 Q51 113 86 108 Q143 101 205 111 Q226 114 233 91 Q225 127 203 123 Q143 117 79 123 Q48 122 43 91Z',
    ouvre: 'M50 79 C53 40 92 46 138 53 C176 48 220 39 227 81 C218 43 177 64 138 63 C94 59 59 43 50 79Z M50 92 C57 165 82 179 139 179 C195 179 216 163 226 99 C222 179 195 193 139 192 C76 193 56 174 50 92Z',
    ravi: 'M49 60 C77 63 108 63 139 70 Q185 66 232 68 Q190 77 140 80 Q83 73 49 60Z M53 68 Q137 148 232 73 C177 150 102 142 53 68Z',
  },
  maman2: {
    content: 'M54 55 Q94 63 135 68 Q183 65 225 58 Q188 103 136 104 Q89 100 54 55Z',
    grimace: 'M56 82 C60 50 99 57 140 61 C172 57 217 50 225 82 C214 53 179 72 139 72 C96 69 69 49 56 82Z M56 90 Q65 108 112 106 Q212 113 225 91 Q219 128 142 126 Q64 124 56 90Z',
    ouvre: 'M59 83 Q67 45 131 55 C181 49 216 55 223 85 C208 49 165 71 130 65 Q68 54 59 83Z M60 88 C78 153 197 158 222 90 C205 174 79 178 60 88Z',
    ravi: 'M52 51 Q101 61 136 65 Q181 63 228 56 Q186 71 139 75 Q99 69 52 51Z M52 60 C90 125 191 114 230 61 C192 140 95 147 52 60Z',
  },
};
// bulle d'envie : un œil fardé de la couleur voulue, une mèche de la couleur demandée
const MECHE_ICONE = col => svg('0 0 48 48', `<path d="M37 3C8 3 2 20 15 31Q19 37 6 42C29 51 39 36 31 24Q22 10 37 3Z" fill="${col}" stroke="#512451" stroke-width="1.4"/><path d="M28 7Q5 16 21 32Q8 16 28 7M31 30Q33 41 16 43Q29 39 31 30" fill="white"/>`);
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
