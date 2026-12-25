// Captures « client fini » (coiffure, maquillage, bijoux, envie ; une chose de l'envie reste à faire : pas de fête ni de client suivant) : node tools/beaute-shot.js [dossier] [LxH,…]
// Chaque client reçoit une coiffure, de la teinture, des boucles, un accessoire, du fard, du blush, du rouge, des cils, un tampon et des bijoux
// (posés par les fonctions du jeu, pas en gestes : ce sont des captures de relecture ; les gestes sont dans play-check.js).
const path = require('path'), fs = require('fs');
const { start } = require('./serve');
const OUT = path.resolve(process.argv[2] || '/tmp/salon-beaute'); fs.mkdirSync(OUT, { recursive: true });
const SIZES = (process.argv[3] || '1280x800,800x1280,390x844').split(',').map(s => s.split('x').map(Number));
(async () => {
  const s = await start(), errs = [];
  for (const [w, h] of SIZES) {
    const p = await s.browser.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(s.url + '#c=fille&s=aucun&e=aucune'); await p.waitForFunction(() => typeof CLIENTS !== 'undefined');
    // tous les clients (lus dans CLIENTS) en tablette paysage, les femmes ailleurs ; CLIENTS=maman,garcon pour en choisir
    const tous = await p.evaluate(() => Object.entries(CLIENTS).map(([k, c]) => [k, c.genre, c.coupes[1]]));
    const clients = tous.filter(([k, g]) => process.env.CLIENTS ? process.env.CLIENTS.split(',').includes(k) : w === 1280 || (g === 'femme' && k !== 'maman'));
    for (const [c, g, k1] of clients) {
      await p.goto(s.url + `#c=${c}&s=aucun&e=coupe:${k1},${{ femme: 'bijou:collier', homme: 'bijou:cravate', garcon: 'bijou:papillon', neutre: 'tampon:coeur' }[g]}&r=${Math.random()}`);
      await p.waitForFunction(() => game.phase === 'beaute'); await p.evaluate(() => { gsap.globalTimeline.timeScale(20); });
      await p.waitForTimeout(200);
      if (w === 1280 && c === 'fille') await p.screenshot({ path: path.join(OUT, `${w}x${h}-${c}-avant.png`) });
      await p.evaluate(() => {
        const c = C(), L = game.look;
        metCoupe(c.coupes[1]);
      });
      await p.waitForTimeout(400);
      await p.evaluate(() => {
        const c = C(), L = game.look;
        const v = c.visage, h = presCheveu(pc(v[0] - v[2] * .9, v[1] - v[3] * .6), R(30));
        if (h) teindre(h, 'rose');
        const h2 = presCheveu(pc(v[0] + v[2], v[1] - v[3] * .3), R(30)); if (h2) boucle(...cvPct(h2));
        if (proposes().includes('fleur')) poseNode({ acc: true, k: 'fleur', src: 'fleur', x: cvPct(presCheveu(pc(v[0] + v[2] * .6, v[1] - v[3] * 1.6), R(30)) || pc(60, 5))[0], y: cvPct(presCheveu(pc(v[0] + v[2] * .6, v[1] - v[3] * 1.6), R(30)) || pc(60, 5))[1] });
        if (c.genre === 'femme') c.paupieres.forEach(z => { const P = ellipseCv(z), q = pc(z[0], z[1]); for (let i = -3; i <= 3; i++) dabDans(P, { x: q.x + i * 2, y: q.y }, R(z[2] * .75), COULEURS.violet, .25); });
        if (c.genre === 'femme') c.joues.forEach(([x, y]) => { const P = ellipseCv([x, y, c.joueR * 1.25, c.joueR * 1.25 * c.ar]), q = pc(x, y); for (let i = 0; i < 6; i++) dabDans(P, q, R(c.joueR * .9), COULEURS.rose, .12); });
        if (c.genre === 'femme') { const P = levresCv(), [x, y, w] = c.levres, q = pc(x, y); for (let i = -4; i <= 4; i++) dabDans(P, { x: q.x + i * R(w) / 9, y: q.y }, R(w * .22), COULEURS.rouge, .42); }
        if (c.genre === 'femme') L.cils.forEach(n => gsap.set(n, { opacity: 1, scaleY: 1.2 }));
        tamponne(pc(c.joues[0][0] - 2, c.joues[0][1] + 3), 'etoile');
        ['lunettes', ...(c.genre === 'femme' ? ['boucles'] : [])].forEach(k => { const spots = k === 'lunettes' ? [c.lunettes] : c.oreilles; spots.forEach(([x, y]) => poseNode({ k, src: k === 'boucles' ? 'boucle' : k, x, y })); });
        ouvreRayon(rayonsVus().includes('maquillage') ? 'maquillage' : 'parures');
      });
      await p.waitForTimeout(500);
      await p.screenshot({ path: path.join(OUT, `${w}x${h}-${c}-fini.png`) });
    }
    await p.close();
  }
  await s.close(); console.log(errs.length ? 'ERREURS : ' + [...new Set(errs)].join(' | ') : 'sans erreur', '→', OUT);
})().catch(e => { console.error(e); process.exit(1); });
