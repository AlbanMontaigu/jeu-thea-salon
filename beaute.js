/* ====== Le salon : la beauté (après les soins) — coiffer, maquiller, bijoux ======
   Tout est libre et réversible, jamais de « faux » : coiffure au choix (vignettes), vaporisateur puis sèche-cheveux, fer à boucler
   (mèche par mèche), teinture au pinceau, accessoires posés sur les cheveux (au point le plus proche,
   on peut les déplacer ou les enlever), fard (pinceau trempé dans la palette, sur les paupières), blush (gros pinceau, sur les joues),
   rouge à lèvres (frotter), mascara (les cils poussent), coton (efface), tampons, paillettes, bijoux.
   Peinture (teinture, maquillage) : deux canvas locaux au client (.haut), jamais de repeint plein écran.
   Chargé avant game.js : ACT_BEAUTE rejoint ACT, BEAUTE.spray / BEAUTE.peigne prennent le relais des soins pendant la beauté. */

const HAUT = 14;           // la toile des coiffures dépasse de 14 % (de la hauteur du client) au-dessus de sa tête (tools/peint.py)
const TOILE = 320;         // largeur des canvas de peinture (px)
const enBeaute = () => game.phase === 'beaute';
// sur le client, coiffure comprise (la toile haute dépasse au-dessus de sa tête et sur les côtés)
const surClient = p => { const r = cRect(), h = r.height * HAUT / 100, w = r.width * .1;
  return p.x > r.left - w && p.x < r.right + w && p.y > r.top - h && p.y < r.bottom; };
const L_ = () => game.look;
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const tic = {}; const toutes = (k, ms) => { const t = performance.now(); if (t - (tic[k] || 0) < ms) return false; tic[k] = t; return true; };

/* ====== Calques du client : coiffure, visages, peinture ====== */
function nouveauLook() {
  return { coupe: 'base', mouille: 0, seche: false, boucles: [], ferD: 0, teinture: {}, fard: {}, blush: {}, rouge: {}, rougeDernier: null, fardDernier: null,
    cilsP: [0, 0], tampons: {}, paillettes: 0, poses: [], bijoux: {}, couleur: {}, faits: new Set(), mask: null, maskCv: null,
    gelP: 0, savon: false, mousse: [], apres: [0, 0], glints: [], cire: [0, 0], pointes: [] };
}
function calques() {
  const c = C(), id = game.client, L = game.look = nouveauLook();
  const W = TOILE, Hh = Math.round(W / c.ar * (1 + HAUT / 100));
  const coupe = el('img', 'haut coupe'); coupe.alt = ''; L.coupeImg = coupe;
  const [vx, vy, vrx, vry] = c.visage;
  const vis = EXPR.map(e => { const i = el('img', 'visage'); i.src = `art/${id}-${e}-v.webp`; i.alt = ''; i.dataset.e = e;
    Object.assign(i.style, { left: vx - vrx + '%', top: vy - vry + '%', width: 2 * vrx + '%', height: 2 * vry + '%' }); return i; });
  const cv = cls => { const n = el('canvas', 'haut ' + cls); n.width = W; n.height = Hh; return n; };
  L.cvTeinture = cv('teinture-cheveux'); L.cvFard = cv('fard'); L.fx = el('div', 'haut cheveux-fx'); L.gel = el('div', 'haut cheveux-fx gel');
  L.frisures = el('div', 'haut cheveux-fx frisures');
  L.frisures.style.opacity = '1';
  clientEl.append(coupe, ...vis, L.frisures, L.cvTeinture, L.fx, L.gel, L.cvFard);
  const paupiere = (cls, dessin, [x, y], i) => {
    const n = souci(cls, dessin(i), x, y, c.oeil, c.oeil * c.ar * .48);
    gsap.set(n, { scaleX: i ? -1 : 1, opacity: 0 });
    return n;
  };
  if (BOUCHES[id]) {
    const [x, y, w] = c.levres;
    L.baume = souci('baume', svg('0 -25 280 230', '<path fill="currentColor"/>', 'preserve-none'), x, y, w * 1.4, w * c.ar * 1.15);
    L.baume.style.opacity = 0;
    clientEl.insertBefore(L.baume, L.cvFard);
  }
  // Un seul voile par pommette, sous les tampons. Les repères tactiles restent inchangés.
  L.pommettes = c.genre !== 'femme' ? [] : c.joues.map(([x, y], i) => {
    const sens = i ? -1 : 1, r = c.joueR;
    const retrait = { maman: 2.8, mamie: 1.8, maman2: -1.6 }[id] ?? .7;
    const hauteur = { mamie2: -1.6, maman2: -.8 }[id] ?? 0;
    const n = souci('pommette', '', x + sens * retrait, y + hauteur, 2.5 * r, 1.42 * r * c.ar);
    n.style.rotate = sens * 19 + 'deg';
    n.style.opacity = 0;
    clientEl.insertBefore(n, L.cvFard);
    return n;
  });
  L.ombres = c.cils.map((q, i) => paupiere('ombre', OMBRE, q, i));
  L.cils = c.cils.map((q, i) => paupiere('cils', CILS, q, i));
  c.coupes.forEach(k => { if (k !== 'base') { const i = new Image(); i.src = `art/${id}-coupe-${k}.webp`; } });
  masque('base');
}
// le masque des cheveux de la coiffure (art/<client>-cheveux-<coupe>.webp) : où s'accrochent les accessoires
const MASQUES = {};
function masque(k, puis) {
  const L = game.look, src = `art/${game.client}-cheveux-${k}.webp`, W = L.cvFard.width, H = L.cvFard.height;
  const fini = img => {
    if (game.look !== L || L.coupe !== k) return;
    const m = document.createElement('canvas'); m.width = W; m.height = H;
    const x = m.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H);
    L.maskCv = m; L.mask = x.getImageData(0, 0, W, H);
    [L.fx, L.gel, L.frisures].forEach(n => { n.style.webkitMaskImage = n.style.maskImage = `url(${src})`; });
    if (puis) puis();
  };
  L.mask = null; L.maskTeinture = null; L.meches = null; L.teinture = {};
  // Masque indépendant de l'accroche : pas de joues, de sourcils ni de barbe.
  const couleur = `art/${game.client}-teinture-${k}.webp`;
  const pigment = MASQUES[couleur] ||= Object.assign(new Image(), { src: couleur });
  const courant = () => game.look === L && L.coupe === k;
  const charge = () => {
    if (!courant()) return;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'); ctx.drawImage(pigment, 0, 0, W, H);
    L.maskTeinture = ctx.getImageData(0, 0, W, H);
  };
  if (pigment.complete && pigment.naturalWidth) charge();
  else pigment.addEventListener('load', charge, { once: true });
  surErreur(pigment, () => { if (courant()) sansTeinture(); });
  const img = MASQUES[src] || (MASQUES[src] = Object.assign(new Image(), { src }));
  if (img.complete && img.naturalWidth) fini(img); else img.addEventListener('load', () => fini(img), { once: true });
  // le masque ne charge pas : l'envie ne garde rien qui en dépend (guide.js sansMasque)
  surErreur(img, () => { if (game.look === L && L.coupe === k) sansMasque(); });
}

