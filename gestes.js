/* ====== Le salon : briques (raccourcis, portée d'une visite, effets, sons, glisser d'un outil) ======
   Pile (docs/FRAMEWORK.md § 2, 6) : GSAP (Draggable, timelines, delayedCall), Howler, canvas-confetti. */
gsap.registerPlugin(Draggable, MotionPathPlugin);
gsap.defaults({ overwrite: 'auto' });

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const VM = () => Math.min(innerWidth, innerHeight) / 100;
const vm = n => n * VM();
const fx = $('#fx'), sceneEl = $('#scene'), clientEl = $('#client'), etagereEl = $('#etagere');

/* ====== Portée d'une visite (gsap.context, FRAMEWORK § 6.8) : tout ce que la visite lance s'arrête au client suivant.
   Les outils de l'étagère n'y vivent jamais (un revert les renverrait là où leur geste a commencé, cf. potager). ====== */
const Scope = {
  ctx: gsap.context(() => {}),
  reset() { this.ctx.revert(); this.ctx = gsap.context(() => {}); fx.replaceChildren(); },
  run(fn) { let r; this.ctx.add(() => { r = fn(); }); return r; },
  bind(fn) {
    const c = this.ctx, scope = this;
    return function (...a) { if (c !== scope.ctx) return; let r; c.add(() => { r = fn.apply(this, a); }); return r; };
  },
};
const later = (s, fn) => Scope.run(() => gsap.delayedCall(s, Scope.bind(fn)));

/* ====== Effets ====== */
const bump = node => gsap.to(node, { keyframes: { rotation: [0, -6, 6, 0], scale: [1, 1.06, 1.06, 1] }, duration: .4 });
const squish = node => gsap.fromTo(node, { scaleX: 1.12, scaleY: .82 }, { scaleX: 1, scaleY: 1, duration: .5, ease: 'elastic.out(1, .4)' });
const jig = node => gsap.fromTo(node, { y: 0 }, { y: -vm(2.2), duration: .14, yoyo: true, repeat: 3, ease: 'power1.out' });
const SPARK_COLORS = ['#ffd23f', '#ff8fb1', '#7ed4ff', '#9be38a', '#ffb703'];
function burst(x, y, html, n = 8, size = 5, spread = 1) {
  Scope.run(() => {
    for (let i = 0; i < n; i++) {
      const s = el('div', 'spark', typeof html === 'function' ? html(i) : html); fx.appendChild(s);
      s.style.width = s.style.height = size + 'vmin';
      const a = (i / n) * Math.PI * 2 + rand(-.3, .3), d = rand(vm(6), vm(15)) * spread;
      gsap.fromTo(s, { x, y, xPercent: -50, yPercent: -50, scale: .6 },
        { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, scale: .25, rotation: rand(-90, 90), opacity: 0, duration: .9, ease: 'power2.out', onComplete: () => s.remove() });
    }
  });
}
const sparkle = (p, n = 8) => burst(p.x, p.y, () => STAR(pick(SPARK_COLORS)), n, 4);
const hearts = (p, n = 7) => burst(p.x, p.y, () => HEART(pick(['#ff5c93', '#ff8fb1', '#ff3d6e'])), n, 6, 1.4);
// petites particules qui partent dans une direction (brume du spray, gouttes)
function puff(p, html, n, dir, size = 3.5) {
  Scope.run(() => {
    for (let i = 0; i < n; i++) {
      const s = el('div', 'spark', html()); fx.appendChild(s);
      s.style.width = s.style.height = size + 'vmin';
      const a = dir + rand(-.5, .5), d = rand(vm(5), vm(12));
      gsap.fromTo(s, { x: p.x, y: p.y, xPercent: -50, yPercent: -50, scale: .5, opacity: .95 },
        { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, scale: 1.4, opacity: 0, duration: .7, ease: 'power2.out', onComplete: () => s.remove() });
    }
  });
}
function party() {
  if (typeof confetti !== 'function') return;
  const opts = { particleCount: 70, spread: 75, startVelocity: 50, disableForReducedMotion: true,
    colors: ['#ff5c93', '#ffd23f', '#2ec4b6', '#8e6bff', '#ff9f1c', '#6ad35a', '#4fb8ee'] };
  confetti({ ...opts, angle: 60, origin: { x: 0, y: .8 } });
  confetti({ ...opts, angle: 120, origin: { x: 1, y: .8 } });
}

/* ====== Sons (fabriqués par tools/make-sounds.py) : le jeu se comprend sans ====== */
const SND = {};
function sound(n) {
  try { if (!SND[n]) SND[n] = new Howl({ src: [`sounds/${n}.wav`], volume: .6 }); SND[n].play(); } catch (e) { /* sans son, tant pis */ }
}
let frottiT = 0;
const frotti = () => { const t = performance.now(); if (t - frottiT > 170) { frottiT = t; sound('frotti'); } };

