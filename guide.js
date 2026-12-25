/* ====== Le salon : le guide (un chaton coiffeur, dans la bande du haut) et les objectifs de la visite ======
   Sa bulle montre UN objectif à la fois, en images (Alban, 24/12/2026) : le souci à arranger (une loupe sur le client tel qu'il est)
   et son outil, ou une chose de l'envie. Les objectifs : les soucis restants (game.liste), puis l'envie (game.envie), 2 à 4 par client.
   Ordre libre (19/12/2026) : tout reste ouvert, un objectif fait en avance est compté et sauté. Fait → petit bravo, objectif suivant.
   Tous faits → le client est ravi, le chaton fait la fête, confettis, et le client suivant arrive tout seul (SETTINGS.suite s) ;
   si l'enfant tient encore un outil, on attend qu'elle lâche (au plus SETTINGS.attente s : un geste coupé ne bloque jamais).
   Chargé après beaute.js, avant game.js. */

const guideEl = $('#guide'), gObjEl = $('.g-obj', guideEl);
// les objectifs : ['soin', 'dents'] … puis ['envie', [genre, valeur]] (l'objet de game.envie : it.ok une fois fait)
const objectifs = () => [...game.liste.map(s => ['soin', s]), ...(game.envie || []).map(it => ['envie', it])];
const objFait = ([k, v]) => k === 'soin' ? game.faits.has(v) : !!v.ok;
const objCourant = () => objectifs().find(o => !objFait(o)) || null;
const objCle = o => o ? o[0] + ':' + (o[0] === 'soin' ? o[1] : o[1].join(':')) : '';
// l'étape d'un soin dont l'outil change (dents : brosse puis verre ; barbe : ciseaux puis peigne) : la bulle suit, sans bravo
const etape = o => !o || o[0] !== 'soin' ? '' : o[1] === 'dents' ? (game.dents.mousse ? 'verre' : 'brosse') : o[1] === 'barbe' ? (game.barbe.coupee ? 'peigne' : 'ciseaux') : '';

/* ====== La bulle : ce qu'on voit d'un objectif ====== */
// une loupe ronde sur le client tel qu'il est maintenant (copie de ses calques : coiffure, saleté, maquillage), centrée sur (x, y)
// en % de son image ; d : largeur de la loupe en % de la largeur du client
function loupe(x, y, d) {
  const c = C(), Z = 100 / d, l = el('div', 'item loupe'), k = el('div', 'client');
  k.append(...[...clientEl.children].filter(n => n.classList.contains('on') || n.classList.contains('gel') || n.tagName === 'CANVAS'
    || (n.classList.contains('souci') && !n.hidden)).map(n => { const m = n.cloneNode(true); if (n.tagName === 'CANVAS') m.getContext('2d').drawImage(n, 0, 0); return m; }));
  Object.assign(k.style, { width: Z * 100 + '%', height: Z * 100 / c.ar + '%', left: (50 - x * Z) + '%', top: (50 - y * Z / c.ar) + '%' });
  l.appendChild(k); return l;
}
const icone = (src, cls = '') => el('div', 'item ' + cls, `<img src="art/${src}.webp" alt="">`);
function bulleSoin(s) {
  const c = C();
  if (s === 'dents') { const [x, y, w] = game.dents.mousse ? boucheBox() : c.dents; return [loupe(x, y - 1, w * 1.9), icone(game.dents.mousse ? 'verre' : 'brosse', 'outil-g')]; }
  // un nœud, vu avec un peu de la tête (la loupe glisse vers le milieu des cheveux) ; une tache avec un peu du visage autour
  if (s === 'cheveux') { const k = game.cheveux.noeuds.find(k => !k.fait) || game.cheveux.noeuds[0], z = c.cheveux.zone;
    return [loupe(k.x + (z[0] - k.x) * .3, k.y + (z[1] - k.y) * .3 + 3, c.cheveux.taille * 2.1), icone('peigne', 'outil-g')]; }
  if (s === 'visage') { const t = game.visage.taches.find(t => !t.fait) || game.visage.taches[0]; return [loupe(t.x, t.y, t.w * 3.3), icone('gant', 'outil-g')]; }
  const B = game.barbe, m = B.meches.find(m => !m.fait), z = c.barbe.zone;   // une mèche qui dépasse, puis la barbe à peigner
  return m ? [loupe(m.x + (50 - m.x) * .25, m.y - 5, 32), icone('ciseaux', 'outil-g')] : [loupe(z[0], z[1], z[2] * 2.6), icone('peigne', 'outil-g')];
}
function bulleDe(o) {
  if (o[0] === 'soin') return bulleSoin(o[1]);
  const it = o[1], d = el('div', 'item' + (it[0] === 'coupe' ? ' vign' : ''), iconeEnvie(it));
  if (it[0] === 'teinture') return [d, icone('pinceau-teinture', 'outil-g')];
  return it[0] === 'fard' ? [d, icone('pinceau', 'outil-g')] : [d];
}