/* ====== Repère de la toile (canvas) : écran ↔ toile ↔ % du client ====== */
function toCv(p) { const L = game.look, r = L.cvFard.getBoundingClientRect(); return { x: (p.x - r.left) * L.cvFard.width / r.width, y: (p.y - r.top) * L.cvFard.height / r.height }; }
const pc = (x, y) => { const L = game.look; return { x: x / 100 * L.cvFard.width, y: (y + HAUT) / (100 + HAUT) * L.cvFard.height }; };
const cvPct = q => { const L = game.look; return [q.x / L.cvFard.width * 100, q.y / L.cvFard.height * (100 + HAUT) - HAUT]; };
const R = k => TOILE * k / 100;                         // k % de la largeur du client, en px de toile
const RH = k => game.look.cvFard.height / (1 + HAUT / 100) * k / 100;
function cvEcran(q) { const L = game.look, r = L.cvFard.getBoundingClientRect(); return { x: r.left + q.x * r.width / L.cvFard.width, y: r.top + q.y * r.height / L.cvFard.height }; }
function cheveu(x, y) {
  const m = game.look.mask; if (!m) return false; x |= 0; y |= 0;
  return x >= 0 && y >= 0 && x < m.width && y < m.height && m.data[(y * m.width + x) * 4 + 3] > 90;
}
// le point des cheveux le plus proche de q (toile), à moins de r ; null sinon
function presCheveu(q, r) {
  if (cheveu(q.x, q.y)) return q;
  let best = null, bd = Infinity; const st = Math.max(1, r / 10);
  for (let dy = -r; dy <= r; dy += st) for (let dx = -r; dx <= r; dx += st) {
    const d = dx * dx + dy * dy; if (d < bd && d <= r * r && cheveu(q.x + dx, q.y + dy)) { bd = d; best = { x: q.x + dx, y: q.y + dy }; }
  }
  return best;
}
// pour chaque point de la toile le long du dernier mouvement du doigt (pas de trou quand on va vite)
function trait(p, dx, dy, fn) {
  const a = toCv({ x: p.x - dx, y: p.y - dy }), b = toCv(p), n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3));
  for (let i = 1; i <= n; i++) fn({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n });
}
function dab(x, q, r, col, a) {
  const g = x.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
  g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0));
  x.fillStyle = g; x.beginPath(); x.arc(q.x, q.y, r, 0, 7); x.fill();
}
// Le masque seul décide du contour. À l'intérieur, la raie et les attaches
// suivent des courbes ; les deux côtés partagent exactement la même lumière.
function meche(id, k, x, y) {
  const axe = id === 'fille' ? 108 : id === 'maman' ? 105 : id === 'maman2' ? 97 : 100;
  const cote = x < axe + 4 * Math.sin((y - 26) / 12) ? 1 : 2;
  if (id === 'ours' || id === 'papa' || id === 'garcon' || id === 'papi' || id === 'lion' || (id === 'mamie' && k === 'base') || (id === 'maman' && k === 'courte')) return 1;
  if (id === 'maman2') return k === 'chignon' && y < 42 ? 3 : k === 'tresse' && x < 75 && y > 125 ? 4 : cote;
  if (id === 'mamie2') return k === 'chignon' && y < 28.4 ? 3 : k === 'tresse' && x < 60 && y > 120 ? 4 : cote;
  if (id === 'maman') return k === 'chignon' && y < 48 ? 3 : k === 'tresse' && x < 88 && y > 118 ? 4 : cote;
  if (k === 'couettes' && Math.abs(x - axe) > 46 + 4 * Math.sin(y / 13)) return cote + 2;
  if (k === 'chignon' && y < 28 + .006 * (x - 110) ** 2) return 3;
  if (k === 'tresse' && x > 120 && y > 87 - .014 * (x - 134) ** 2) return 4;
  return cote;
}
// Préparer une seule fois les pixels de chaque mèche et la lumière du dessin
// original. On ne rééchantillonne jamais une teinture précédente.
function prepareTeinture(L) {
  const base = L.coupe === 'base', img = base ? $('.expr.on', clientEl) : L.coupeImg;
  if (!img?.naturalWidth || !L.maskTeinture) return;
  const { width: w, height: h, data } = L.maskTeinture, cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'), top = base ? h * HAUT / (100 + HAUT) : 0;
  ctx.drawImage(img, base ? 0 : -.1 * w, top, base ? w : 1.2 * w, h - top);
  const src = ctx.getImageData(0, 0, w, h).data, ids = new Uint8Array(w * h), groupes = {};
  let somme = 0, poids = 0;
  for (let i = 0; i < ids.length; i++) {
    const j = i * 4, a = Math.min(data[j + 3], src[j + 3]);
    if (a < 16) continue;
    const x = i % w, y = Math.floor(i / w), k = meche(game.client, L.coupe, x * 200 / w, y * 210 / h);
    ids[i] = k;
    const g = groupes[k] ||= { pixels: [] };
    const l = .3 * src[j] + .59 * src[j + 1] + .11 * src[j + 2];
    somme += l * a; poids += a; g.pixels.push({ j, l, a });
  }
  // Dégradé au raccord des mèches uniquement. Ne jamais flouter le masque :
  // les bords du visage et des oreilles doivent rester nets.
  const raccords = [];
  if (Object.keys(groupes).length > 1) for (const g of Object.values(groupes)) {
    for (const p of g.pixels) {
      const i = p.j / 4, x = i % w;
      for (let d = 1; d <= 12; d++) {
        const a = x >= d && ids[i - d], b = x + d < w && ids[i + d];
        const haut = ids[i - d * w], bas = ids[i + d * w], k = ids[i];
        const voisin = a && a !== k ? a : b && b !== k ? b : haut && haut !== k ? haut : bas !== k && bas;
        if (voisin) {
          raccords.push({ p, g, autre: groupes[voisin], poids: .5 * (1 - d / 13) ** 2 });
          break;
        }
      }
    }
  }
  L.meches = { ids, groupes, raccords, moyen: somme / (poids || 1), image: ctx.createImageData(w, h) };
}
function teindre(q, col) {
  const L = game.look, m = L.maskTeinture;
  if (!m || q.x < 0 || q.y < 0 || q.x >= m.width || q.y >= m.height) return false;
  if (!L.meches && col) prepareTeinture(L);
  if (!L.meches) return false;
  const { ids, groupes, image, moyen } = L.meches;
  const i = Math.floor(q.y) * image.width + Math.floor(q.x), g = groupes[ids[i]];
  if (!g) return false;
  if (g.col === col || (!g.col && !col)) return true;
  g.col = col;
  g.rgb = col && (col === 'or' ? [255, 171, 53] : COULEURS[col].slice(1).match(/../g).map(v => parseInt(v, 16)));
  g.ton = col === 'or' ? .92 : .66 + moyen / 820;
  for (const { j, l, a } of g.pixels) {
    if (!col) { image.data[j + 3] = 0; continue; }
    const relief = (l - moyen) * 1.12;
    for (let c = 0; c < 3; c++) image.data[j + c] = g.rgb[c] * g.ton + relief;
    image.data[j + 3] = a * .82;
  }
  for (const { p: { j, l, a }, g: m, autre, poids } of L.meches.raccords) {
    if (!m.col) continue;
    const relief = (l - moyen) * 1.12;
    for (let c = 0; c < 3; c++) {
      const base = m.rgb[c] * m.ton;
      image.data[j + c] = base + relief + (autre.col ? poids * (autre.rgb[c] * autre.ton - base) : 0);
    }
    image.data[j + 3] = a * .82 * (autre.col ? 1 : 1 - 2 * poids);
  }
  L.cvTeinture.getContext('2d').putImageData(image, 0, 0);
  return true;
}
function centreBac(col) {
  const r = $('img', toolEl('bac-teinture')).getBoundingClientRect(), [, x, y] = BAC.find(g => g[0] === col);
  return { x: r.left + r.width * x, y: r.top + r.height * y };
}
function trempeTeinture(n, p, lache = false) {
  const col = godet(p, 'bac-teinture', BAC); if (!col) return false;
  const L = game.look;
  // Sur le trajet du retour, ne pas reprendre le godet voisin en le traversant.
  const q = centreBac(col), distance = Math.hypot(p.x - q.x, p.y - q.y);
  if (!lache && distance >= n.distanceBac) return true;
  n.distanceBac = distance;
  if (L.couleur.teinture !== col) {
    L.couleur.teinture = col; teinte(n, col); sound('blop'); game.essais = 0; armHelp();
  }
  return true;
}
const dansVisage = (q, k = 1) => { const [cx, cy, rx, ry] = C().visage, c = pc(cx, cy); return ((q.x - c.x) / (R(rx) * k)) ** 2 + ((q.y - c.y) / (RH(ry) * k)) ** 2 <= 1; };

/* ====== Ce qui compte (envie) ====== */
function fait(k) { const L = game.look; if (!L.faits.has(k)) { L.faits.add(k); } game.essais = 0; armHelp(); checkEnvie(); }
const assez = v => (v || 0) >= SETTINGS.frottis;
const doigt = (dx, dy) => Math.hypot(dx, dy) / pw(10);   // chemin du doigt en largeurs de 10 % du client