/* ====== Repère du client : points en % de son image → écran ====== */
const cRect = () => clientEl.getBoundingClientRect();
function pt(x, y) { const r = cRect(); return { x: r.left + r.width * x / 100, y: r.top + r.height * y / 100 }; }
const pw = w => cRect().width * w / 100;
const near = (p, x, y, r, k = 1) => { const q = pt(x, y); return Math.hypot(p.x - q.x, p.y - q.y) <= pw(r) * k; };
// ellipse [cx, cy, rx, ry] (rx en % de la largeur, ry en % de la hauteur), agrandie k fois
function inEllipse(p, [cx, cy, rx, ry], k = 1) {
  const r = cRect(), q = pt(cx, cy);
  return ((p.x - q.x) / (r.width * rx / 100 * k)) ** 2 + ((p.y - q.y) / (r.height * ry / 100 * k)) ** 2 <= 1;
}
const boxOf = ([cx, cy, w, h]) => ({ cx, cy, rx: w / 2, ry: h / 2 });
const inBox = (p, box, k = 1) => { const b = boxOf(box); return inEllipse(p, [b.cx, b.cy, b.rx * 1.25, b.ry * 1.6], k); };
const overClient = p => { const r = cRect(); return p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom; };
const rectSpot = (x, y, w, h) => { const r = cRect(); return { x: r.left + r.width * (x - w / 2) / 100, y: r.top + r.height * (y - h / 2) / 100, w: r.width * w / 100, h: r.height * h / 100 }; };

/* ====== Prendre un outil de l'étagère : on le GLISSE (une tape ne le déplace pas : il sautille sur place).
   act = { move(n, p, dx, dy), end(n, p) } ; p = la pointe de l'outil (TIP), là où il agit.
   end renvoie 'keep' si l'outil part faire son geste (il revient tout seul ensuite), sinon il revient dans sa case. ====== */
const TIP = { brosse: [.13, .38], verre: [.5, .12], spray: [.28, .12], peigne: [.5, .82], gant: [.5, .45], ciseaux: [.5, .1],
  levres: [.5, .06], noeud: [.5, .5], tube: [.5, .1],
  secheur: [.04, .27], fer: [.07, .08], teinture: [.18, .18], pinceau: [.07, .07], gros: [.6, .2], mascara: [.13, .13], coton: [.5, .5],
  tampon: [.36, .62], paillettes: [.05, .1],
  blaireau: [.22, .2], rasoir: [.2, .22], serviette: [.5, .6], apres: [.5, .6], cire: [.5, .45], gel: [.5, .4] };
const kindOf = t => t === 'pinceau-teinture' ? 'teinture' : t.split('-')[0];
function tipOf(n) { const r = $('img', n).getBoundingClientRect(), f = TIP[kindOf(n.dataset.tool)] || [.5, .5]; return { x: r.left + r.width * f[0], y: r.top + r.height * f[1] }; }
// retour dans sa case ; un outil parti faire son geste tout seul ('keep') ne se reprend qu'une fois revenu
const home = n => gsap.to(n, { x: 0, y: 0, rotation: 0, scale: 1, duration: .35, ease: 'back.out(1.6)',
  onComplete: () => { const d = Draggable.get(n); if (d && !d.enabled()) d.enable(); } });
// Un geste interrompu par le système n'est pas un lâcher volontaire.
const gesteAnnule = e => e && (e.type === 'touchcancel' || e.type === 'pointercancel');
function toolDrag(n, act) {
  let last = null, moved = false;
  return Draggable.create(n, {
    type: 'x,y', zIndexBoost: true, minimumMovement: 3,
    onPress() { n.distanceBac = Infinity; last = null; moved = false; toolDrag.t = performance.now(); gsap.to(n, { scale: 1.12, duration: .12 }); },
    onDrag() {
      const p = tipOf(n);
      if (last) act.move(n, p, p.x - last.x, p.y - last.y);
      last = p; moved = true;
    },
    onRelease(e) {
      if (gesteAnnule(e)) {
        // Garder les soins acquis, sans valider la cible sous le doigt.
        if (n.dataset.tool === 'fer' && game.look) game.look.ferD = 0;
        if (n.dataset.tool === 'brosse' && playing() && game.dents?.ouvert && !game.dents.prog && !game.dents.mousse) ouvre(false);
        home(n); return;
      }
      if (!moved) { sound('pop'); home(n); jig($('img', n)); return; }
      if (act.end(n, last || tipOf(n)) !== 'keep') home(n); else this.disable();
    },
  })[0];
}
// envoie l'outil (déjà en main, décalé de x/y) pour que sa pointe arrive en q : renvoie les x/y de GSAP
function toward(n, q) { const p = tipOf(n); return { x: gsap.getProperty(n, 'x') + q.x - p.x, y: gsap.getProperty(n, 'y') + q.y - p.y }; }
