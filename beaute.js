/* ====== Le salon : la beauté (après les soins) — coiffer, maquiller, bijoux ======
   Tout est libre et réversible, jamais de « faux » : coiffure au choix (vignettes), vaporisateur puis sèche-cheveux, fer à boucler
   (mèche par mèche), craies de couleur (frotter : la mèche se colore), accessoires posés sur les cheveux (au point le plus proche,
   on peut les déplacer ou les enlever), fard (pinceau trempé dans la palette, sur les paupières), blush (gros pinceau, sur les joues),
   rouge à lèvres (frotter), mascara (les cils poussent), coton (efface), tampons, paillettes, bijoux.
   Peinture (craie, maquillage) : deux canvas locaux au client (.haut), jamais de repeint plein écran.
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
  return { coupe: 'base', mouille: 0, seche: false, boucles: [], ferD: 0, craie: {}, fard: {}, blush: {}, rouge: {}, rougeDernier: null, fardDernier: null,
    cilsP: [0, 0], tampons: {}, paillettes: 0, poses: [], bijoux: {}, couleur: {}, faits: new Set(), mask: null, maskCv: null };
}
function calques() {
  const c = C(), id = game.client, L = game.look = nouveauLook();
  const W = TOILE, Hh = Math.round(W / c.ar * (1 + HAUT / 100));
  const coupe = el('img', 'haut coupe'); coupe.alt = ''; L.coupeImg = coupe;
  const [vx, vy, vrx, vry] = c.visage;
  const vis = EXPR.map(e => { const i = el('img', 'visage'); i.src = `art/${id}-${e}-v.webp`; i.alt = ''; i.dataset.e = e;
    Object.assign(i.style, { left: vx - vrx + '%', top: vy - vry + '%', width: 2 * vrx + '%', height: 2 * vry + '%' }); return i; });
  const cv = cls => { const n = el('canvas', 'haut ' + cls); n.width = W; n.height = Hh; return n; };
  L.cvCraie = cv('craie'); L.cvFard = cv('fard'); L.fx = el('div', 'haut cheveux-fx');
  clientEl.append(coupe, ...vis, L.cvCraie, L.fx, L.cvFard);
  L.cils = c.cils.map(([x, y]) => { const n = souci('cils', CILS(), x, y, c.oeil, c.oeil * c.ar * .45); gsap.set(n, { scaleY: .01, opacity: 0 }); return n; });
  c.coupes.forEach(k => { if (k !== 'base') { const i = new Image(); i.src = `art/${id}-coupe-${k}.webp`; } });
  masque('base');
}
// le masque des cheveux de la coiffure (art/<client>-cheveux-<coupe>.webp) : où la craie prend, où s'accrochent les accessoires
const MASQUES = {};
function masque(k, puis) {
  const L = game.look, src = `art/${game.client}-cheveux-${k}.webp`, W = L.cvFard.width, H = L.cvFard.height;
  const fini = img => {
    if (game.look !== L || L.coupe !== k) return;
    const m = document.createElement('canvas'); m.width = W; m.height = H;
    const x = m.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H);
    L.maskCv = m; L.mask = x.getImageData(0, 0, W, H);
    L.fx.style.webkitMaskImage = L.fx.style.maskImage = `url(${src})`;
    if (puis) puis();
  };
  L.mask = null;
  const img = MASQUES[src] || (MASQUES[src] = Object.assign(new Image(), { src }));
  if (img.complete && img.naturalWidth) fini(img); else img.addEventListener('load', () => fini(img), { once: true });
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
// craie : la touche est découpée par le masque des cheveux (petit canvas de passage), puis posée sur la toile .craie
const scr = document.createElement('canvas'); scr.width = scr.height = 64;
function dabCheveux(q, r, col, a) {
  const L = game.look; if (!L.maskCv) return;
  const x = scr.getContext('2d');
  x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, 64, 64); dab(x, { x: 32, y: 32 }, Math.min(r, 30), col, a);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(L.maskCv, q.x - 32, q.y - 32, 64, 64, 0, 0, 64, 64);
  L.cvCraie.getContext('2d').drawImage(scr, q.x - 32, q.y - 32);
}
// maquillage : la touche ne sort pas de sa zone (paupière, joue, lèvres)
function dabDans(forme, q, r, col, a) {
  const x = game.look.cvFard.getContext('2d');
  x.save(); x.clip(forme); dab(x, q, r, col, a); x.restore();
}
function ellipseCv([cx, cy, rx, ry]) { const q = pc(cx, cy), P = new Path2D(); P.ellipse(q.x, q.y, R(rx), RH(ry), 0, 0, 7); return P; }
function levresCv() {
  const [cx, cy, w, h] = C().levres, q = pc(cx - w / 2, cy - h / 2), P = new Path2D();
  P.addPath(new Path2D(LEVRES_D), new DOMMatrix([R(w) / 100, 0, 0, RH(h) / 100, q.x, q.y])); return P;
}
const dansVisage = (q, k = 1) => { const [cx, cy, rx, ry] = C().visage, c = pc(cx, cy); return ((q.x - c.x) / (R(rx) * k)) ** 2 + ((q.y - c.y) / (RH(ry) * k)) ** 2 <= 1; };

/* ====== Ce qui compte (envie, réaction au miroir) ====== */
function fait(k) { const L = game.look; if (!L.faits.has(k)) { L.faits.add(k); } game.essais = 0; armHelp(); checkEnvie(); }
const score = () => game.look ? game.look.faits.size : 0;
const assez = v => (v || 0) >= SETTINGS.frottis;
const doigt = (dx, dy) => Math.hypot(dx, dy) / pw(10);   // chemin du doigt en largeurs de 10 % du client