/* ====== Les rayons (onglets à icône) ====== */
const ongletsEl = $('#onglets');
const tabEl = r => $(`.onglet[data-r="${r}"]`, ongletsEl);
// ce que le rayon propose à ce client (selon son genre : jamais de maquillage pour un homme, jamais de rasoir pour une femme) ;
// les rayons visibles : ceux de son genre, « laver » s'il a un souci des dents ou du visage (ONGLETS.si), jamais de rayon vide
const genre = () => C().genre || 'femme';
const parGenre = v => Array.isArray(v) || typeof v !== 'object' ? v : v[genre()] || v.femme;
const outilsDe = r => { const o = ONGLETS[r]; return o.pour && !o.pour.includes(genre()) ? [] : parGenre(o.outils) || []; };
const rayonsVus = () => Object.keys(ONGLETS).filter(r => (!ONGLETS[r].si || ONGLETS[r].si.some(s => game.liste.includes(s))) && outilsDe(r).length);
const proposes = () => rayonsVus().flatMap(outilsDe);
const rayonDe = t => outilsDe(game.tab).includes(t) ? game.tab : rayonsVus().find(k => outilsDe(k).includes(t));
// le rayon du but : celui de l'outil du premier objectif du chaton (attendu), sinon le premier rayon
function rayonDuBut() {
  const v = rayonsVus(); let a = null;
  try { a = attendu(); } catch (e) { /* client pas encore prêt : premier rayon */ }
  return (a && v.find(k => outilsDe(k).includes(a[0]))) || v[0];
}
// les onglets ont changé (un souci retiré) : on les refait, le rayon ouvert reste s'il est encore là (rien ne bascule sous le doigt)
function majRayons() {
  const v = rayonsVus();
  if (v.join() !== $$('.onglet', ongletsEl).map(b => b.dataset.r).join()) rayons(v.includes(game.tab) ? game.tab : rayonDuBut());
}
// une icône peinte (art/rayon-*.webp) ; si elle ne charge pas, l'emoji du rayon : jamais d'onglet vide
function iconeRayon(b, r) {
  const o = ONGLETS[r], img = document.createElement('img'); img.alt = ''; img.draggable = false;
  img.addEventListener('error', () => { b.classList.add('emoji'); b.textContent = parGenre(o.emoji); }, { once: true });
  img.src = `art/${parGenre(o.icone)}.webp`; b.appendChild(img);
}
function rayons(k) {
  ongletsEl.replaceChildren(...rayonsVus().map(r => {
    const b = el('button', 'onglet'); iconeRayon(b, r); b.dataset.r = r; b.type = 'button';
    b.addEventListener('pointerdown', () => tapeOnglet(r)); return b;
  }));
  ouvreRayon(k);
}
function ouvreRayon(k) {
  game.tab = k;
  $$('.onglet', ongletsEl).forEach(b => { b.classList.toggle('on', b.dataset.r === k); });
  buildShelf(outilsDe(k));
}
function tapeOnglet(r) {
  if (!enBeaute()) return;   // tous les rayons, à tout moment (aucun ordre imposé)
  if (r === game.tab) { jig(tabEl(r)); return; }
  sound('pop'); ouvreRayon(r); bump(tabEl(r)); armHelp();
}
// après chaque étagère : la couleur prise par les pinceaux se voit sur leur pointe
function apresEtagere() {
  if (!game.look) return;
  for (const k of ['pinceau', 'gros-pinceau', 'pinceau-teinture']) { const n = toolEl(k); if (n && game.look.couleur[kindOf(k)]) teinte(n, game.look.couleur[kindOf(k)]); }
  const bl = toolEl('blaireau'); if (bl && game.look.savon) teinte(bl, 'mousse');
}
function teinte(n, col) {
  const img = $('img', n), go = () => {
    const o = n.getBoundingClientRect(), r = img.getBoundingClientRect(), f = TIP[kindOf(n.dataset.tool)];
    if (!o.width || !r.width) return;
    const t = $('.teinte', n) || n.appendChild(el('div', 'teinte'));
    Object.assign(t.style, { left: (r.left - o.left + r.width * f[0]) / o.width * 100 + '%', top: (r.top - o.top + r.height * f[1]) / o.height * 100 + '%', background: COULEURS[col] });
  };
  if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
}

/* ====== On joue (dès qu'il est assis) : soins et beauté dans l'ordre qu'on veut ; le rayon ouvert reste ====== */
function beaute() {
  game.phase = 'beaute'; setFace(); sound('youpi');
  if (!tabEl(game.tab)) rayons(rayonsVus()[0]);
  armHelp();
  Scope.run(() => gsap.fromTo($$('.onglet', ongletsEl), { scale: .4 }, { scale: 1, duration: .35, stagger: .06, ease: 'back.out(2.5)' }));
}

/* ====== Coiffure au choix (une tape sur la vignette : peigne et ciseaux tournent autour de la tête, la coiffure change) ====== */
function choisitCoupe(k, n) {
  if (!enBeaute()) return;
  const L = game.look; squish($('img', n));
  if (k === L.coupe) { sound('pop'); bump(clientEl); return; }
  const c = C(), [vx, vy, , vry] = c.visage, tete = pt(vx, vy - vry * 1.2), rr = pw(c.visage[2] * 1.5);
  sound('snip');
  Scope.run(() => {
    const outils = ['ciseaux', 'peigne'].map(t => { const i = el('img', 'spark'); i.src = `art/${t}.webp`; i.style.width = vm(11) + 'px'; fx.appendChild(i); return i; });
    outils.forEach((o, j) => {
      const a0 = j * Math.PI, pts = [0, 1, 2, 3, 4, 5, 6].map(i => { const a = a0 + i * Math.PI / 3; return { x: tete.x + Math.cos(a) * rr, y: tete.y + Math.sin(a) * rr * .8 }; });
      gsap.fromTo(o, { x: pts[0].x, y: pts[0].y, xPercent: -50, yPercent: -50, opacity: 0 },
        { keyframes: pts.slice(1).map(q => ({ x: q.x, y: q.y, duration: .12 })), opacity: 1, ease: 'none', onComplete: () => o.remove() });
    });
    gsap.delayedCall(.35, Scope.bind(() => { sound('snip'); puff(tete, BRUME, 10, -Math.PI / 2, 7); puff(tete, BRUME, 6, Math.PI / 2, 6); }));
    gsap.delayedCall(.55, Scope.bind(() => metCoupe(k)));
  });
}
function metCoupe(k) {
  const L = game.look, id = game.client;
  L.coupe = k;
  if (k === 'base') L.coupeImg.classList.remove('on');
  else { L.coupeImg.src = `art/${id}-coupe-${k}.webp`; L.coupeImg.classList.add('on'); }
  setFace();
  // cheveux emmêlés : la nouvelle coupe les arrange (les nœuds partent avec l'ancienne coiffure)
  if (game.cheveux && !game.cheveux.fini) game.cheveux.noeuds.filter(n => !n.fait).forEach(defait);
  // la teinture et les boucles étaient sur l'ancienne coiffure : parties avec elle ; les accessoires se raccrochent aux nouveaux cheveux
  L.cvTeinture.getContext('2d').clearRect(0, 0, L.cvTeinture.width, L.cvTeinture.height);
  L.boucles.forEach(b => b.node.remove()); L.boucles = [];
  masque(k, () => { L.poses.filter(p => p.acc).forEach(p => raccroche(p)); L.poses.filter(p => p.chapeau).forEach(placeChapeau); });
  gsap.fromTo(clientEl, { scaleY: .96 }, { scaleY: 1, duration: .45, ease: 'elastic.out(1, .4)', transformOrigin: '50% 100%' });
  sparkle(pt(C().visage[0], C().visage[1] - C().visage[3] * 1.4), 10); sound('brille');
  if (k !== 'base') fait('coupe');
  checkEnvie();
}

/* ====== Mouiller (vaporisateur), sécher (sèche-cheveux) ====== */
function majMouille() { const L = game.look; L.fx.style.background = '#2f6fa8'; gsap.to(L.fx, { opacity: .42 * L.mouille, duration: .25 }); }
function seche() {
  const L = game.look; L.seche = true; L.mouille = 0;
  gsap.killTweensOf(L.fx); L.fx.style.background = '#fff8e0';
  gsap.fromTo(L.fx, { opacity: .7 }, { opacity: 0, duration: 1 });
  gsap.fromTo(clientEl, { scaleY: .97, scaleX: 1.02 }, { scaleY: 1, scaleX: 1, duration: .5, ease: 'elastic.out(1, .35)', transformOrigin: '50% 100%' });
  const v = C().visage; sparkle(pt(v[0], v[1] - v[3] * 1.4), 9); sound('brille');
  fait('seche');
}
const surCheveux = (p, k) => game.look.mask && presCheveu(toCv(p), R(k) * aimant());

const BEAUTE = {
  spray: {
    move(n, p) {
      if (!enBeaute() || !surCheveux(p, 8) || !toutes('spray', 350)) return;
      const L = game.look; L.mouille = Math.min(1, L.mouille + .35); L.seche = false;
      sound('pschitt'); puff(p, BRUME, 5, Math.PI * .75); majMouille(); game.essais = 0; armHelp();
    },
    end(n, p) { if (enBeaute() && surCheveux(p, 10) && game.look.mouille < .3) BEAUTE.spray.move(n, p); },
  },
  // peigne : défait les boucles qu'il touche (et coiffe : petit frotti)
  peigne: {
    move(n, p) {
      if (!enBeaute()) return;
      const L = game.look;
      for (const b of L.boucles.slice()) if (near(p, b.x, b.y, 4, aimant())) {   // ≈ la boucle elle-même (14 % de large), pas sa voisine
        L.boucles.splice(L.boucles.indexOf(b), 1); sound('zip');
        gsap.to(b.node, { opacity: 0, duration: .35, onComplete: () => b.node.remove() });
      }
      if (surCheveux(p, 3)) frotti();
    },
    end() {},
  },
};

