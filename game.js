/* ====== Le salon : moteur ======
   Un client s'assoit dans le fauteuil, parfois avec 1 ou 2 soucis (dents sales, cheveux emmêlés, visage barbouillé, barbe hirsute) :
   Théa prend le bon outil sur l'étagère et fait le vrai geste (frotter, peigner vers le bas, couper les mèches, rincer).
   Et le cœur du jeu (beaute.js) : coiffer et maquiller par rayons (onglets) ; souvent il a une envie (bulle en haut).
   Aucun ordre imposé (Alban, 19/12/2026) : soins, coiffure, maquillage dans l'ordre qu'on veut, un soin laissé à moitié garde
   sa progression ; seul l'ordre d'un geste réaliste reste, avec tolérance (la brosse va chercher le dentifrice toute seule).
   Le bouton miroir : il se regarde, fête, client suivant. Mauvais outil : il secoue gentiment la tête. Jamais de « faux ». Briques : gestes.js. */

const EXPR = ['grimace', 'content', 'ravi', 'ouvre'];   // ouvre : « aaah », la bouche grande ouverte pour la brosse
const game = {
  phase: 'arrive',   // arrive | beaute (on joue : soins et beauté, librement) | fin | depart
  client: null, ordre: [], liste: [], faits: new Set(), visite: 0, forced: null,
  pate: false,       // la brosse a du dentifrice
  dents: null, cheveux: null, visage: null, barbe: null,   // état de chaque souci de la visite (null : pas ce souci)
  look: null,        // ce qu'on a fait pendant la beauté (beaute.js nouveauLook)
  envie: null,       // l'envie du client : [[genre, valeur], …] ou null
  tab: 'proprete',   // le rayon ouvert
  essais: 0, aid: 0, // essais manqués, assistance (0 → 2 : seuils plus doux, aimants plus larges)
  refus: 0,          // outils refusés (pour les tests)
};
const C = () => CLIENTS[game.client];
const restants = () => game.liste.filter(s => !game.faits.has(s));
const propre = () => !restants().length;
const aimant = () => SETTINGS.aimant * (1 + .35 * game.aid);
const seuil = x => x / (1 + .5 * game.aid);
const toolEl = t => $(`.outil[data-tool="${t}"]`, etagereEl);

/* ====== Ce qui se pose sur le client (en % de son image) ====== */
// w : largeur en % de la largeur ; h : hauteur en % de la hauteur (défaut : un carré)
function souci(cls, html, x, y, w, h = w * C().ar) {
  const n = el('div', 'souci ' + cls, html);
  Object.assign(n.style, { left: x + '%', top: y + '%', width: w + '%', height: h + '%' });
  clientEl.appendChild(n); return n;
}
// l'expression : l'image entière (coiffure du client) ou, sur une autre coiffure, seulement son visage (.visage) posé dessus
function setFace(e) {
  // dents sales : la grimace (les dents sales sont posées sur ses dents) ; un souci restant : content ; tout propre : ravi
  e = e || (game.dents && game.dents.ouvert ? 'ouvre' : game.dents && !game.dents.fini ? 'grimace' : propre() ? 'ravi' : 'content');
  const base = !game.look || game.look.coupe === 'base';
  $$('.expr', clientEl).forEach(n => n.classList.toggle('on', base && n.dataset.e === e));
  $$('.visage', clientEl).forEach(n => n.classList.toggle('on', !base && n.dataset.e === e));
}