/* ====== Les rayons (onglets à icône) ====== */
const ongletsEl = $('#onglets');
const tabEl = r => $(`.onglet[data-r="${r}"]`, ongletsEl);
// les outils d'un rayon pour ce client (pas de maquillage pour un homme) ; les rayons visibles : 🧼 s'il a des soucis, pas de rayon vide
const outilsDe = r => ONGLETS[r].outils.filter(t => !(C().homme && PAS_HOMME.includes(t)));
const rayonsVus = () => Object.keys(ONGLETS).filter(r => (r !== 'proprete' || game.liste.length) && outilsDe(r).length);
const rayonDe = t => t === 'miroir' ? null : outilsDe(game.tab).includes(t) ? game.tab : rayonsVus().find(k => outilsDe(k).includes(t));
function rayons(k) {
  ongletsEl.replaceChildren(...rayonsVus().map(r => {
    const b = el('button', 'onglet', ONGLETS[r].icone); b.dataset.r = r; b.type = 'button';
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
  for (const k of ['pinceau', 'gros-pinceau']) { const n = toolEl(k); if (n && game.look.couleur[kindOf(k)]) teinte(n, game.look.couleur[kindOf(k)]); }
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
  miroirBtn(true); armHelp();
  Scope.run(() => gsap.fromTo($$('.onglet', ongletsEl), { scale: .4 }, { scale: 1, duration: .35, stagger: .06, ease: 'back.out(2.5)' }));
}
const miroirEl = $('#miroir-btn');
function miroirBtn(on) { miroirEl.classList.toggle('on', on); }
miroirEl.addEventListener('pointerdown', () => { if (!enBeaute()) return; sound('pop'); bump(miroirEl); fin(); });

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
  // la craie et les boucles étaient sur l'ancienne coiffure : parties avec elle ; les accessoires se raccrochent aux nouveaux cheveux
  L.cvCraie.getContext('2d').clearRect(0, 0, L.cvCraie.width, L.cvCraie.height);
  L.boucles.forEach(b => b.node.remove()); L.boucles = [];
  masque(k, () => L.poses.filter(p => p.acc).forEach(p => raccroche(p)));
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
      for (const b of L.boucles.slice()) if (near(p, b.x, b.y, 5, aimant())) {
        L.boucles.splice(L.boucles.indexOf(b), 1); sound('zip');
        gsap.to(b.node, { scaleY: 2.2, scaleX: .2, opacity: 0, duration: .35, onComplete: () => b.node.remove() });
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
      const [x, y] = cvPct(q);
      if (L.boucles.some(b => Math.hypot(b.x - x, (b.y - y) * C().ar) < 6)) return;
      L.ferD = 0; boucle(x, y);
    },
    end() { game.look.ferD = 0; },
  },
  /* craie de couleur : frotter sur les cheveux, ils prennent la couleur (seulement les cheveux : masque) */
  craie: {
    move(n, p, dx, dy) {
      if (!enBeaute()) return;
      const L = game.look, col = n.dataset.tool.split('-')[1]; let touche = false;
      trait(p, dx, dy, q => { const h = presCheveu(q, R(2.5) * aimant()); if (h) { dabCheveux(q, R(4.5), COULEURS[col], .3); touche = true; } });
      if (!touche) return;
      L.craie[col] = (L.craie[col] || 0) + doigt(dx, dy); frotti();
      if (assez(L.craie[col] / (1 + game.aid))) fait('craie');
    },
    end(n, p) { if (enBeaute() && surClient(p) && !surCheveux(p, 6)) essai(); },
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
      const L = game.look, col = n.dataset.tool.split('-')[1], P = levresCv();
      trait(p, dx, dy, q => dabDans(P, q, R(C().levres[2] * .22), COULEURS[col], .42));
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
        gsap.set(L.cils[i], { opacity: 1, scaleY: .3 + .9 * L.cilsP[i] });
      });
      if (L.cilsP.every(v => v >= 1) && !L.faits.has('cils')) { sparkle(pt(...c.lunettes.slice(0, 2)), 8); sound('brille'); fait('cils'); }
    },
    end() {},
  },
  /* coton : frotter efface (maquillage, craie, tampons, paillettes ; les cils redeviennent courts) */
  coton: {
    move(n, p, dx, dy) {
      if (!enBeaute() || !surClient(p)) return;
      const L = game.look, xs = [L.cvFard.getContext('2d'), L.cvCraie.getContext('2d')];
      trait(p, dx, dy, q => xs.forEach(x => { x.save(); x.globalCompositeOperation = 'destination-out'; dab(x, q, R(5.5), '#000000', .55); x.restore(); }));
      C().cils.forEach(([x, y], i) => { if (L.cilsP[i] && near(p, x, y, C().oeil, 1.2)) { L.cilsP[i] = Math.max(0, L.cilsP[i] - doigt(dx, dy)); gsap.set(L.cils[i], { scaleY: .3 + .9 * L.cilsP[i], opacity: L.cilsP[i] ? 1 : 0 }); } });
      frotti();
    },
    end() {},
  },
  /* accessoires de cheveux : posés n'importe où sur le client, ils s'accrochent au point des cheveux le plus proche */
  barrette: { move() {}, end: (n, p) => poseAcc(n, p) },
  fleur: { move() {}, end: (n, p) => poseAcc(n, p) },
  couronne: { move() {}, end: (n, p) => poseAcc(n, p) },
  noeud: { move() {}, end: (n, p) => poseAcc(n, p) },
  /* bijoux : posés n'importe où sur le client, ils vont à leur place */
  lunettes: { move() {}, end: (n, p) => poseBijou(n, p) },
  boucles: { move() {}, end: (n, p) => poseBijou(n, p) },
  collier: { move() {}, end: (n, p) => poseBijou(n, p) },
  papillon: { move() {}, end: (n, p) => poseBijou(n, p) },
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