/* ====== Les gestes des outils de beauté (gestes.js toolDrag) ====== */
const ACT_BEAUTE = {
  /* sèche-cheveux : souffler sur les cheveux mouillés, ils sèchent peu à peu puis gonflent (et brillent) */
  secheur: {
    move(n, p, dx, dy) {
      if (!enBeaute() || !surCheveux(p, 10)) return;
      const L = game.look;
      if (toutes('souffle', 420)) sound('souffle');
      if (toutes('air', 160)) puff(p, BRUME, 2, Math.PI + rand(-.3, .3), 3);
      if (L.mouille > 0) {
        L.mouille = Math.max(0, L.mouille - doigt(dx, dy) / seuil(5));
        gsap.set(L.fx, { opacity: .42 * L.mouille });
        if (!L.mouille) seche();
      }
    },
    end(n, p) { const L = game.look; if (enBeaute() && L.mouille > 0 && L.mouille < .25 && surCheveux(p, 12)) seche(); },
  },
  /* fer à boucler : glisser sur une mèche, elle frise (une boucle de plus à chaque bout de chemin sur les cheveux) */
  fer: {
    move(n, p, dx, dy) {
      if (!enBeaute()) return;
      const L = game.look, q = surCheveux(p, 4); if (!q) return;
      L.ferD += doigt(dx, dy); frotti();
      if (L.ferD < seuil(.6) || L.boucles.length >= 14) return;
      const [x, y] = cvPct(centreMeche(q));
      if (L.boucles.some(b => Math.hypot(b.x - x, (b.y - y) / C().ar) < 11)) return;   // boucles distinctes : le peigne n'en défait qu'une (sur un petit chignon, elles se chevauchaient)
      L.ferD = 0; boucle(x, y);
    },
    end() { game.look.ferD = 0; },
  },
  teinture: {
    move(n, p, dx, dy) {
      if (!enBeaute() || trempeTeinture(n, p)) return;
      const L = game.look, col = L.couleur.teinture;
      if (!col || !teindre(toCv(p), col)) return;
      // Une mèche entière a pris : pas de frottage supplémentaire à réclamer.
      L.teinture[col] = true; frotti(); fait('teinture');
    },
    end(n, p) {
      if (!enBeaute() || trempeTeinture(n, p, true) || !surClient(p)) return;
      if (!game.look.couleur.teinture) refuse(toolEl('bac-teinture'));
      else if (!surCheveux(p, 6)) essai();
    },
  },
  /* pinceau fin : le tremper dans un godet de la palette, puis frotter sur les paupières */
  pinceau: {
    move(n, p, dx, dy) { pinceau(n, p, dx, dy, 'pinceau'); },
    end(n, p) { pinceauFin(n, p, 'pinceau'); },
  },
  /* gros pinceau : le tremper dans la palette, puis frotter sur les joues */
  gros: {
    move(n, p, dx, dy) { pinceau(n, p, dx, dy, 'gros'); },
    end(n, p) { pinceauFin(n, p, 'gros'); },
  },
  /* rouge à lèvres : frotter sur les lèvres (la couleur vient peu à peu) */
  levres: {
    move(n, p, dx, dy) {
      if (!enBeaute() || !inBox(p, C().levres, aimant() * 1.2)) return;
      const L = game.look, col = n.dataset.tool.split('-')[1];
      if (!L.baume) return;
      L.baume.style.color = COULEURS[col];
      L.baume.style.opacity = Math.min(.61, +L.baume.style.opacity + doigt(dx, dy) * 1.8);
      L.rouge[col] = (L.rouge[col] || 0) + doigt(dx, dy) * 1.5; L.rougeDernier = col; frotti();
      if (assez(L.rouge[col])) { if (!L.faits.has('rouge')) sound('bisou'); fait('rouge'); }
    },
    end(n, p) { if (enBeaute() && surClient(p) && !inBox(p, C().levres, aimant() * 1.6)) essai(); },
  },
  /* mascara : passer la brosse sur les cils, ils poussent */
  mascara: {
    move(n, p, dx, dy) {
      if (!enBeaute()) return;
      const L = game.look, c = C();
      c.cils.forEach(([x, y], i) => {
        if (!near(p, x, y, c.oeil * .9, aimant())) return;
        L.cilsP[i] = Math.min(1, L.cilsP[i] + doigt(dx, dy) / seuil(1.2)); frotti();
        gsap.set(L.cils[i], { opacity: .94 * L.cilsP[i] });
      });
      if (L.cilsP.every(v => v >= 1) && !L.faits.has('cils')) { sparkle(pt(...c.lunettes.slice(0, 2)), 8); sound('brille'); fait('cils'); }
    },
    end() {},
  },
  /* coton : frotter efface (maquillage, teinture, tampons, paillettes ; les cils redeviennent courts) */
  coton: {
    move(n, p, dx, dy) {
      if (!enBeaute() || !surClient(p)) return;
      const L = game.look, x = L.cvFard.getContext('2d');
      trait(p, dx, dy, q => {
        teindre(q, null);
        x.save(); x.globalCompositeOperation = 'destination-out'; dab(x, q, R(5.5), '#000000', .55); x.restore();
      });
      if (L.baume && inBox(p, C().levres, 1.25)) L.baume.style.opacity = Math.max(0, +L.baume.style.opacity - doigt(dx, dy) * 1.8);
      L.pommettes.forEach((n, i) => {
        if (near(p, ...C().joues[i], C().joueR * 1.4, 1.2)) n.style.opacity = Math.max(0, +n.style.opacity - doigt(dx, dy));
      });
      C().cils.forEach(([x, y], i) => {
        if (!near(p, x, y, C().oeil, 1.2)) return;
        const d = doigt(dx, dy), ombre = L.ombres[i];
        L.cilsP[i] = Math.max(0, L.cilsP[i] - d);
        L.cils[i].style.opacity = .94 * L.cilsP[i];
        ombre.style.opacity = Math.max(0, +ombre.style.opacity - d);
      });
      frotti();
    },
    end() {},
  },
  /* gel (homme) : frotter sur les cheveux, ils brillent de plus en plus */
  gel: {
    move(n, p, dx, dy) {
      if (!enBeaute() || !surCheveux(p, 5)) return;
      const L = game.look; L.gelP += doigt(dx, dy); frotti();
      gsap.set(L.gel, { opacity: Math.min(1, L.gelP / seuil(1.4)) });
      if (toutes('gel', 300)) sparkle(p, 2);
      if (L.gelP >= seuil(1.4) && !L.faits.has('gel')) { sound('brille'); sparkle(pt(C().visage[0], sommet() + 4), 10); fait('gel'); }
    },
    end(n, p) { if (enBeaute() && surClient(p) && !surCheveux(p, 8) && !game.look.gelP) essai(); },
  },
  /* barbier (homme) : le blaireau trempé dans le bol, frotté sur les joues → mousse à raser ; le rasoir (jouet) l'enlève par bandes ;
     la serviette chaude sur le visage (vapeur, elle essuie la mousse) ; l'après-rasage tapoté sur les joues (elles brillent) ;
     la cire sur la moustache (les pointes frisent) */
  blaireau: {
    move(n, p, dx, dy) {
      if (!enBeaute()) return;
      const L = game.look;
      if (overFixe('bol', p)) { if (!L.savon) { L.savon = true; teinte(n, 'mousse'); sound('blop'); squish($('img', toolEl('bol'))); game.essais = 0; armHelp(); } return; }
      if (!L.savon) return;
      mousses().forEach(b => { if (!b.on && near(p, b.x, b.y, b.r, aimant())) montreMousse(b); });
    },
    end(n, p) {
      const L = game.look; if (!enBeaute() || L.savon || overFixe('bol', p)) return;
      if (surClient(p)) refuse(toolEl('bol'));   // blaireau sec : d'abord le tremper dans le bol
    },
  },
  rasoir: {
    move(n, p, dx, dy) {
      if (!enBeaute()) return;
      const L = game.look;
      L.mousse.forEach(b => { if (b.on && near(p, b.x, b.y, b.r * 1.05, aimant())) rase(b); });
      if (L.mousse.some(b => b.on) && Math.hypot(dx, dy)) frotti();
    },
    end(n, p) {
      const L = game.look; if (!enBeaute() || L.mousse.some(b => b.on) || servi()) return;
      if (C().rasage.some(([x, y, r]) => near(p, x, y, r * 1.3, aimant()))) { sautille('blaireau', n); essai(); }   // d'abord la mousse
    },
  },
  serviette: {
    move() {},
    end(n, p) {
      const c = C(), [vx, vy, vrx, vry] = c.visage;
      if (!enBeaute() || !inEllipse(p, [vx, vy + vry * .3, vrx, vry * 1.2], aimant())) return;
      const L = game.look, e = pt(vx, vy + vry * .2);
      let t = null;
      gsap.timeline({ onComplete: () => { gsap.set(n, { opacity: 1 }); home(n); } })
        .to(n, { ...toward(n, e), duration: .25, ease: 'power2.out' })
        .add(() => {
          if (game.look !== L) return;
          t = souci('serviette-chaude', '<img src="art/serviette.webp" alt="">', vx, vy + vry * .25, vrx * 2.6, vrx * 2.6 * c.ar * RATIO.serviette);
          gsap.fromTo(t, { scaleX: .3, opacity: 0 }, { scaleX: 1, opacity: 1, duration: .25, ease: 'back.out(2)' }); sound('pop');
        })
        .to(n, { opacity: 0, duration: .1 })
        .add(() => { if (game.look !== L) return; sound('souffle'); [0, .4, .8].forEach(d => gsap.delayedCall(d, () => { if (game.look === L) puff(pt(vx, vy - vry), BRUME, 4, -Math.PI / 2, 5); })); }, '+=.1')
        .add(() => {
          if (game.look !== L || !t) return;
          L.mousse.forEach(b => { if (b.on) { b.on = false; gsap.set(b.node, { opacity: 0 }); } });
          verifieRasage();
          gsap.to(t, { scaleX: .3, opacity: 0, duration: .25, onComplete: () => t.remove() });
          sparkle(pt(vx, vy), 8); sound('brille'); bump(clientEl); fait('serviette');
        }, '+=1.1')
        .to(n, { opacity: 1, duration: .1 });
      return 'keep';
    },
  },
  apres: {
    move(n, p) {
      if (!enBeaute()) return;
      const L = game.look;
      C().rasage.forEach(([x, y, r], i) => {
        if (!near(p, x, y, r * 1.1, aimant()) || !toutes('apres' + i, 260)) return;
        L.apres[i]++; sound('toc'); burst(p.x, p.y, () => STAR(pick(['#bff3ff', '#ffffff', '#ffe27a'])), 3, 2.5, .5);
        if (L.apres[i] === 3) brille(i);
      });
    },
    end(n, p) { if (enBeaute() && surClient(p) && !game.look.apres.some(Boolean)) essai(); },
  },
  cire: {
    move(n, p, dx, dy) {
      if (!enBeaute()) return;
      const L = game.look, c = C();
      c.moustache.forEach(([x, y], i) => {
        if (!near(p, x, y, 5, aimant())) return;
        L.cire[i] = Math.min(1, L.cire[i] + doigt(dx, dy) / seuil(.8)); frotti();
        const k = L.pointes[i] || (L.pointes[i] = souci('pointe pointe-' + i, POINTE(c.poilFonce, c.poil), x, y, 9, 9 * c.ar * .75));
        gsap.set(k, { scale: .15 + .85 * L.cire[i], rotation: (i ? 1 : -1) * 20 * (1 - L.cire[i]) });
      });
      if (L.cire.every(v => v >= 1) && !L.faits.has('moustache')) { sound('boing'); sparkle(pt(50, c.moustache[0][1]), 8); fait('moustache'); }
    },
    end(n, p) { if (enBeaute() && surClient(p) && !game.look.cire.some(Boolean)) essai(); },
  },
  /* chapeaux (homme) : posés n'importe où sur le client, ils vont sur le sommet de la tête (un seul à la fois) */
  chapeau: { move() {}, end: (n, p) => poseChapeau(n, p) },
  casquette: { move() {}, end: (n, p) => poseChapeau(n, p) },
  /* accessoires de cheveux : posés n'importe où sur le client, ils s'accrochent au point des cheveux le plus proche */
  barrette: { move() {}, end: (n, p) => poseAcc(n, p) },
  fleur: { move() {}, end: (n, p) => poseAcc(n, p) },
  couronne: { move() {}, end: (n, p) => poseAcc(n, p) },
  noeud: { move() {}, end: (n, p) => poseAcc(n, p) },
  /* bijoux : posés n'importe où sur le client, ils vont à leur place */
  cravate: { move() {}, end: (n, p) => poseBijou(n, p) },
  boucles: { move() {}, end: (n, p) => poseBijou(n, p) },
  collier: { move() {}, end: (n, p) => poseBijou(n, p) },
  /* tampon : posé sur le visage, il imprime sa forme (sur la joue la plus proche s'il tombe à côté) */
  tampon: {
    move() {},
    end(n, p) {
      if (!enBeaute() || !surClient(p)) return;
      const c = C(), k = n.dataset.tool.split('-')[1];
      let q = toCv(p);
      if (!dansVisage(q, 1.15)) {
        const d = j => { const s = pt(j[0], j[1]); return Math.hypot(s.x - p.x, s.y - p.y); };
        const j = d(c.joues[0]) <= d(c.joues[1]) ? c.joues[0] : c.joues[1]; q = pc(j[0], j[1]);
      }
      const e = cvEcran(q);
      gsap.timeline({ onComplete: () => home(n) })
        .to(n, { ...toward(n, e), duration: .25, ease: 'power2.out' })
        .to(n, { scale: .82, duration: .1 })
        .add(() => { tamponne(q, k); sound('toc'); sparkle(e, 5); const L = game.look; L.tampons[k] = (L.tampons[k] || 0) + 1; fait('tampon'); })
        .to(n, { scale: 1, duration: .15 });
      return 'keep';
    },
  },
  /* paillettes : pschitt au-dessus du client, ça brille sur les cheveux et le visage */
  paillettes: {
    move(n, p) {
      if (!enBeaute() || !surClient(p) || !toutes('paillettes', 330)) return;
      const L = game.look, q = toCv(p), x = L.cvFard.getContext('2d'); let k = 0;
      for (let i = 0; i < 40 && k < 18; i++) {
        const a = rand(0, 7), d = Math.sqrt(Math.random()) * R(9), s = { x: q.x + Math.cos(a) * d, y: q.y + Math.sin(a) * d };
        if (!cheveu(s.x, s.y) && !dansVisage(s)) continue;
        k++; x.fillStyle = pick(['#ffffff', '#ffd23f', '#ff8fb1', '#7ed4ff', '#c9a7ff']);
        x.beginPath(); x.arc(s.x, s.y, rand(.8, 2), 0, 7); x.fill();
      }
      sound('pschitt'); burst(p.x, p.y, () => STAR(pick(SPARK_COLORS)), 5, 2.5, .6);
      if (k) { L.paillettes++; if (L.paillettes >= 2) fait('paillettes'); }
    },
    end() {},
  },
};