/* ====== Une visite ====== */
// k points tirés au hasard, écartés d'au moins d % (en largeurs du client) : deux nœuds ne se chevauchent pas
function espaces(pts, k, d) {
  const ar = C().ar, out = [];
  for (const q of shuffle(pts)) if (out.length < k && out.every(o => Math.hypot(o[0] - q[0], (o[1] - q[1]) / ar) >= d)) out.push(q);
  return out;
}
function nextClient() {
  if (game.visite === 0 && game.forced && game.forced.c && CLIENTS[game.forced.c]) return game.forced.c;   // #c= : premier client seulement
  if (!game.ordre.length) game.ordre = shuffle(Object.keys(CLIENTS)).filter((c, i) => i || c !== game.client);
  return game.ordre.shift();
}
function startVisit() {
  Scope.reset(); clearHelp(); $$('.miroir', sceneEl).forEach(m => m.remove());
  if (game.finT) { game.finT.kill(); game.finT = null; }
  game.client = nextClient();
  const c = C(), f = game.visite === 0 && game.forced; game.visite++;
  // la propreté n'est que l'entrée : 1 souci au premier client, puis 0, 1 ou 2
  const n = game.visite === 1 ? 1 : pick([0, 1, 1, 2]);
  game.liste = f && f.s ? f.s.filter(s => c.soins.includes(s)) : shuffle(c.soins).slice(0, Math.min(n, c.soins.length));
  game.faits = new Set(); game.pate = false; game.vuSale = false; game.essais = 0; game.aid = 0;
  game.dents = game.cheveux = game.visage = game.barbe = null;
  sceneEl.style.setProperty('--ar', c.ar); sceneEl.style.setProperty('--arh', c.ar * 1.2 / (1 + HAUT / 100));
  clientEl.replaceChildren(...EXPR.map(e => { const i = el('img', 'expr'); i.src = `art/${game.client}-${e}.webp`; i.alt = ''; i.dataset.e = e; return i; }));
  calques();
  const seed = Math.random() * 10;
  if (game.liste.includes('dents')) {
    const [cx, cy, w, h] = c.dents, b = boucheBox();
    game.dents = { prog: 0, mousse: false, fini: false, ouvert: false,
      sales: souci('dents-sales', DENTS_SALES(seed), cx, cy, w, h),
      rangs: c.bouche.map(([x, y, w, h], i) => souci('dents-sales rang', DENTS_RANG(seed + i, !i), x, y, w, h)),
      bulles: souci('mousse', MOUSSE(12), b[0], b[1], b[2] * 1.1, b[3] * 1.1) };
    game.dents.rangs.forEach(n => { n.hidden = true; });
    gsap.set($$('.bulle', game.dents.bulles), { opacity: 0 });
  }
  if (game.liste.includes('cheveux')) {
    const z = c.cheveux.zone, k = pick(SOINS.cheveux.noeuds);
    const mouille = souci('mouille', MOUILLE(), z[0], z[1], z[2] * 2, z[3] * 2); gsap.set(mouille, { opacity: 0 });
    game.cheveux = { n: 0, mouille: false, fini: false, node: mouille, t: 0,
      noeuds: espaces(c.cheveux.noeuds, k, 14).map(([x, y], i) => ({ x, y, prog: 0, fait: false, node: souci('noeud', NOEUD_CHEVEUX(c.poil, c.poilFonce, seed + i * 1.7), x, y, 17) })) };
  }
  if (game.liste.includes('visage')) {
    const k = pick(SOINS.visage.taches), col = game.client === 'ours' ? pick([MIEL, SALETES[1]]) : pick(SALETES);
    game.visage = { fini: false,
      taches: shuffle(c.taches).slice(0, k).map(([x, y], i) => { const w = rand(8.5, 11); x += rand(-2, 2); y += rand(-1.5, 1.5); return { x, y, w, prog: 0, fait: false, node: souci('tache', TACHE(col, seed + i * 2.3), x, y, w) }; }) };
  }
  if (game.liste.includes('barbe')) {
    const k = pick(SOINS.barbe.meches), [bx, by] = c.barbe.zone;
    game.barbe = { coupee: false, prog: 0, fini: false,
      meches: shuffle(c.barbe.meches).slice(0, k).map(([x, y]) => {
        const node = souci('meche', MECHE(c.poil, c.poilFonce), x, y, 9, 9 * c.ar * 1.5);
        gsap.set(node, { rotation: Math.atan2(x - bx, -(y - by) / c.ar) * 180 / Math.PI });
        return { x, y, fait: false, node };
      }) };
  }
  game.phase = 'arrive'; setFace();
  tireEnvie(f);
  rayons(game.liste.length ? 'proprete' : 'coiffure');
  // il arrive : le fauteuil pivote vers nous ; il montre son envie ; tout est ouvert (le rayon 🧼 d'abord s'il y a des soucis)
  sound('tourne');
  Scope.run(() => gsap.fromTo(clientEl, { scaleX: 0, rotation: 0 }, { scaleX: 1, duration: .55, ease: 'back.out(1.5)',
    onComplete: Scope.bind(() => { montreEnvie(); beaute(); }) }));
}