/* ====== Le chaton : il cligne (animation CSS), se réjouit, dit doucement « non » ====== */
const chatEl = $('.g-chat', guideEl);
function guideJoie(s = 1.1) {
  guideEl.classList.add('joie');
  gsap.fromTo(chatEl, { y: 0 }, { keyframes: { y: [0, -vm(1.6), 0, -vm(.8), 0] }, duration: .6, ease: 'power1.inOut' });
  gsap.delayedCall(s, () => { if (game.phase !== 'fin') guideEl.classList.remove('joie'); });
}
function guideNon() {
  gsap.fromTo(chatEl, { rotation: 0 }, { keyframes: { rotation: [0, -7, 7, -5, 5, 0] }, duration: .6, transformOrigin: '50% 90%' });
}

/* ====== L'objectif affiché ====== */
// arrivée du client : la bulle sort du chaton avec le premier objectif
function guideArrive() {
  guideEl.classList.remove('joie', 'fete'); guideEl.dataset.k = guideEl.dataset.v = '';
  guideMaj(false);
}
function guideCache() { guideEl.classList.remove('montre'); guideEl.dataset.k = guideEl.dataset.v = ''; }
// l'objectif courant a changé (fait, ou fait en avance puis sauté) : bravo, puis le suivant ; plus rien → la fête
function guideMaj(bravo = true) {
  if (!playing()) return;
  const o = objCourant(), k = objCle(o), v = k + '/' + etape(o);
  if (!o) { guideCache(); if (objectifs().length) toutFini(); return; }   // aucun objectif (liens de test s=aucun&e=aucune) : on joue librement
  if (v === guideEl.dataset.v) return;
  gsap.killTweensOf(gObjEl);   // le passage précédent, s'il n'est pas fini, effacerait la nouvelle bulle
  const avant = guideEl.dataset.k; guideEl.dataset.k = k; guideEl.dataset.v = v;
  if (avant === k) bravo = false;   // même objectif, autre étape : seulement l'outil change
  const montre = () => {
    if (guideEl.dataset.v !== v || !playing()) return;
    gObjEl.replaceChildren(...bulleDe(o)); guideEl.classList.add('montre');
    gsap.fromTo(gObjEl, { scale: .3, opacity: 0 }, { scale: 1, opacity: 1, duration: .4, ease: 'back.out(2)', transformOrigin: '100% 50%' });
    sound('ding');
  };
  if (avant && bravo) {   // petit bravo : le chaton se réjouit, une étoile sur la bulle, elle se vide puis montre le suivant
    guideJoie(); sound('brille'); sparkle(centre(gObjEl), 8);
    gsap.to(gObjEl, { scale: .2, opacity: 0, duration: .3, delay: .35, ease: 'power2.in', onComplete: montre });
  } else montre();
}
const centre = n => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
// un outil est-il tenu (étagère ou accessoire posé) ?
const enGeste = () => [...$$('.outil', etagereEl), ...$$('.pose', clientEl)].some(n => { const d = Draggable.get(n); return d && d.isPressed; });

