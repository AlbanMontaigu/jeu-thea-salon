/* ====== Le salon : choisir son client (Alban, 25/12/2026) ======
   Un bouton rond dans la bande du haut montre le visage du client actuel (art/<id>-v-base.webp) et un petit signe « changer »
   (deux flèches qui tournent). Une tape ouvre un panneau avec tous les visages (lus dans CLIENTS : un nouveau client y entre seul),
   le client actuel entouré. Taper un visage : ce client arrive tout de suite, par le chemin normal (startVisit : Scope, fauteuil,
   soucis et envie tirés comme d'habitude) et sort de l'ordre de passage. Taper le client actuel ou à côté : on ferme, rien ne change.
   Panneau ouvert : aucune fête ni client suivant ne part derrière lui (toutFini et leave attendent qu'il se ferme : choixOuvert).
   Seuls transform et opacity s'animent. Chargé après guide.js, avant game.js. */

const choixBtn = $('#choix'), choixVoile = $('#choix-voile'), choixGrille = $('.choix-grille', choixVoile);
let choixT = 0;   // moment de l'ouverture : une double tape sur le bouton ne referme pas aussitôt le panneau
const choixOuvert = () => !choixVoile.hidden;
// le visage du bouton suit le client en cours (appelé par startVisit)
function majChoix() {
  const i = $('.choix-tete', choixBtn), src = `art/${game.client}-v-base.webp`;
  if (!i.src.endsWith(src)) i.src = src;
}
function ouvreChoix() {
  if (choixOuvert()) return;
  choixT = performance.now(); clearHelp();
  const ids = Object.keys(CLIENTS), n = ids.length;
  // paysage : 2 rangées ; portrait : 2 colonnes (3 au-delà de 8 clients) — la CSS choisit selon l'orientation, même après rotation
  const cp = n > 8 ? 3 : 2;
  choixVoile.style.setProperty('--cl', Math.ceil(n / 2)); choixVoile.style.setProperty('--rl', Math.min(2, n));
  choixVoile.style.setProperty('--cp', cp); choixVoile.style.setProperty('--rp', Math.ceil(n / cp));
  choixGrille.replaceChildren(...ids.map(id => {
    const b = el('button', 'choix-case' + (id === game.client ? ' on' : ''), `<img src="art/${id}-v-base.webp" alt="" draggable="false">`);
    b.type = 'button'; b.dataset.c = id; b.setAttribute('aria-label', id);
    b.addEventListener('pointerdown', e => { e.stopPropagation(); choisit(id); });
    return b;
  }));
  choixVoile.hidden = false;
  gsap.killTweensOf([choixVoile, ...$$('.choix-case', choixGrille)]);
  gsap.fromTo(choixVoile, { opacity: 0 }, { opacity: 1, duration: .2 });
  gsap.fromTo($$('.choix-case', choixGrille), { scale: .5, opacity: 0 }, { scale: 1, opacity: 1, duration: .3, stagger: .03, ease: 'back.out(2)' });
  sound('pop'); squish(choixBtn);
}
function fermeChoix() {
  if (!choixOuvert()) return;
  choixVoile.hidden = true; gsap.killTweensOf([choixVoile, ...$$('.choix-case', choixGrille)]);
  armHelp();
}
function choisit(id) {
  if (!choixOuvert()) return;   // double tape sur un visage : une seule arrivée
  if (id === game.client) { sound('pop'); fermeChoix(); return; }
  fermeChoix();
  game.ordre = game.ordre.filter(c => c !== id);   // il ne reviendra pas juste après
  game.prochain = id; startVisit();
}
choixBtn.addEventListener('pointerdown', () => ouvreChoix());
// une tape à côté des visages : on ferme, la partie continue telle quelle
choixVoile.addEventListener('pointerdown', e => { if (performance.now() - choixT > 400) fermeChoix(); e.stopPropagation(); });