/* ====== L'étagère ====== */
// hors de la portée de la visite (ctx.ignore) : appelée depuis un rappel de la visite (leave, beaute), elle y serait
// enregistrée et le Scope.reset du client suivant tuerait aussitôt les Draggable (plus aucun outil ne se glissait au 2e client)
function buildShelf(list) { Scope.ctx.ignore(() => fillShelf(list)); }
function fillShelf(list) {
  $$('.outil', etagereEl).forEach(n => { const d = Draggable.get(n); if (d) d.kill(); });
  etagereEl.replaceChildren(...list.map(t => {
    const k = kindOf(t), coupe = k === 'coupe' ? C().coupes[+t.split('-')[1]] : null;
    const c = el('div', 'case' + (coupe ? ' vignette' : '')), n = el('div', 'outil', `<img src="${coupe ? `art/${game.client}-v-${coupe}.webp` : `art/${t}.webp`}" alt="">`);
    n.dataset.tool = t; n.setAttribute('role', 'button'); n.setAttribute('aria-label', t);
    if (t === 'tube' || t === 'palette') { n.classList.add('fixe'); n.addEventListener('pointerdown', () => { sound('blop'); squish($('img', n)); }); }
    else if (coupe) { n.classList.add('fixe'); n.dataset.coupe = coupe; n.addEventListener('pointerdown', () => choisitCoupe(coupe, n)); }
    else toolDrag(n, pasHomme(t) ? garde(ACT[k]) : ACT[k]);
    c.appendChild(n); return c;
  }));
  gsap.fromTo($$('.outil', etagereEl), { scale: .5, opacity: 0 }, { scale: 1, opacity: 1, duration: .3, stagger: .05, ease: 'back.out(2)' });
  apresEtagere();
}

// pas de maquillage pour les hommes (demande de Théa, 19/12/2026) : un tel outil arrivé quand même sur lui → il secoue la tête
const pasHomme = t => PAS_HOMME.includes(t);
const garde = a => ({ move(...x) { if (!C().homme) return a.move(...x); }, end(n, p) { if (!C().homme) return a.end(n, p); if (enBeaute() && surClient(p)) refuse(); } });

/* ====== Réactions du client ====== */
// rien à faire avec cet outil là où on le pose : il secoue gentiment la tête ; montre l'outil qu'il faudrait avant (hint)
function refuse(hint) {
  game.refus++; sound('non'); essai();
  Scope.run(() => gsap.to(clientEl, { keyframes: { rotation: [0, -3, 3, -2.5, 2.5, 0] }, duration: .6, transformOrigin: '50% 70%' }));
  if (hint) jig($('img', hint) || hint);
}
// geste manqué : au 2e, l'aide se fait plus douce et le bouton 👆 bouge (jamais d'aide toute seule)
function essai() {
  if (++game.essais < 2) return;
  game.essais = 0; if (game.aid < 2) game.aid++;
  if (aide.nudge) aide.nudge();
}
const playing = () => game.phase === 'beaute';
// cet outil a déjà servi pendant ce glisser (une tache effacée, la mousse…) : pas de « non » en le lâchant ensuite sur le client
const servi = () => (game.utileT || 0) > (toolDrag.t || 0);
function fini(soin, p) {
  game.faits.add(soin); game.utileT = performance.now(); game.essais = 0; game.aid = 0;
  sound('brille'); if (p) sparkle(p, 10);
  setFace();
  Scope.run(() => gsap.to(clientEl, { keyframes: { y: [0, -vm(1.5), 0], scale: [1, 1.03, 1] }, duration: .45, transformOrigin: '50% 100%' }));
  if (propre()) { later(.35, () => hearts(pt(50, 30), 8)); sound('youpi'); }
  armHelp();
}
const reussi = () => { game.essais = 0; game.utileT = performance.now(); armHelp(); };