/* --- barbier --- */
function overFixe(t, p) { const o = toolEl(t); if (!o) return false; const r = $('img', o).getBoundingClientRect(), m = r.width * .15;
  return p.x > r.left - m && p.x < r.right + m && p.y > r.top - m && p.y < r.bottom + m; }
// la mousse à raser : des flocons posés sur les joues (créés une fois, montrés au blaireau, enlevés au rasoir)
function mousses() {
  const L = game.look, c = C();
  if (!L.mousse.length) c.rasage.forEach(([x, y, r]) => [[0, 0], [-.55, -.45], [.55, -.45], [-.6, .35], [.6, .35], [0, .7], [0, -.8]].forEach(([a, b], i) => {
    const bx = x + a * r, by = y + b * r * c.ar;
    const dir = x < 50 ? 1 : -1;
    const px = x + a*r*.89, py = y + (b*.58 - a*dir*.32)*r*c.ar;
    const poils = souci('repousse', REPOUSSE(game.client === 'papi', dir, i), px, py, r*.73);
    const rose = souci('peau-rose', '', px, py, r*1.1);
    rose.style.opacity = '0';
    const node = souci('mousse-raser', MOUSSE_RASER(i), bx, by, r * 1.35);
    gsap.set(node, { opacity: 0 }); L.mousse.push({ x: bx, y: by, r: r * .53, on: false, node, poils, rose, rase: false });
  }));
  return L.mousse;
}
function montreMousse(b) {
  b.on = true; frotti(); if (toutes('mousse', 250)) sound('bulles');
  gsap.fromTo(b.node, { opacity: 0, scale: .3, y: 0 }, { opacity: 1, scale: 1, duration: .3, ease: 'back.out(2)' });
  const L = game.look; if (L.mousse.filter(x => x.on).length >= 6) fait('mousse');
}
function rase(b) {
  const L = game.look; b.on = false; b.rase = true;
  gsap.to(b.poils, { opacity: 0, duration: .12 });
  gsap.to(b.rose, { opacity: 1, duration: .2 }); if (toutes('rase', 150)) sound('zip');
  gsap.to(b.node, { opacity: 0, scale: .6, y: '+=' + vm(1.5), duration: .3 });
  verifieRasage();
}
function verifieRasage() {
  const L = game.look;
  if (!L.faits.has('rase') && L.mousse.length && L.mousse.every(x => x.rase && !x.on)) {
    sound('brille'); C().rasage.forEach(([x, y]) => sparkle(pt(x, y), 6)); reussi(); fait('rase');
  }
}
// l'après-rasage : la joue brille (deux petites étoiles qui scintillent, animation du navigateur)
function brille(i) {
  const L = game.look, c = C(), [x, y, r] = c.rasage[i];
  if (!L.glints[i]) L.glints[i] = souci('glint', STAR('#ffffff') + STAR('#fff3a8'), x + (i ? 1 : -1) * r * .2, y - r * .4, r * .9);
  gsap.fromTo(L.glints[i], { scale: 0 }, { scale: 1, duration: .4, ease: 'back.out(3)' }); sound('brille');
  Scope.run(() => gsap.to(clientEl, { keyframes: { rotation: [0, i ? 2 : -2, 0] }, duration: .35, transformOrigin: '50% 100%' }));
  if (L.apres.every(v => v >= 3)) fait('frais');
}
// le sommet de la tête (le premier cheveu sur la ligne du milieu du visage), en % de la hauteur du client
function sommet() {
  const L = game.look, v = C().visage, x = Math.round(pc(v[0], 0).x);
  if (L.mask) for (let y = 0; y < L.mask.height; y += 2) if (cheveu(x, y)) return cvPct({ x, y })[1];
  return v[1] - v[3] * 2.6;
}
// le bord du chapeau descend un peu sous le sommet des cheveux (ENFONCE, en % de la hauteur) ; h : sa hauteur en % de la hauteur du client
function chapeauPt(k) { const c = C(), h = CHAPEAUX[k] * c.ar * (RATIO[k] || .6); return [c.visage[0] + .5, sommet() + ENFONCE[k] - h / 2]; }
function placeChapeau(o) { const [x, y] = chapeauPt(o.k); o.x = x; o.y = y; Object.assign(o.node.style, { left: x + '%', top: y + '%' }); gsap.set(o.node, { x: 0, y: 0 }); }
function poseChapeau(n, p) {
  if (!enBeaute() || !surClient(p)) return;
  const L = game.look, k = n.dataset.tool, [x, y] = chapeauPt(k);
  L.poses.filter(o => o.chapeau).forEach(o => o.node.remove()); L.poses = L.poses.filter(o => !o.chapeau);
  gsap.timeline({ onComplete: () => home(n) })
    .to(n, { ...toward(n, pt(x, y)), duration: .25, ease: 'power2.out' })
    .add(() => poseNode({ chapeau: true, k, src: k, x, y }));
  return 'keep';
}

