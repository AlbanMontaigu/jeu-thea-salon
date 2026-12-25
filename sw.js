/* Mode hors ligne : garde tous les fichiers du jeu en cache.
   VERSION suit le numéro de build : écrite par jeux-thea/tools/build.py, jamais à la main. */
const VERSION = 'salon-20261225-1536-f3475a';
const FILES = [
  './', './index.html', './style.css', './content.js', './art.js', './gestes.js', './beaute.js', './guide.js', './choix.js', './game.js', './thea-kit.js',
  './vendor/gsap.min.js', './vendor/Draggable.min.js', './vendor/MotionPathPlugin.min.js', './vendor/howler.core.min.js',
  './vendor/confetti.browser.js', './sounds/bisou.wav', './sounds/blop.wav', './sounds/boing.wav', './sounds/brille.wav',
  './sounds/bulles.wav', './sounds/ding.wav', './sounds/envie.wav', './sounds/frotti.wav',
  './sounds/gloup.wav', './sounds/non.wav', './sounds/pop.wav', './sounds/pschitt.wav', './sounds/snip.wav',
  './sounds/souffle.wav', './sounds/toc.wav', './sounds/tombe.wav', './sounds/tourne.wav', './sounds/youpi.wav',
  './sounds/zip.wav', './art/barrette.webp', './art/bg-l.webp', './art/bg-p.webp', './art/boucle.webp', './art/boucles.webp',
  './art/brosse-pate.webp', './art/brosse.webp', './art/ciseaux.webp', './art/collier.webp', './art/coton.webp',
  './art/fille-teinture-base.webp',
  './art/fille-teinture-chignon.webp',
  './art/fille-teinture-couettes.webp',
  './art/fille-teinture-tresse.webp',
  './art/mamie-teinture-base.webp',
  './art/mamie-teinture-couettes.webp',
  './art/mamie-teinture-longs.webp',
  './art/mamie-teinture-tresse.webp',
  './art/ours-teinture-base.webp',
  './art/ours-teinture-couettes.webp',
  './art/ours-teinture-frange.webp',
  './art/ours-teinture-houppette.webp',
  './art/papa-teinture-banane.webp',
  './art/papa-teinture-base.webp',
  './art/papa-teinture-boucles.webp',
  './art/papa-teinture-pics.webp',
  './art/couronne.webp', './art/bac-teinture.webp', './art/pinceau-teinture.webp',
  './art/fer.webp', './art/fille-cheveux-base.webp', './art/fille-cheveux-chignon.webp', './art/fille-cheveux-couettes.webp',
  './art/fille-cheveux-tresse.webp', './art/fille-content-v.webp', './art/fille-content.webp', './art/fille-coupe-chignon.webp',
  './art/fille-coupe-couettes.webp', './art/fille-coupe-tresse.webp', './art/fille-grimace-v.webp', './art/fille-grimace.webp',
  './art/fille-ouvre-v.webp', './art/fille-ouvre.webp', './art/fille-ravi-v.webp', './art/fille-ravi.webp',
  './art/fille-v-base.webp', './art/fille-v-chignon.webp', './art/fille-v-couettes.webp', './art/fille-v-tresse.webp',
  './art/fleur.webp', './art/gant.webp', './art/gros-pinceau.webp', './art/levres-rose.webp', './art/levres-rouge.webp',
  './art/levres-violet.webp', './art/lunettes.webp', './art/mamie-cheveux-base.webp', './art/mamie-cheveux-couettes.webp',
  './art/mamie-cheveux-longs.webp', './art/mamie-cheveux-tresse.webp', './art/mamie-content-v.webp', './art/mamie-content.webp',
  './art/mamie-coupe-couettes.webp', './art/mamie-coupe-longs.webp', './art/mamie-coupe-tresse.webp',
  './art/mamie-grimace-v.webp', './art/mamie-grimace.webp', './art/mamie-ouvre-v.webp', './art/mamie-ouvre.webp',
  './art/mamie-ravi-v.webp', './art/mamie-ravi.webp', './art/mamie-v-base.webp', './art/mamie-v-couettes.webp',
  './art/fille-emmele.webp', './art/mamie-emmele.webp', './art/ours-emmele.webp', './art/mamie-v-longs.webp', './art/mamie-v-tresse.webp', './art/mascara.webp', './art/guide.webp', './art/guide-dort.webp', './art/guide-joie.webp', './art/noeud-rose.webp',
  './art/ours-cheveux-base.webp', './art/ours-cheveux-couettes.webp', './art/ours-cheveux-frange.webp',
  './art/ours-cheveux-houppette.webp', './art/ours-content-v.webp', './art/ours-content.webp', './art/ours-coupe-couettes.webp',
  './art/ours-coupe-frange.webp', './art/ours-coupe-houppette.webp', './art/ours-grimace-v.webp', './art/ours-grimace.webp',
  './art/ours-ouvre-v.webp', './art/ours-ouvre.webp', './art/ours-ravi-v.webp', './art/ours-ravi.webp', './art/ours-v-base.webp',
  './art/ours-v-couettes.webp', './art/ours-v-frange.webp', './art/ours-v-houppette.webp', './art/paillettes.webp',
  './art/palette.webp', './art/papa-cheveux-banane.webp', './art/papa-cheveux-base.webp', './art/papa-cheveux-boucles.webp',
  './art/papa-cheveux-pics.webp', './art/papa-content-v.webp', './art/papa-content.webp', './art/papa-coupe-banane.webp',
  './art/papa-coupe-boucles.webp', './art/papa-coupe-pics.webp', './art/papa-grimace-v.webp', './art/papa-grimace.webp',
  './art/papa-ouvre-v.webp', './art/papa-ouvre.webp', './art/papa-ravi-v.webp', './art/papa-ravi.webp',
  './art/papa-v-banane.webp', './art/papa-v-base.webp', './art/papa-v-boucles.webp', './art/papa-v-pics.webp',
  './art/papillon.webp', './art/peigne.webp', './art/pinceau.webp', './art/secheur.webp', './art/spray.webp',
  './art/tampon-coeur.webp', './art/tampon-etoile.webp', './art/tampon-papillon.webp', './art/tube.webp', './art/verre.webp',
  './art/apres.webp', './art/blaireau.webp', './art/bol.webp', './art/casquette.webp', './art/chapeau.webp', './art/cire.webp', './art/cravate.webp', './art/gel.webp', './art/lunettes-noires.webp', './art/rasoir.webp', './art/serviette.webp',
  './art/rayon-laver.webp', './art/rayon-coiffer.webp', './art/rayon-teinture.webp', './art/rayon-maquillage.webp', './art/rayon-barbier.webp', './art/rayon-parures.webp', './art/rayon-parures-h.webp', './art/rayon-tampons.webp',
  // maman
  './art/maman-cheveux-base.webp', './art/maman-cheveux-chignon.webp', './art/maman-cheveux-courte.webp', './art/maman-cheveux-tresse.webp', './art/maman-content-v.webp', './art/maman-content.webp', './art/maman-coupe-chignon.webp', './art/maman-coupe-courte.webp', './art/maman-coupe-tresse.webp', './art/maman-emmele.webp', './art/maman-grimace-v.webp', './art/maman-grimace.webp', './art/maman-ouvre-v.webp', './art/maman-ouvre.webp', './art/maman-ravi-v.webp', './art/maman-ravi.webp', './art/maman-teinture-base.webp', './art/maman-teinture-chignon.webp', './art/maman-teinture-courte.webp', './art/maman-teinture-tresse.webp', './art/maman-v-base.webp', './art/maman-v-chignon.webp', './art/maman-v-courte.webp', './art/maman-v-tresse.webp',
  // garcon
  './art/garcon-cheveux-banane.webp', './art/garcon-cheveux-base.webp', './art/garcon-cheveux-boucles.webp', './art/garcon-cheveux-pics.webp', './art/garcon-content-v.webp', './art/garcon-content.webp', './art/garcon-coupe-banane.webp', './art/garcon-coupe-boucles.webp', './art/garcon-coupe-pics.webp', './art/garcon-emmele.webp', './art/garcon-grimace-v.webp', './art/garcon-grimace.webp', './art/garcon-ouvre-v.webp', './art/garcon-ouvre.webp', './art/garcon-ravi-v.webp', './art/garcon-ravi.webp', './art/garcon-teinture-banane.webp', './art/garcon-teinture-base.webp', './art/garcon-teinture-boucles.webp', './art/garcon-teinture-pics.webp', './art/garcon-v-banane.webp', './art/garcon-v-base.webp', './art/garcon-v-boucles.webp', './art/garcon-v-pics.webp',
  // papi
  './art/papi-cheveux-base.webp', './art/papi-cheveux-boucles.webp', './art/papi-cheveux-longs.webp', './art/papi-cheveux-raie.webp', './art/papi-content-v.webp', './art/papi-content.webp', './art/papi-coupe-boucles.webp', './art/papi-coupe-longs.webp', './art/papi-coupe-raie.webp', './art/papi-grimace-v.webp', './art/papi-grimace.webp', './art/papi-ouvre-v.webp', './art/papi-ouvre.webp', './art/papi-ravi-v.webp', './art/papi-ravi.webp', './art/papi-teinture-base.webp', './art/papi-teinture-boucles.webp', './art/papi-teinture-longs.webp', './art/papi-teinture-raie.webp', './art/papi-v-base.webp', './art/papi-v-boucles.webp', './art/papi-v-longs.webp', './art/papi-v-raie.webp',
  // lion
  './art/lion-cheveux-base.webp', './art/lion-cheveux-crete.webp', './art/lion-cheveux-lisse.webp', './art/lion-cheveux-nattes.webp', './art/lion-content-v.webp', './art/lion-content.webp', './art/lion-coupe-crete.webp', './art/lion-coupe-lisse.webp', './art/lion-coupe-nattes.webp', './art/lion-emmele.webp', './art/lion-grimace-v.webp', './art/lion-grimace.webp', './art/lion-ouvre-v.webp', './art/lion-ouvre.webp', './art/lion-ravi-v.webp', './art/lion-ravi.webp', './art/lion-teinture-base.webp', './art/lion-teinture-crete.webp', './art/lion-teinture-lisse.webp', './art/lion-teinture-nattes.webp', './art/lion-v-base.webp', './art/lion-v-crete.webp', './art/lion-v-lisse.webp', './art/lion-v-nattes.webp',
  // mamie2
  './art/mamie2-cheveux-base.webp', './art/mamie2-cheveux-boucles.webp', './art/mamie2-cheveux-chignon.webp', './art/mamie2-cheveux-tresse.webp', './art/mamie2-content-v.webp', './art/mamie2-content.webp', './art/mamie2-coupe-boucles.webp', './art/mamie2-coupe-chignon.webp', './art/mamie2-coupe-tresse.webp', './art/mamie2-emmele.webp', './art/mamie2-grimace-v.webp', './art/mamie2-grimace.webp', './art/mamie2-ouvre-v.webp', './art/mamie2-ouvre.webp', './art/mamie2-ravi-v.webp', './art/mamie2-ravi.webp', './art/mamie2-teinture-base.webp', './art/mamie2-teinture-boucles.webp', './art/mamie2-teinture-chignon.webp', './art/mamie2-teinture-tresse.webp', './art/mamie2-v-base.webp', './art/mamie2-v-boucles.webp', './art/mamie2-v-chignon.webp', './art/mamie2-v-tresse.webp',
  // maman2
  './art/maman2-cheveux-base.webp', './art/maman2-cheveux-boucles.webp', './art/maman2-cheveux-chignon.webp', './art/maman2-cheveux-tresse.webp', './art/maman2-content-v.webp', './art/maman2-content.webp', './art/maman2-coupe-boucles.webp', './art/maman2-coupe-chignon.webp', './art/maman2-coupe-tresse.webp', './art/maman2-emmele.webp', './art/maman2-grimace-v.webp', './art/maman2-grimace.webp', './art/maman2-ouvre-v.webp', './art/maman2-ouvre.webp', './art/maman2-ravi-v.webp', './art/maman2-ravi.webp', './art/maman2-teinture-base.webp', './art/maman2-teinture-boucles.webp', './art/maman2-teinture-chignon.webp', './art/maman2-teinture-tresse.webp', './art/maman2-v-base.webp', './art/maman2-v-boucles.webp', './art/maman2-v-chignon.webp', './art/maman2-v-tresse.webp',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // seulement les caches de CE jeu (« <jeu>-<build> ») : tous les jeux partagent l'origine thea.montaigu.org (14/12/2026)
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k.split('-')[0] === VERSION.split('-')[0]).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// D'abord le réseau (dernière version), sinon le cache (hors ligne). Seulement nos propres fichiers.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