/* ====== Les gestes de chaque outil (gestes.js toolDrag : move pendant le glisser, end au lâcher) ====== */
const ACT = {
  ...ACT_BEAUTE,
  /* brosse à dents : la tremper dans le dentifrice (glisser sur le tube), puis frotter les dents jusqu'à la mousse */
  brosse: {
    move(n, p, dx, dy) {
      const D = game.dents; if (!playing()) return;
      if (!game.pate && D && !D.mousse && overTube(p)) return chargePate(n);
      if (!D || D.mousse) return;
      // sans dentifrice : la brosse va le chercher toute seule (le tube en pousse dessus), on continue
      if (!game.pate) { if (inBox(p, C().dents, aimant() * 1.3)) chargePate(n, true); return; }
      if (!D.ouvert && inBox(p, C().dents, aimant() * 1.8)) ouvre(true);
      if (!inBox(p, boucheBox(), aimant())) return;
      D.prog = Math.min(1, D.prog + Math.hypot(dx, dy) / (pw(C().dents[2]) * seuil(SETTINGS.brosse)));
      frotti(); montreBrosse();
      if (D.prog >= 1) brossees(n);
    },
    end(n, p) {
      const D = game.dents; if (!playing()) return;
      if (!game.pate && D && !D.mousse && overTube(p)) return chargePate(n);
      if (D && !D.mousse && inBox(p, D.ouvert ? boucheBox() : C().dents, aimant() * 1.3)) {
        if (!game.pate) { chargePate(n, true); return; }
        if (D.prog >= seuil(SETTINGS.finit)) brossees(n); else { essai(); if (!D.prog) ouvre(false); }
        return;
      }
      if (overClient(p) && !servi()) refuse();
    },
  },
  /* verre d'eau : à la bouche pour rincer la mousse */
  verre: {
    move() {},
    end(n, p) {
      const D = game.dents; if (!playing()) return;
      if (D && D.mousse && !D.fini && inBox(p, boucheBox(), aimant() * 2)) { rince(n); return 'keep'; }
      // pas encore brossé : il boit une gorgée, la brosse sautille (rincer, c'est après) ; jamais de refus pour l'ordre
      if (D && !D.fini && inBox(p, boucheBox(), aimant() * 2)) { sound('gloup'); jig($('img', toolEl('brosse')) || n); return; }
      if (overClient(p)) refuse();
    },
  },
  /* spray démêlant : pschitt sur les cheveux (au-dessus d'eux, un pschitt toutes les 0,35 s) */
  spray: {
    move(n, p, dx, dy) {
      const H = game.cheveux; if (!playing()) return;
      if (!H || H.mouille || !inEllipse(p, C().cheveux.zone, 1.15)) return BEAUTE.spray.move(n, p, dx, dy);   // pas de nœuds : on mouille pour coiffer
      const t = performance.now(); if (t - H.t > 350) { H.t = t; pschitt(n, p); }
    },
    end(n, p) {
      const H = game.cheveux; if (!playing()) return;
      if (H && !H.mouille && inEllipse(p, C().cheveux.zone, 1.35)) {     // lâché sur les cheveux : il finit de mouiller
        while (!H.mouille) pschitt(n, p, true);
        return;
      }
      return BEAUTE.spray.end(n, p);
    },
  },
  /* peigne : de haut en bas sur les nœuds (cheveux mouillés), ou sur la barbe taillée */
  peigne: {
    move(n, p, dx, dy) {
      if (!playing()) return;
      BEAUTE.peigne.move(n, p, dx, dy);   // défait les boucles du fer
      if (dy <= 0) return;
      const H = game.cheveux, B = game.barbe;
      if (H && !H.fini) {   // cheveux secs : ça démêle quand même, deux fois moins vite (le spray aide)
        for (const k of H.noeuds) {
          if (k.fait || !near(p, k.x, k.y, 10, aimant())) continue;
          k.prog = Math.min(1, k.prog + dy / (pw(13) * seuil(SETTINGS.peigne)) * (H.mouille ? 1 : .5));
          gsap.set(k.node, { scale: 1 - .35 * k.prog, rotation: 50 * k.prog });
          frotti();
          if (k.prog >= 1) defait(k);
        }
      }
      if (B && B.coupee && !B.fini && inEllipse(p, C().barbe.zone, aimant() * .8)) {
        B.prog = Math.min(1, B.prog + dy / (pw(C().barbe.zone[3] * 2) * seuil(1.6)));
        frotti();
        if (B.prog >= 1) barbeFinie();
      }
    },
    end(n, p) {
      if (!playing()) return;
      const H = game.cheveux, B = game.barbe;
      if (H && !H.fini && inEllipse(p, C().cheveux.zone, 1.3)) {
        if (!H.mouille && !H.noeuds.some(k => k.prog)) jig($('img', toolEl('spray')) || n);   // le spray aide (sans refus)
        const presque = H.noeuds.filter(k => !k.fait && k.prog >= seuil(SETTINGS.finit));
        if (presque.length) presque.forEach(defait); else essai();
        return;
      }
      if (B && !B.fini && inEllipse(p, C().barbe.zone, 1.4)) {
        if (!B.coupee) { frotti(); jig($('img', toolEl('ciseaux')) || n); return; }   // d'abord les mèches : les ciseaux sautillent
        if (B.prog >= seuil(SETTINGS.finit)) barbeFinie(); else essai();
      }
      // ailleurs (les cheveux) : on coiffe, jamais de refus
    },
  },
  /* gant mouillé : frotter chaque tache, elle pâlit puis s'efface */
  gant: {
    move(n, p, dx, dy) {
      const V = game.visage; if (!playing() || !V || V.fini) return;
      const d = Math.hypot(dx, dy);
      for (const t of V.taches) {
        if (t.fait || !near(p, t.x, t.y, t.w / 2, aimant())) continue;
        t.prog = Math.min(1, t.prog + d / (pw(t.w) * seuil(SETTINGS.frotte)));
        t.node.style.opacity = (1 - .85 * t.prog).toFixed(2);
        frotti();
        if (t.prog >= 1) efface(t);
      }
    },
    end(n, p) {
      const V = game.visage; if (!playing()) return;
      if (V && !V.fini && V.taches.some(t => !t.fait && near(p, t.x, t.y, t.w / 2, aimant() * 1.4))) {
        const presque = V.taches.filter(t => !t.fait && t.prog >= seuil(SETTINGS.finit));
        if (presque.length) presque.forEach(efface); else essai();
        return;
      }
      if (overClient(p) && !servi()) refuse();
    },
  },
  /* ciseaux (bouts ronds) : passer sur chaque mèche qui dépasse, elle tombe */
  ciseaux: {
    move(n, p) {
      const B = game.barbe; if (!playing() || !B || B.coupee) return;
      for (const m of B.meches) if (!m.fait && near(p, m.x, m.y, 6, aimant())) coupe(n, m);
    },
    end(n, p) {
      const B = game.barbe; if (!playing()) return;
      if (B && !B.coupee && inEllipse(p, C().barbe.zone, 1.6)) {
        const m = B.meches.find(m => !m.fait && near(p, m.x, m.y, 6, aimant() * 1.6));
        if (m) coupe(n, m); else essai();
        return;
      }
      if (overClient(p) && !servi()) refuse(B && B.coupee ? toolEl('peigne') : null);
    },
  },
};