// En bord de tresse ou de frange, décaler le cœur vers la matière sans sortir de la zone du geste.
function centreMeche(q) {
  let best = q, score = -Infinity;
  for (let dy = -4; dy <= 4; dy += 2) for (let dx = -4; dx <= 4; dx += 2) {
    const x = q.x + R(dx), y = q.y + R(dy), dist = Math.hypot(dx, dy);
    if (dist > 4 || !cheveu(x, y)) continue;
    let n = 0;
    for (let j = -5; j <= 5; j += 2) for (let i = -5; i <= 5; i += 2) {
      if (i*i + j*j <= 30 && cheveu(x + R(i), y + R(j))) n++;
    }
    if (n - dist > score) { score = n - dist; best = { x, y }; }
  }
  return best;
}
function boucle(x, y) {
  // Enrouler la texture réelle, sans emprunter de pixels au visage ou au décor.
  const L = game.look, base = L.coupe === 'base', img = base ? $('.expr.on', clientEl) : L.coupeImg;
  if (!img?.naturalWidth || !L.mask) return;
  const w = 14, h = w * C().ar, size = 96, node = el('canvas', 'souci boucle');
  node.width = node.height = size;
  Object.assign(node.style, { left: x + '%', top: (y + HAUT) * 100 / (100 + HAUT) + '%',
    width: w + '%', height: h * 100 / (100 + HAUT) + '%' });
  const ctx = node.getContext('2d'), scale = size / w;
  ctx.drawImage(img, (w / 2 - x - (base ? 0 : 10)) * scale, (h / 2 - y - (base ? 0 : HAUT)) * size / h,
    (base ? 100 : 120) * scale, (base ? 100 : 100 + HAUT) * size / h);
  const src = ctx.getImageData(0, 0, size, size).data, out = ctx.createImageData(size, size);
  const centre = pc(x, y), rayon = R(w / 2), sens = x < 50 ? 1 : -1;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = (i + .5) * 2 / size - 1, v = (j + .5) * 2 / size - 1, d = Math.sqrt(u*u + v*v);
    if (d >= 1) continue;
    const angle = Math.atan2(v, u) + sens * 4.7 * (1 - d) ** 2;
    const a = d * Math.cos(angle), b = d * Math.sin(angle);
    const sx = centre.x + a * rayon, sy = centre.y + b * rayon;
    if (!cheveu(sx, sy) || !cheveu(sx - 2, sy) || !cheveu(sx + 2, sy) || !cheveu(sx, sy - 2) || !cheveu(sx, sy + 2)) continue;
    const from = (Math.floor((b + 1) * size / 2) * size + Math.floor((a + 1) * size / 2)) * 4;
    const to = (j * size + i) * 4;
    // Deux bandes de lumière suivent l'enroulement, sans changer la teinte.
    const phase = Math.atan2(v, u) * sens - d * 12;
    const reflet = (.15 * Math.sin(phase) + .045 * Math.sin(phase * 2)) * Math.min(1, d * 5);
    for (let k = 0; k < 3; k++) out.data[to + k] = src[from + k] * (1 + reflet);
    out.data[to + 3] = src[from + 3] * Math.min(1, (1 - d) * 2.5);
  }
  ctx.putImageData(out, 0, 0);
  L.frisures.append(node);
  gsap.fromTo(node, { opacity: 0 }, { opacity: 1, duration: .35 });
  L.boucles.push({ x, y, node }); sound('boing');
  if (L.boucles.length >= 2) fait('boucles');
}
// pinceaux : la palette (godet le plus proche) donne la couleur ; puis paupières (fin) ou joues (gros)
function godet(p, outil = 'palette', godets = GODETS) {
  const pal = toolEl(outil); if (!pal) return null;
  const r = $('img', pal).getBoundingClientRect(), m = r.width * .12;
  if (p.x < r.left - m || p.x > r.right + m || p.y < r.top - m || p.y > r.bottom + m) return null;
  const fx = (p.x - r.left) / r.width, fy = (p.y - r.top) / r.height;
  return godets.slice().sort((a, b) => Math.hypot(a[1] - fx, a[2] - fy) - Math.hypot(b[1] - fx, b[2] - fy))[0][0];
}
function pinceau(n, p, dx, dy, k) {
  if (!enBeaute()) return;
  const L = game.look, c = C(), g = godet(p);
  if (g) {
    if (L.couleur[k] !== g) { L.couleur[k] = g; teinte(n, g); sound('blop'); squish($('img', toolEl('palette'))); game.essais = 0; armHelp(); }
    return;
  }
  const col = L.couleur[k]; if (!col) return;
  if (k === 'pinceau') {
    c.paupieres.forEach((z, i) => {
      if (!inEllipse(p, z, aimant() * 1.8)) return;
      const ombre = L.ombres[i];
      ombre.style.color = COULEURS[col];
      ombre.style.opacity = Math.min(.88, +ombre.style.opacity + 2.4 * doigt(dx, dy));
      L.fard[col] = (L.fard[col] || 0) + doigt(dx, dy) * 1.5; L.fardDernier = col; frotti();
    });
    if (assez(L.fard[col])) fait('fard');
  } else {
    L.pommettes.forEach((n, i) => {
      if (!near(p, ...c.joues[i], c.joueR * 1.4, aimant())) return;
      n.style.color = COULEURS[col];
      n.style.opacity = Math.min(.48, +n.style.opacity + doigt(dx, dy));
      L.blush[col] = (L.blush[col] || 0) + doigt(dx, dy); frotti();
    });
    if (assez(L.blush[col])) fait('blush');
  }
}
function pinceauFin(n, p, k) {
  if (!enBeaute() || game.look.couleur[k] || godet(p)) return;
  if (surClient(p)) refuse(toolEl('palette'));   // pinceau sec : d'abord le tremper
}
function tamponne(q, k) {
  const x = game.look.cvFard.getContext('2d'), s = R(9) / 20, P = new Path2D(FORMES[k]);
  x.save(); x.translate(q.x, q.y); x.rotate(rand(-.35, .35)); x.scale(s, s);
  x.fillStyle = hexA(TAMPONS[k], .9); x.fill(P);
  x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,.75)'; x.stroke(P);
  x.fillStyle = 'rgba(255,255,255,.8)'; [[-2, -3], [3, 1], [-1, 3]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, .7, 0, 7); x.fill(); });
  x.restore();
}

/* --- poser : accessoires (sur les cheveux) et bijoux (à leur place) ; une fois posés on peut les déplacer, ou les enlever en les sortant du client --- */
const RATIO = { barrette: .99, fleur: 1.01, couronne: .58, noeud: .79, boucle: 3.03, collier: 1.01,
  cravate: 2.4, chapeau: .64, casquette: .86, serviette: .94 };