function boucle(x, y) {
  const c = C(), L = game.look, node = souci('boucle', BOUCLE(c.poil, c.poilFonce), x, y, 8);
  gsap.fromTo(node, { scale: 0, rotation: -90 }, { scale: 1, rotation: rand(-25, 25), duration: .4, ease: 'back.out(2)' });
  L.boucles.push({ x, y, node }); sound('boing');
  if (L.boucles.length >= 2) fait('boucles');
}
// pinceaux : la palette (godet le plus proche) donne la couleur ; puis paupières (fin) ou joues (gros)
function godet(p) {
  const pal = toolEl('palette'); if (!pal) return null;
  const r = $('img', pal).getBoundingClientRect(), m = r.width * .12;
  if (p.x < r.left - m || p.x > r.right + m || p.y < r.top - m || p.y > r.bottom + m) return null;
  const fx = (p.x - r.left) / r.width, fy = (p.y - r.top) / r.height;
  return GODETS.slice().sort((a, b) => Math.hypot(a[1] - fx, a[2] - fy) - Math.hypot(b[1] - fx, b[2] - fy))[0][0];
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
    c.paupieres.forEach(z => {
      if (!inEllipse(p, z, aimant() * 1.8)) return;
      const P = ellipseCv(z); trait(p, dx, dy, q => dabDans(P, q, R(z[2] * .75), COULEURS[col], .22));
      L.fard[col] = (L.fard[col] || 0) + doigt(dx, dy) * 1.5; L.fardDernier = col; frotti();
    });
    if (assez(L.fard[col])) fait('fard');
  } else {
    c.joues.forEach(([x, y]) => {
      if (!near(p, x, y, c.joueR * 1.4, aimant())) return;
      const P = ellipseCv([x, y, c.joueR * 1.25, c.joueR * 1.25 * c.ar]);
      trait(p, dx, dy, q => dabDans(P, q, R(c.joueR * .9), COULEURS[col], .12));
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
const RATIO = { barrette: .99, fleur: 1.01, couronne: .58, noeud: .79, lunettes: .43, boucle: 3.03, collier: 1.01, papillon: .56 };
function poseAcc(n, p) {
  if (!enBeaute() || !surClient(p)) return;
  const L = game.look, h = presCheveu(toCv(p), R(30)); if (!h) { essai(); return; }
  const t = n.dataset.tool, k = kindOf(t), e = cvEcran(h);
  gsap.timeline({ onComplete: () => home(n) })
    .to(n, { ...toward(n, e), duration: .25, ease: 'power2.out' })
    .add(() => { const [x, y] = cvPct(h); poseNode({ acc: true, k, src: t, x, y }); });
  return 'keep';
}
function poseBijou(n, p) {
  if (!enBeaute() || !surClient(p)) return;
  const L = game.look, k = n.dataset.tool, c = C();
  const spots = k === 'lunettes' ? [c.lunettes] : k === 'boucles' ? c.oreilles : k === 'collier' ? [[c.cou[0], c.cou[1] - 2.5]] : [[c.cou[0], c.cou[1] - 1]];
  L.poses.filter(o => o.k === k).forEach(o => o.node.remove()); L.poses = L.poses.filter(o => o.k !== k);
  gsap.timeline({ onComplete: () => home(n) })
    .to(n, { ...toward(n, pt(spots[0][0], spots[0][1])), duration: .25, ease: 'power2.out' })
    .add(() => spots.forEach(([x, y]) => poseNode({ k, src: k === 'boucles' ? 'boucle' : k, x, y })));
  return 'keep';
}
function poseNode(o) {
  const c = C(), L = game.look;
  const w = o.acc ? ACCS[o.k] : o.k === 'lunettes' ? c.lunettes[2] : o.k === 'boucles' ? 4 : o.k === 'collier' ? c.cou[2] : 13;
  const ratio = RATIO[o.src === 'noeud-rose' ? 'noeud' : o.src] || 1;
  // un accessoire posé presque au même endroit qu'un autre le remplace (pas de pile)
  if (o.acc) L.poses.filter(x => x.acc && Math.hypot(x.x - o.x, (x.y - o.y) * c.ar) < 5).forEach(x => { x.node.remove(); L.poses.splice(L.poses.indexOf(x), 1); });
  o.node = souci('pose ' + (o.acc ? 'acc' : 'bijou bijou-' + o.k), `<img src="art/${o.src}.webp" alt="">`, o.x, o.y, w, w * c.ar * ratio);
  L.poses.push(o); sound('pop');
  gsap.fromTo(o.node, { scale: .3 }, { scale: 1, duration: .4, ease: 'back.out(3)' });
  sparkle(pt(o.x, o.y), 5);
  o.node.addEventListener('pointerdown', e => e.stopPropagation());
  Scope.run(() => Draggable.create(o.node, { type: 'x,y', minimumMovement: 3,
    onPress() { gsap.to(o.node, { scale: 1.12, duration: .12 }); },
    onRelease() { repose(o, this); } }));
  fait(o.acc ? 'acc' : 'bijou');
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
    const h = presCheveu(toCv(p), R(30));
    if (h) { const [x, y] = cvPct(h); o.x = x; o.y = y; Object.assign(o.node.style, { left: x + '%', top: y + '%' }); gsap.set(o.node, { x: 0, y: 0 }); gsap.to(o.node, { scale: 1, duration: .25 }); sound('pop'); checkEnvie(); return; }
  }
  gsap.to(o.node, { x: 0, y: 0, scale: 1, duration: .3, ease: 'back.out(1.6)' });
}
function raccroche(o) {
  const h = presCheveu(pc(o.x, o.y), R(30)); if (!h) return;
  const [x, y] = cvPct(h); o.x = x; o.y = y; Object.assign(o.node.style, { left: x + '%', top: y + '%' }); gsap.set(o.node, { x: 0, y: 0 });
}

/* ====== L'envie du client : une bulle d'images dans la bande du haut (jamais sur la scène) ====== */
const envieEl = $('#envie');
function tireEnvie(f) {
  game.envieFaite = false; game.envie = null;
  if (f && f.e) { const e = f.e.filter(it => !(C().homme && PAS_HOMME.includes(outilEnvie(it)))); game.envie = e.length ? e : null; return; }
  if (game.visite > 1 && Math.random() > SETTINGS.envie) return;
  const c = C(), id = game.client, n = game.visite === 1 ? 2 : pick([2, 3]), cols = ['rose', 'bleu', 'violet', 'or'];
  const val = g => g === 'coupe' ? pick(c.coupes.slice(1)) : g === 'acc' ? pick(Object.keys(ACCS)) : g === 'rouge' ? pick(['rose', 'rouge', 'violet'])
    : g === 'tampon' ? pick(Object.keys(TAMPONS)) : g === 'bijou' ? pick(BIJOUX.filter(b => !(c.homme && PAS_HOMME.includes(b)))) : pick(cols);
  game.envie = shuffle(ENVIES[id]).slice(0, n).map(g => [g, val(g)]);
}
// l'outil d'une chose de l'envie (pour écarter le maquillage d'un homme)
const outilEnvie = ([g, v]) => g === 'rouge' ? 'levres-' + v : g === 'fard' ? 'pinceau' : g === 'tampon' ? 'tampon-' + v
  : g === 'acc' ? (v === 'noeud' ? 'noeud-rose' : v) : g === 'craie' ? 'craie-' + v : g === 'bijou' ? v : 'coupe';
function iconeEnvie([g, v]) {
  if (g === 'fard') return FARD_ICONE(COULEURS[v]);
  const src = g === 'coupe' ? `${game.client}-v-${v}` : g === 'acc' ? (v === 'noeud' ? 'noeud-rose' : v) : g === 'rouge' ? 'levres-' + v
    : g === 'tampon' ? 'tampon-' + v : g === 'craie' ? 'craie-' + v : v;
  return `<img src="art/${src}.webp" alt="">`;
}
function montreEnvie() {
  envieEl.replaceChildren(); envieEl.classList.toggle('on', !!game.envie);
  if (!game.envie) return;
  game.envie.forEach(it => { const d = el('div', 'item', iconeEnvie(it) + `<span class="etoile">${STAR('#ffd23f')}</span>`); envieEl.appendChild(d); });
  // la bulle part de la tête du client et va se ranger en haut
  const r = envieEl.getBoundingClientRect(), v = C().visage, t = pt(v[0], v[1] - v[3]);
  Scope.run(() => gsap.from(envieEl, { x: t.x - r.left - r.width / 2, y: t.y - r.top - r.height / 2, scale: .2, opacity: 0, duration: .6, ease: 'back.out(1.4)' }));
  sound('ding');
  checkEnvie();
}
function cacheEnvie() { envieEl.classList.remove('on'); }
function envieOk([g, v]) {
  const L = game.look; if (!L) return false;
  if (g === 'coupe') return L.coupe === v;
  if (g === 'acc') return L.poses.some(o => o.acc && o.k === v);
  if (g === 'rouge') return L.rougeDernier === v && assez(L.rouge[v]);
  if (g === 'fard') return L.fardDernier === v && assez(L.fard[v]);
  if (g === 'tampon') return !!L.tampons[v];
  if (g === 'bijou') return L.poses.some(o => !o.acc && o.k === v);
  if (g === 'craie') return assez(L.craie[v]);
  return false;
}
function checkEnvie() {
  if (!game.envie || !enBeaute()) return;
  const items = $$('.item', envieEl);
  game.envie.forEach((it, i) => {
    if (it.ok || !envieOk(it)) return;
    it.ok = true; const d = items[i]; if (!d) return;
    d.classList.add('ok'); sound('ding');
    gsap.fromTo($('.etoile', d), { scale: 0 }, { scale: 1, duration: .4, ease: 'back.out(3)' }); bump(d);
  });
  if (!game.envieFaite && game.envie.every(it => it.ok)) {
    game.envieFaite = true; game.look.faits.add('envie'); sound('envie');
    const v = C().visage; hearts(pt(v[0], v[1] - v[3]), 14); sparkle(pt(v[0], v[1]), 12);
    Scope.run(() => gsap.to(clientEl, { keyframes: { y: [0, -vm(4), 0, -vm(3), 0], rotation: [0, -3, 3, 0, 0] }, duration: 1.1, transformOrigin: '50% 100%' }));
    bump(envieEl);
  }
}

/* ====== Aide pendant la beauté : l'envie d'abord (une chose pas encore faite), sinon une idée, sinon le miroir ====== */
function spotCheveux() {
  const v = C().visage, h = game.look.mask && presCheveu(pc(v[0], v[1] - v[3] * 1.7), R(25));
  const [x, y] = h ? cvPct(h) : [v[0], v[1] - v[3] * 1.5];
  return [x, y, 12, 12 * C().ar];
}
function attenduBeaute() {
  const c = C(), L = game.look, ar = c.ar;
  const boite = (x, y, w = 12) => [x, y, w, w * ar];
  const geste = ([g, v]) => {
    if (g === 'coupe') return ['coupe-' + c.coupes.indexOf(v), 'tape'];
    if (g === 'acc') return [v === 'noeud' ? 'noeud-rose' : v, spotCheveux()];
    if (g === 'rouge') return ['levres-' + v, boite(c.levres[0], c.levres[1], c.levres[2] * 1.2)];
    if (g === 'fard') return L.couleur.pinceau !== v ? ['pinceau', 'palette'] : ['pinceau', boite(c.paupieres[0][0], c.paupieres[0][1], 10)];
    if (g === 'tampon') return ['tampon-' + v, boite(c.joues[0][0], c.joues[0][1])];
    if (g === 'bijou') { const s = v === 'lunettes' ? c.lunettes : v === 'boucles' ? c.oreilles[0] : c.cou; return [v, boite(s[0], s[1])]; }
    if (g === 'craie') return ['craie-' + v, spotCheveux()];
  };
  const reste = (game.envie || []).find(it => !envieOk(it));
  if (reste) return geste(reste);
  // pas d'envie (ou faite) : une idée qu'on n'a pas encore essayée, puis le miroir
  const idees = [['coupe', c.coupes[1], L.coupe !== 'base'], ['acc', 'fleur', L.poses.some(o => o.acc)], ['rouge', 'rose', L.faits.has('rouge')],
    ['bijou', 'lunettes', L.poses.some(o => !o.acc)]].filter(([g]) => ENVIES[game.client].includes(g));
  const i = idees.find(x => !x[2]);
  if (i && !game.envieFaite) return geste(i);
  return ['miroir', 'tape'];
}