/* ====== Tous les objectifs faits : bravo, et le client suivant (une seule fois, sans tape) ====== */
function toutFini() {
  if (game.phase !== 'beaute') return;
  game.attente = game.attente || performance.now();
  if (choixOuvert()) { later(.2, toutFini); return; }   // pas de fête derrière le panneau du choix du client
  // elle tient encore un outil : on attend qu'elle lâche (au plus SETTINGS.attente s)
  if (enGeste() && performance.now() - game.attente < SETTINGS.attente * 1000) { later(.2, toutFini); return; }
  game.phase = 'fin'; game.attente = 0; clearHelp(); setFace('ravi');
  game.fetes = (game.fetes || 0) + 1; game.dernier = { client: game.client, faits: [...game.faits], envie: (game.envie || []).map(String) };   // (tests)
  guideEl.classList.add('joie', 'fete');
  gObjEl.replaceChildren(el('div', 'item bravo', STAR('#ffd23f'))); guideEl.classList.add('montre');
  gsap.killTweensOf(gObjEl); gsap.set(gObjEl, { opacity: 1 });   // idem : l'étoile reste visible
  gsap.fromTo(gObjEl, { scale: .3 }, { scale: 1, duration: .5, ease: 'back.out(3)', transformOrigin: '100% 50%' });
  const v = C().visage, tete = pt(v[0], v[1] - v[3]);
  sound('envie'); party(); hearts(tete, 14); sparkle(centre(gObjEl), 12);
  Scope.run(() => gsap.timeline({ onComplete: Scope.bind(leave) })
    .to(clientEl, { keyframes: { rotation: [0, -4, 4, -4, 4, 0], y: [0, -vm(3), 0, -vm(3), 0, 0] }, duration: 1.4, ease: 'power1.inOut', transformOrigin: '50% 100%' })
    .to(chatEl, { keyframes: { y: [0, -vm(2), 0, -vm(2), 0], rotation: [0, -6, 6, 0, 0] }, duration: 1.2, ease: 'power1.inOut' }, 0)
    .add(() => { sound('youpi'); party(); sparkle(pt(v[0], v[1] - v[3] * 1.5), 14); }, .9)
    .to({}, { duration: Math.max(.1, SETTINGS.suite - 1.4) }));
}

/* ====== Une image dont un objectif dépend ne charge pas : l'objectif est retiré proprement (jamais de nœud invisible) ====== */
const IMG_KO = new Set();
// suivre une image : ko() si elle ne charge pas, déjà en erreur ou plus tard (decode() échoue ; complete ne suffit pas :
// Chrome le dit vrai sur une image qui vient d'être créée)
function surErreur(img, ko) {
  img.decode().catch(() => { if (img.complete && !img.naturalWidth) { IMG_KO.add(img.src); ko(); } });
}
const imgKo = src => IMG_KO.has(new URL(src, location.href).href);
// les cheveux emmêlés (art/<id>-emmele.webp) : nœuds retirés, le soin n'est plus un objectif
function sansCheveux() {
  const H = game.cheveux; if (!H) return;
  H.noeuds.forEach(k => k.node.remove()); H.node.remove();
  game.cheveux = null; game.liste = game.liste.filter(s => s !== 'cheveux'); game.faits.delete('cheveux');
  majRayons();
  assureObjectif(); setFace(); guideMaj(false);
}
// le masque des cheveux (art/<id>-cheveux-<coupe>.webp) : sans lui, ni accessoire, ni teinture, ni gel ne prennent
const SUR_MASQUE = ['acc', 'teinture', 'gel'];
function sansTeinture() {
  if (!game.envie?.some(it => it[0] === 'teinture' && !it.ok)) return;
  game.envie = game.envie.filter(it => it.ok || it[0] !== 'teinture');
  assureObjectif(); guideMaj(false);
}
function sansMasque() {
  if (!game.envie) return;
  game.envie = game.envie.filter(it => it.ok || !SUR_MASQUE.includes(it[0]));
  assureObjectif(); guideMaj(false);
}
// il reste toujours au moins un objectif (sauf les liens de test sans objectif) : sinon une envie de plus
function assureObjectif() {
  if (game.sansObjectif || objectifs().length) return;
  const e = choses(1); game.envie = e.length ? e : null;
}