/* --- dents --- */
function overTube(p) { const t = toolEl('tube'); if (!t) return false; const r = t.getBoundingClientRect(), m = r.width * .15;
  return p.x > r.left - m && p.x < r.right + m && p.y > r.top - m && p.y < r.bottom + m; }
function chargePate(n, seul) {
  const t = toolEl('tube');
  game.pate = true; sound('blop'); if (t) squish($('img', t));
  if (seul && t) { const a = t.getBoundingClientRect(), b = $('img', n).getBoundingClientRect();
    puff({ x: a.left + a.width / 2, y: a.top + a.height / 2 }, BULLE_FX, 4, Math.atan2(b.top - a.top, b.left - a.left), 4); }
  $('img', n).src = 'art/brosse-pate.webp'; reussi();
}
// la bouche grande ouverte : les deux rangées de dents (cx, cy, w, h)
function boucheBox() { const [u, l] = C().bouche, h = l[1] - u[1] + (u[3] + l[3]) / 2; return [(u[0] + l[0]) / 2, (u[1] + l[1]) / 2, Math.max(u[2], l[2]), h]; }
// « aaah » : il ouvre grand la bouche quand la brosse arrive, la referme une fois rincé (ou si la brosse repart sans avoir frotté)
function ouvre(o) {
  const D = game.dents; if (!D || D.ouvert === o) return;
  D.ouvert = o; D.sales.hidden = o; D.rangs.forEach(n => { n.hidden = !o; });
  setFace(); if (o) sound('pop');
}
function montreBrosse() {
  const D = game.dents, b = $$('.bulle', D.bulles), k = Math.ceil(D.prog * b.length);
  [D.sales, ...D.rangs].forEach(n => { n.style.opacity = (1 - D.prog).toFixed(2); });
  b.forEach((x, i) => { if (i < k && !x.dataset.on) { x.dataset.on = 1; gsap.fromTo(x, { opacity: 0, scale: .3, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: .25 }); } });
}
function brossees(n) {
  const D = game.dents; D.prog = 1; D.mousse = true; montreBrosse();
  game.pate = false; $('img', n).src = 'art/brosse.webp';
  sound('bulles'); reussi();
}
function rince(n) {
  const D = game.dents, [cx, cy, w, h] = boucheBox(), q = pt(cx + w * .1, cy);
  D.fini = true; clearHelp();
  gsap.timeline({ onComplete: () => home(n) })
    .to(n, { ...toward(n, q), duration: .3, ease: 'power2.out' })
    .to(n, { rotation: -35, duration: .3 })
    .add(() => sound('gloup'))
    .to($$('.bulle', D.bulles), { opacity: 0, scale: .2, duration: .6, stagger: .04 })
    .add(() => puff(pt(cx, cy), GOUTTE, 6, Math.PI / 2, 3))
    .to(n, { rotation: 0, duration: .25 })
    .add(() => { D.sales.remove(); D.rangs.forEach(n => n.remove()); ouvre(false); fini('dents', pt(cx, cy)); });
}
/* --- cheveux --- */
function pschitt(n, p, vite) {
  const H = game.cheveux; H.n++;
  if (!vite) { sound('pschitt'); puff(p, BRUME, 5, Math.PI * .75); }
  const k = Math.min(1, H.n / seuil(SETTINGS.pschitt));
  gsap.to(H.node, { opacity: k, duration: .3 });
  if (k >= 1) { H.mouille = true; if (vite) { sound('pschitt'); puff(p, BRUME, 7, Math.PI * .75); } sparkle(pt(...C().cheveux.zone), 5); reussi(); }
}
function defait(k) {
  const H = game.cheveux; k.fait = true; k.prog = 1; sound('zip');
  gsap.to(k.node, { scale: 0, rotation: 200, opacity: 0, duration: .5, ease: 'back.in(1.5)' });
  sparkle(pt(k.x, k.y), 5);
  if (H.noeuds.every(x => x.fait)) { H.fini = true; gsap.to(H.node, { opacity: 0, duration: .8 }); fini('cheveux', pt(C().cheveux.zone[0], C().cheveux.zone[1])); }
  else reussi();
}
/* --- visage --- */
function efface(t) {
  const V = game.visage; t.fait = true; t.prog = 1;
  gsap.to(t.node, { opacity: 0, scale: .7, duration: .3 });
  sparkle(pt(t.x, t.y), 5); sound('pop');
  if (V.taches.every(x => x.fait)) { V.fini = true; fini('visage'); } else reussi();
}
/* --- barbe --- */
function coupe(n, m) {
  const B = game.barbe; m.fait = true; sound('snip');
  gsap.fromTo($('img', n), { scaleY: .8 }, { scaleY: 1, duration: .2, ease: 'back.out(3)' });
  gsap.to(m.node, { y: '+=' + vm(18), rotation: '+=' + rand(-80, 80), opacity: 0, duration: 1, ease: 'power1.in' });
  if (B.meches.every(x => x.fait)) { B.coupee = true; sound('tombe'); }
  reussi();
}
function barbeFinie() {
  const B = game.barbe; B.fini = true; B.prog = 1;
  const [bx, by] = C().barbe.zone; fini('barbe', pt(bx, by));
}

