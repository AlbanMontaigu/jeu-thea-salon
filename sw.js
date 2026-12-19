/* Mode hors ligne : garde tous les fichiers du jeu en cache.
   VERSION suit le numéro de build : écrite par jeux-thea/tools/build.py, jamais à la main. */
const VERSION = 'salon-20261219-1031-8eed5e';
const FILES = [
  './', './index.html', './style.css', './content.js', './art.js', './gestes.js', './game.js', './thea-kit.js',
  './vendor/gsap.min.js', './vendor/Draggable.min.js', './vendor/MotionPathPlugin.min.js', './vendor/howler.core.min.js',
  './vendor/confetti.browser.js', './sounds/bisou.wav', './sounds/blop.wav', './sounds/brille.wav', './sounds/bulles.wav',
  './sounds/ding.wav', './sounds/frotti.wav', './sounds/gloup.wav', './sounds/non.wav', './sounds/pop.wav',
  './sounds/pschitt.wav', './sounds/snip.wav', './sounds/tombe.wav', './sounds/tourne.wav', './sounds/youpi.wav',
  './sounds/zip.wav', './art/bg-l.webp', './art/bg-p.webp', './art/blush.webp', './art/brosse-pate.webp', './art/brosse.webp',
  './art/ciseaux.webp', './art/fille-content.webp', './art/fille-grimace.webp', './art/fille-ravi.webp', './art/gant.webp',
  './art/levres-rose.webp', './art/levres-rouge.webp', './art/levres-violet.webp', './art/mamie-content.webp',
  './art/mamie-grimace.webp', './art/mamie-ravi.webp', './art/miroir.webp', './art/noeud-rose.webp', './art/noeud-rouge.webp',
  './art/noeud-violet.webp', './art/ours-content.webp', './art/ours-grimace.webp', './art/ours-ravi.webp',
  './art/papa-content.webp', './art/papa-grimace.webp', './art/papa-ravi.webp', './art/peigne.webp', './art/spray.webp',
  './art/tube.webp', './art/verre.webp', './art/fille-ouvre.webp', './art/papa-ouvre.webp', './art/mamie-ouvre.webp', './art/ours-ouvre.webp', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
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