const ENFONCE = { chapeau: 11, casquette: 12 };
const PLACE = { cravate: 'cou' };
// où tient un accessoire lâché près de q (toile) : pris dans la chevelure, pas posé sur son bord (sinon il déborde sur le front,
// la joue ou le décor), la couronne au sommet de la tête ; incliné selon l'endroit de la tête (à plat en haut, penché sur les côtés).
// null s'il n'y a pas de cheveux près de là.
// moi : l'accessoire déplacé. Lâché sur un autre, il le remplace (liberePlace) ; lâché ailleurs, il se range à côté sans l'effacer.
function accroche(q, k, moi) {
  const v = C().visage, L = game.look;
  if (!presCheveu(q, R(30))) return null;   // lâché loin des cheveux (le ventre) : l'outil rentre dans sa case
  const ecart = (a, x) => { const b = pc(x.x, x.y); return Math.hypot(a.x - b.x, a.y - b.y); };
  const voisins = L.poses.filter(x => x !== moi && x.acc && ecart(q, x) > R(10));
  let h;
  if (k === 'couronne') {   // au sommet : premier cheveu de la colonne, près du milieu de la tête, la couronne un peu enfoncée
    const x = Math.max(pc(v[0] - v[2] * .55, 0).x, Math.min(pc(v[0] + v[2] * .55, 0).x, q.x)) | 0;
    if (L.mask) for (let y = 0; y < L.mask.height; y += 2) if (cheveu(x, y)) { h = { x, y: y + R(ACCS.couronne * .12) }; break; }
    h = h || presCheveu(q, R(30));
  } else {
    // sur la tête : pas plus bas que les oreilles (jamais sur la joue, l'épaule ni la fourrure des joues de l'ours)
    const bas = pc(0, C().oreilles[0][1]).y, h0 = presCheveu({ x: q.x, y: Math.min(q.y, bas) }, R(30));
    // tout près de là, l'endroit où l'accessoire est le mieux pris dans les cheveux : part de cheveux sous lui, moins ce qui mord sur le visage
    const r = R(ACCS[k] * .5), st = Math.max(1, r / 5), cover = c => {
      let n = 0, m = 0;
      for (let dy = -r; dy <= r; dy += st) for (let dx = -r; dx <= r; dx += st) if (dx * dx + dy * dy <= r * r) {
        m++; const z = { x: c.x + dx, y: c.y + dy }; if (cheveu(z.x, z.y)) n++; else if (dansVisage(z, 1.1)) n -= 2;
      }
      return n / m;
    };
    let best = -9;
    if (h0) for (let dy = -R(14); dy <= R(14); dy += R(2)) for (let dx = -R(14); dx <= R(14); dx += R(2)) {
      const c = { x: h0.x + dx, y: h0.y + dy };
      if (c.y > bas || !cheveu(c.x, c.y) || dansVisage(c, 1.3) || voisins.some(x => ecart(c, x) < R(6))) continue;
      const sc = cover(c) - Math.hypot(dx, dy) / R(12) * .3;
      if (sc > best) { best = sc; h = c; }
    }
    h = h || h0;
  }
  if (!h) return null;
  const o = pc(v[0], v[1] - v[3] * .4), a = Math.atan2(h.x - o.x, -(h.y - o.y)) * 180 / Math.PI;
  return { h, rot: Math.max(-60, Math.min(60, a * (k === 'couronne' ? .8 : .65))) };
}
function poseAcc(n, p) {
  if (!enBeaute() || !surClient(p)) return;
  const t = n.dataset.tool, k = kindOf(t), a = accroche(toCv(p), k); if (!a) { essai(); return; }
  const e = cvEcran(a.h);
  gsap.timeline({ onComplete: () => home(n) })
    .to(n, { ...toward(n, e), duration: .25, ease: 'power2.out' })
    .add(() => { const [x, y] = cvPct(a.h); poseNode({ acc: true, k, src: t, x, y, rot: a.rot }); });
  return 'keep';
}
function poseBijou(n, p) {
  if (!enBeaute() || !surClient(p)) return;
  const L = game.look, k = n.dataset.tool, c = C(), s = PLACE[k] || k;
  const spots = k === 'boucles' ? c.oreilles : k === 'collier' ? [[c.cou[0], c.cou[1] - 2.5]] : k === 'cravate' ? [[c.cou[0], c.cou[1] - 3]] : [[c.cou[0], c.cou[1] - 1]];
  // une seule chose par place
  const ici = o => !o.acc && !o.chapeau && (PLACE[o.k] || o.k) === s;
  L.poses.filter(ici).forEach(o => o.node.remove()); L.poses = L.poses.filter(o => !ici(o));
  gsap.timeline({ onComplete: () => home(n) })
    .to(n, { ...toward(n, pt(spots[0][0], spots[0][1])), duration: .25, ease: 'power2.out' })
    .add(() => spots.forEach(([x, y]) => poseNode({ k, src: k === 'boucles' ? 'boucle' : k, x, y })));
  return 'keep';
}
// Même règle à la pose et au déplacement : le dernier accessoire gagne.
function liberePlace(o) {
  const poses = game.look.poses;
  for (let i = poses.length - 1; i >= 0; i--) {
    const x = poses[i];
    if (x !== o && x.acc && Math.hypot(x.x - o.x, (x.y - o.y) / C().ar) < 5) {
      poses.splice(i, 1);
      x.node.remove();
    }
  }
}
function poseNode(o) {
  const c = C(), L = game.look;
  const w = o.acc ? ACCS[o.k] * c.visage[2] / 16.5 : o.chapeau ? CHAPEAUX[o.k] : o.k === 'boucles' ? 4 : o.k === 'collier' ? c.cou[2] : o.k === 'cravate' ? 10 : 13;
  const ratio = RATIO[o.src === 'noeud-rose' ? 'noeud' : o.src] || 1;
  // un accessoire posé presque au même endroit qu'un autre le remplace (pas de pile)
  if (o.acc) liberePlace(o);
  o.node = souci('pose ' + (o.acc ? 'acc acc-' + o.k : o.chapeau ? 'chapeau' : 'bijou bijou-' + o.k), `<img src="art/${o.src}.webp" alt="">`, o.x, o.y, w, w * c.ar * ratio);
  if (o.acc) $('img', o.node).style.rotate = (o.rot || 0).toFixed(1) + 'deg';   // l'image penche, l'ombre (sur le nœud) reste en bas
  L.poses.push(o); sound('pop');
  gsap.fromTo(o.node, { scale: .3 }, { scale: 1, duration: .4, ease: 'back.out(3)' });
  sparkle(pt(o.x, o.y), 5);
  o.node.addEventListener('pointerdown', e => e.stopPropagation());
  Scope.run(() => Draggable.create(o.node, { type: 'x,y', minimumMovement: 3,
    onPress() { gsap.to(o.node, { scale: 1.12, duration: .12 }); },
    onRelease(e) {
      if (!game.look || !game.look.poses.includes(o)) return;
      if (gesteAnnule(e)) gsap.to(o.node, { x: 0, y: 0, scale: 1, duration: .25 });
      else repose(o, this);
    } }));
  fait(o.acc ? 'acc' : o.chapeau ? 'chapeau' : 'bijou');
  if (L.poses.length > 10) { const x = L.poses.find(z => z.acc); if (x) { x.node.remove(); L.poses.splice(L.poses.indexOf(x), 1); } }
}
function repose(o, d) {
  const L = game.look, r = o.node.getBoundingClientRect(), p = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  if (enBeaute() && !surClient(p)) {   // sorti du client : il tombe, c'est enlevé
    sound('tombe'); L.poses.splice(L.poses.indexOf(o), 1); d.disable();
    gsap.to(o.node, { y: '+=' + vm(25), rotation: rand(-60, 60), opacity: 0, duration: .5, ease: 'power1.in', onComplete: () => o.node.remove() });
    return;
  }
  if (enBeaute() && o.acc) {
    const a = accroche(toCv(p), o.k, o);
    if (a) { placeAcc(o, a); liberePlace(o); gsap.to(o.node, { scale: 1, duration: .25 }); sound('pop'); checkEnvie(); return; }
  }
  gsap.to(o.node, { x: 0, y: 0, scale: 1, duration: .3, ease: 'back.out(1.6)' });
}
function placeAcc(o, a) {
  const [x, y] = cvPct(a.h); o.x = x; o.y = y; o.rot = a.rot;
  Object.assign(o.node.style, { left: x + '%', top: y + '%' }); $('img', o.node).style.rotate = a.rot.toFixed(1) + 'deg'; gsap.set(o.node, { x: 0, y: 0 });
}
function raccroche(o) { const a = accroche(pc(o.x, o.y), o.k, o); if (a) placeAcc(o, a); }