/* ====== La fin (bouton miroir) : il se regarde dans le miroir à main, réagit (plus il y a de choses faites, plus il est content),
   photo-flash (rien n'est gardé) ; puis le fauteuil pivote : client suivant.
   S'il reste de la saleté, la première fois il la montre gentiment (elle sautille, 🧼 aussi) et on revient jouer ;
   au miroir suivant, il part quand même (jamais bloqué) ====== */
function fin() {
  if (game.phase !== 'beaute') return;
  game.phase = 'fin'; clearHelp(); setFace(); miroirBtn(false);
  const sale = !propre() && !game.vuSale;
  const c = C(), m = el('div', 'miroir', `<div class="verre"><div class="reflet"></div></div><img src="art/miroir.webp" alt="">`);
  // le reflet : une copie du client tel qu'il est (coiffure, maquillage, bijoux), retournée, son visage au centre du verre
  const ref = $('.reflet', m), Z = 2.3, [ox, oy] = [c.levres[0], c.levres[1] - (game.client === 'ours' ? 9 : 10)];
  ref.append(...[...clientEl.children].filter(x => x.classList.contains('on') || (x.classList.contains('souci') && !x.hidden) || x.tagName === 'CANVAS')
    .map(x => { const k = x.cloneNode(true); if (x.tagName === 'CANVAS') k.getContext('2d').drawImage(x, 0, 0); return k; }));
  Object.assign(ref.style, { width: Z * 100 + '%', height: Z * 100 / c.ar + '%', left: (50 - (100 - ox) * Z) + '%', top: (50 - oy * Z / c.ar) + '%' });
  sceneEl.appendChild(m);
  if (sale) return montreSale(m, ox, oy);
  // plus il est propre et beau, plus il est content
  const n = score() + game.faits.size - restants().length, fete = (n >= 4 || game.envieFaite) && propre();
  const flash = el('div', 'flash'); fx.appendChild(flash);
  Scope.run(() => gsap.timeline({ onComplete: Scope.bind(leave) })
    .fromTo(m, { y: vm(30), opacity: 0, rotation: -10 }, { y: 0, opacity: 1, rotation: 0, duration: .6, ease: 'back.out(1.6)' })
    .add(() => { sound('youpi'); hearts(pt(ox, oy), 5 + Math.min(n, 6) * 2); if (n >= 2) party(); }, '+=.2')
    .to(clientEl, fete ? { keyframes: { rotation: [0, -4, 4, -4, 4, 0], y: [0, -vm(3), 0, -vm(3), 0, 0] }, duration: 1.4, ease: 'power1.inOut', transformOrigin: '50% 100%' }
      : { keyframes: { y: [0, -vm(2), 0] }, duration: .7, transformOrigin: '50% 100%' }, '<')
    .add(() => { if (fete) { party(); sparkle(pt(ox, oy - 15), 14); } })
    // photo : clic-clac, l'écran flashe en blanc (rien n'est enregistré)
    .add(() => sound('clic'), '+=.2')
    .fromTo(flash, { opacity: 0 }, { opacity: .85, duration: .08 })
    .to(flash, { opacity: 0, duration: .4 })
    .add(() => flash.remove())
    .to(m, { y: vm(30), opacity: 0, duration: .35, ease: 'power2.in' }, '+=.6')
    .add(() => m.remove()));
}
// il se voit encore sale : il montre (la saleté et le rayon 🧼 sautillent, dans le miroir aussi), puis on rejoue
function montreSale(m, ox, oy) {
  game.vuSale = true;
  const sales = $$('.souci', clientEl).filter(x => !x.hidden && /dents-sales|noeud|tache|meche/.test(x.className) && +getComputedStyle(x).opacity > .1);
  Scope.run(() => gsap.timeline({ onComplete: Scope.bind(() => { m.remove(); game.phase = 'beaute'; setFace(); miroirBtn(true); armHelp(); }) })
    .fromTo(m, { y: vm(30), opacity: 0, rotation: -10 }, { y: 0, opacity: 1, rotation: 0, duration: .6, ease: 'back.out(1.6)' })
    .to(clientEl, { keyframes: { rotation: [0, -2, 2, 0] }, duration: .6, transformOrigin: '50% 100%' }, '+=.2')
    .add(() => { sound('non'); sales.forEach(x => jig(x)); $$('.reflet .souci', m).forEach(x => jig(x)); if (tabEl('proprete')) jig(tabEl('proprete')); })
    .to(m, { y: vm(30), opacity: 0, duration: .35, ease: 'power2.in' }, '+=1.1'));
}
function leave() {
  game.phase = 'depart'; sound('tourne'); cacheEnvie();
  Scope.run(() => gsap.to(clientEl, { scaleX: 0, duration: .4, ease: 'power2.in', onComplete: Scope.bind(() => startVisit()) }));
}

/* ====== Aide : seulement sur le bouton 👆 (kit, dans la bande du haut) ======
   L'aide ne vient jamais seule (Alban, 06/12/2026) : SETTINGS.aideS s sans rien faire → seul le bouton bouge.
   Une tape dessus → TheaKit.show : voile troué + main qui emmène le bon outil au bon endroit. */
const aide = window.TheaKit && TheaKit.help ? TheaKit.help({ into: $('.bar'), idle: SETTINGS.aideS, onAsk: () => showHelp() })
  : { arm() {}, stop() {} };
if (aide.button) $('.bar .kit').after(aide.button);
function clearHelp() { aide.stop(); }
function armHelp() { if (game.phase === 'beaute') aide.arm(); else aide.stop(); }
// le geste attendu : [outil, cible (x, y, w, h en % du client), élément, ou 'tape'] ; une chose utile maintenant, sans ordre imposé :
// dans le rayon 🧼 (ou sans envie à faire) un souci restant, sinon l'envie, une idée, le miroir (attenduBeaute, beaute.js)
function attendu() {
  const s = attenduSoin(), envie = game.envie && game.envie.some(it => !envieOk(it));
  return s && (game.tab === 'proprete' || !envie) ? s : attenduBeaute();
}
function attenduSoin() {
  const c = C();
  // le soin commencé d'abord (il garde sa progression), sinon le premier restant
  const enCours = restants().find(s => s === 'dents' ? game.dents.prog || game.pate : s === 'cheveux' ? game.cheveux.mouille || game.cheveux.noeuds.some(k => k.fait)
    : s === 'visage' ? game.visage.taches.some(t => t.fait) : game.barbe.meches.some(m => m.fait));
  for (const s of enCours ? [enCours] : restants()) {
    if (game.faits.has(s)) continue;
    if (s === 'dents') {
      const D = game.dents, [x, y, w, h] = c.dents;
      if (D.mousse) { const b = boucheBox(); return ['verre', [b[0], b[1], b[2] * 1.4, b[3] * 1.4]]; }
      return game.pate ? ['brosse', [x, y, w * 1.4, h * 2.4]] : ['brosse', toolEl('tube')];
    }
    if (s === 'cheveux') {
      const H = game.cheveux, z = c.cheveux.zone;
      if (!H.mouille) return ['spray', [z[0], z[1], z[2] * 1.6, z[3] * 1.6]];
      const k = H.noeuds.find(k => !k.fait); return ['peigne', [k.x, k.y + 4, 14, 22 * c.ar]];
    }
    if (s === 'visage') { const t = game.visage.taches.find(t => !t.fait); return ['gant', [t.x, t.y, t.w * 1.6, t.w * 1.6 * c.ar]]; }
    if (s === 'barbe') {
      const B = game.barbe, z = c.barbe.zone;
      if (!B.coupee) { const m = B.meches.find(m => !m.fait); return ['ciseaux', [m.x, m.y, 12, 12 * c.ar]]; }
      return ['peigne', [z[0], z[1], z[2] * 2, z[3] * 2]];
    }
  }
  return null;
}
// une cible du voile, mesurée une fois par taille d'écran (et à chaque recalcul de mise en page du kit)
const still = get => { let k = '', v = null; return () => { const kk = innerWidth + 'x' + innerHeight + 'x' + (window.TheaKit && TheaKit.layouts ? TheaKit.layouts() : 0); if (kk !== k) { k = kk; v = get(); } return v; }; };
function showHelp() {
  if (game.phase !== 'beaute' || !window.TheaKit || !TheaKit.show) return;
  const a = attendu(); if (!a) return;
  const box = n => { const r = n.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  // l'outil est dans un autre rayon : on montre d'abord l'onglet (une tape)
  const r = rayonDe(a[0]);
  if (r && r !== game.tab) { const o = tabEl(r), b = still(() => box(o)); TheaKit.show({ on: [b], tap: b, pad: 1.5 }); return; }
  const t = a[0] === 'miroir' ? $('#miroir-btn') : toolEl(a[0]); if (!t) return;
  const tool = still(() => box(t));
  if (a[1] === 'tape') { TheaKit.show({ on: [tool], tap: tool, pad: 1.5 }); return; }
  const cible = typeof a[1] === 'string' ? toolEl(a[1]) : a[1];
  const spot = still(() => cible instanceof Element ? box(cible) : rectSpot(...cible));
  TheaKit.show({ on: [tool, spot], from: tool, to: spot, pad: 1.5 });
}
// une tape sur le client : il réagit (elle s'intéresse)
clientEl.addEventListener('pointerdown', () => { if (game.phase === 'beaute') { sound('pop'); bump(clientEl); } });

/* ====== Démarrage ====== */
function readHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  // #c=papa&s=barbe,dents (s=aucun : pas de soin) &e=coupe:banane,bijou:lunettes (e=aucune : pas d'envie)
  const e = h.get('e');
  game.forced = h.has('c') || h.has('s') || h.has('e') ? { c: h.get('c'), s: h.get('s') ? h.get('s').split(',') : null,
    e: e ? (e === 'aucune' ? [] : e.split(',').map(x => x.split(':'))) : null } : null;
}
['contextmenu', 'gesturestart', 'gesturechange', 'dblclick', 'selectstart', 'dragstart'].forEach(t =>
  document.addEventListener(t, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, { passive: false });
let wakeLock = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) { /* pas grave */ }
}
document.addEventListener('pointerdown', keepAwake);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
// images préchargées : pas de client blanc le temps du décodage quand le fauteuil pivote
Object.keys(CLIENTS).forEach(c => EXPR.forEach(e => { const i = new Image(); i.src = `art/${c}-${e}.webp`; }));
['brosse-pate', 'miroir', ...Object.values(ONGLETS).flatMap(o => o.outils).filter(t => !/^coupe-/.test(t))].forEach(t => { const i = new Image(); i.src = `art/${t}.webp`; });

if (window.TheaKit) TheaKit.dock($('.bar .kit'));
window.addEventListener('hashchange', () => { readHash(); game.visite = 0; startVisit(); });
readHash();
startVisit();