/* ====== L'envie du client : des objectifs que montre le guide (guide.js), après les soucis ====== */
// ce que ce client peut vouloir : seulement des choses qu'il voit dans ses rayons (son genre) ;
// sans le masque de ses cheveux (image indisponible), rien de ce qui s'y accroche
function choixEnvie() {
  const c = C(), vus = proposes(), a = (g, ks, outil) => ks.filter(v => vus.includes(outil(v)));
  const ch = {
    coupe: c.coupes.slice(1),
    acc: a('acc', Object.keys(ACCS), v => v === 'noeud' ? 'noeud-rose' : v),
    rouge: a('rouge', ['rose', 'rouge', 'violet'], v => 'levres-' + v),
    fard: vus.includes('pinceau') ? ['rose', 'bleu', 'violet', 'or'] : [],
    tampon: a('tampon', Object.keys(TAMPONS), v => 'tampon-' + v),
    bijou: BIJOUX.filter(v => vus.includes(v)),
    teinture: ['bac-teinture', 'pinceau-teinture'].every(t => vus.includes(t) && !imgKo(`art/${t}.webp`)) ? BAC.map(g => g[0]) : [],
    chapeau: Object.keys(CHAPEAUX).filter(v => vus.includes(v)),
    rase: vus.includes('rasoir') ? [1] : [], moustache: vus.includes('cire') ? [1] : [], gel: vus.includes('gel') ? [1] : [],
  };
  if (imgKo(`art/${game.client}-cheveux-base.webp`)) SUR_MASQUE.forEach(g => { ch[g] = []; });
  if (imgKo(`art/${game.client}-teinture-${game.look?.coupe || 'base'}.webp`)) ch.teinture = [];
  return ch;
}
const ENVIE_AVANT = {};   // la dernière envie de chaque client : jamais deux fois la même de suite
// n choses tirées parmi ce qui lui va (chacune d'un genre différent)
function choses(n) {
  const ch = choixEnvie(), genres = (ENVIES[genre()] || []).filter(g => (ch[g] || []).length);
  let e, cle, k = 0;
  do { e = shuffle(genres).slice(0, n).map(g => [g, String(pick(ch[g]))]); cle = e.map(String).sort().join('|'); }
  while (cle === ENVIE_AVANT[game.client] && k++ < 6);
  ENVIE_AVANT[game.client] = cle;
  return e;
}
// toujours une envie : 2 à 4 objectifs en tout avec les soucis (le premier client : 1 souci + 2 envies).
// #e=… (tests) : son envie, sans ce qui n'est pas dans ses rayons ; e=aucune : pas d'envie (avec s=aucun : aucun objectif, on joue librement)
function tireEnvie(f) {
  game.envieFaite = false; game.envie = null; game.sansObjectif = false;
  const ch = choixEnvie(), possible = ([g, v]) => (ch[g] || []).map(String).includes(String(v));
  if (f && f.e) {
    const e = f.e.map(([g, v]) => [g, v || '1']).filter(possible); game.envie = e.length ? e : null;
    if (!game.envie && !game.liste.length) { if (f.e.length || !(f.s && f.s[0] === 'aucun')) game.envie = choses(1); else game.sansObjectif = true; }
    return;
  }
  const s = game.liste.length, a = Math.max(1, 2 - s), b = Math.min(3, 4 - s);
  const e = choses(game.visite === 1 ? 2 : a + Math.floor(Math.random() * (b - a + 1)));
  game.envie = e.length ? e : null;
}
// l'outil d'une chose de l'envie (aide, tests)
const outilEnvie = ([g, v]) => g === 'rouge' ? 'levres-' + v : g === 'fard' ? 'pinceau' : g === 'tampon' ? 'tampon-' + v
  : g === 'acc' ? (v === 'noeud' ? 'noeud-rose' : v) : g === 'teinture' ? 'pinceau-teinture' : g === 'bijou' || g === 'chapeau' ? v
  : g === 'rase' ? 'rasoir' : g === 'moustache' ? 'cire' : g === 'gel' ? 'gel' : 'coupe';
function iconeEnvie([g, v]) {
  if (g === 'teinture') return MECHE_ICONE(COULEURS[v]);
  if (g === 'fard') return FARD_ICONE(COULEURS[v]);
  if (g === 'moustache') return MOUSTACHE_ICONE(C().poilFonce, C().poil);
  const src = g === 'coupe' ? `${game.client}-v-${v}` : g === 'acc' ? (v === 'noeud' ? 'noeud-rose' : v) : g === 'rouge' ? 'levres-' + v
    : g === 'tampon' ? 'tampon-' + v : g === 'rase' ? 'rasoir' : g === 'gel' ? 'gel' : v;
  return `<img src="art/${src}.webp" alt="">`;
}
function envieOk([g, v]) {
  const L = game.look; if (!L) return false;
  if (g === 'coupe') return L.coupe === v;
  if (g === 'acc') return L.poses.some(o => o.acc && o.k === v);
  if (g === 'rouge') return L.rougeDernier === v && assez(L.rouge[v]);
  if (g === 'fard') return L.fardDernier === v && assez(L.fard[v]);
  if (g === 'tampon') return !!L.tampons[v];
  if (g === 'bijou') return L.poses.some(o => !o.acc && o.k === v);
  if (g === 'teinture') return !!L.teinture[v];
  if (g === 'chapeau') return L.poses.some(o => o.chapeau && o.k === v);
  if (g === 'rase' || g === 'moustache' || g === 'gel') return L.faits.has(g);
  return false;
}
// une chose de l'envie faite (même en avance) : comptée pour de bon ; le guide passe à la suite (guide.js guideMaj)
function checkEnvie() {
  if (!game.envie || !enBeaute()) return;
  let neuf = false;
  game.envie.forEach(it => { if (!it.ok && envieOk(it)) { it.ok = true; neuf = true; } });
  if (!game.envieFaite && game.envie.every(it => it.ok)) { game.envieFaite = true; game.look.faits.add('envie'); }
  if (neuf) guideMaj();
}

/* ====== Aide pendant la beauté : la chose de l'envie que montre le guide (it), sinon une idée ====== */
function spotCheveux() {
  const v = C().visage, h = game.look.mask && presCheveu(pc(v[0], v[1] - v[3] * 1.7), R(25));
  const [x, y] = h ? cvPct(h) : [v[0], v[1] - v[3] * 1.5];
  return [x, y, 12, 12 * C().ar];
}
function attenduBeaute(it) {
  const c = C(), L = game.look, ar = c.ar;
  const boite = (x, y, w = 12) => [x, y, w, w * ar];
  const geste = ([g, v]) => {
    if (g === 'coupe') return ['coupe-' + c.coupes.indexOf(v || c.coupes[1]), 'tape'];
    if (g === 'acc') return [v === 'noeud' ? 'noeud-rose' : v, spotCheveux()];
    if (g === 'rouge') return ['levres-' + v, boite(c.levres[0], c.levres[1], c.levres[2] * 1.2)];
    if (g === 'fard') return L.couleur.pinceau !== v ? ['pinceau', 'palette'] : ['pinceau', boite(c.paupieres[0][0], c.paupieres[0][1], 10)];
    if (g === 'tampon') return ['tampon-' + v, boite(c.joues[0][0], c.joues[0][1])];
    if (g === 'bijou') { const s = v === 'boucles' ? c.oreilles[0] : c.cou; return [v, boite(s[0], s[1])]; }
    if (g === 'teinture') return L.couleur.teinture === v ? ['pinceau-teinture', spotCheveux()] : ['pinceau-teinture', 'bac-teinture', v];
    if (g === 'chapeau') return [v, boite(c.visage[0], sommet() + 4, 20)];
    if (g === 'gel') return ['gel', spotCheveux()];
    if (g === 'moustache') { const m = c.moustache[L.cire[0] >= 1 ? 1 : 0]; return ['cire', boite(m[0], m[1], 10)]; }
    if (g === 'rase') {
      const b = L.mousse.find(b => b.on), restePoils = L.mousse.find(b => !b.rase);
      const z = c.rasage[restePoils && restePoils.x > 50 ? 1 : 0];
      return b ? ['rasoir', boite(b.x, b.y, 10)] : L.savon ? ['blaireau', boite(z[0], z[1], z[2] * 2)] : ['blaireau', 'bol'];
    }
  };
  const reste = it || (game.envie || []).find(it => !envieOk(it));
  if (reste) return geste(reste);
  // pas d'envie (ou faite) : une idée qu'on n'a pas encore essayée (selon son genre, IDEES)
  const faite = ([g]) => g === 'coupe' ? L.coupe !== 'base' : g === 'acc' ? L.poses.some(o => o.acc) : g === 'bijou' ? L.poses.some(o => !o.acc && !o.chapeau)
    : g === 'chapeau' ? L.poses.some(o => o.chapeau) : g === 'tampon' ? Object.keys(L.tampons).length > 0 : L.faits.has(g);
  const i = (IDEES[genre()] || []).find(x => !faite(x));
  return i ? geste(i) : null;
}
