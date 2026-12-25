// Captures des accessoires de cheveux : node tools/acc-shot.js [dossier] [LxH] [clients]
// Les clients qui ont les accessoires de cheveux (lus dans CLIENTS / ONGLETS ; ou ceux donnés en 3e argument : maman,fille) : chaque coiffure, avec le nœud, la barrette, la fleur et la couronne posés comme un doigt les poserait
// (lâchés au-dessus, à gauche, à droite et plus bas sur la tête ; posés par poseAcc, sans geste : les gestes sont dans play-check.js).
const path = require('path'), fs = require('fs');
const { start } = require('./serve');
const OUT = path.resolve(process.argv[2] || '/tmp/salon-acc'); fs.mkdirSync(OUT, { recursive: true });
const [W, H] = (process.argv[3] || '1280x800').split('x').map(Number);
(async () => {
  const s = await start(), errs = [];
  const p = await s.browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(s.url + '#c=fille&s=aucun&e=aucune'); await p.waitForFunction(() => typeof CLIENTS !== 'undefined');
  const ids = process.argv[4] ? process.argv[4].split(',') : await p.evaluate(() => Object.keys(CLIENTS).filter(k => (ONGLETS.parures.outils[CLIENTS[k].genre] || []).includes('fleur')));
  for (const c of ids) {
    await p.goto("about:blank"); await p.goto(s.url + `#c=${c}&s=aucun&e=aucune&r=${Math.random()}`);
    await p.waitForFunction(c => game.client === c && game.phase === 'beaute', c); await p.evaluate(() => { gsap.globalTimeline.timeScale(20); }); await p.waitForTimeout(300);
    for (const k of await p.evaluate(() => C().coupes)) {
      await p.evaluate(k => metCoupe(k), k); await p.waitForTimeout(500);
      await p.evaluate(async () => {
        const c = C(), v = c.visage, L = game.look;
        L.poses.forEach(o => o.node.remove()); L.poses = [];
        // lâchés : au sommet, en haut à gauche, sur le côté droit, plus bas à gauche
        const lache = [['couronne', v[0], v[1] - v[3] * 2.4], ['noeud-rose', v[0] - v[2] * 1.1, v[1] - v[3] * 1.5],
          ['fleur', v[0] + v[2] * 1.25, v[1] - v[3] * .6], ['barrette', v[0] - v[2] * 1.3, v[1] + v[3] * .2]];
        for (const [t, x, y] of lache) {
          const n = document.createElement('div'); n.dataset.tool = t; n.innerHTML = '<img>'; document.body.appendChild(n);   // un outil fictif : poseAcc ne lit que son nom
          const r = clientEl.getBoundingClientRect(), q = { x: r.left + x / 100 * r.width, y: r.top + y / 100 * r.height };
          window.home = () => {}; poseAcc(n, q); await new Promise(r => setTimeout(r, 250));   // l'un après l'autre, comme un doigt
        }
      });
      await p.waitForTimeout(600);
      const clip = await p.evaluate(() => { const r = clientEl.getBoundingClientRect(), t = r.height * .2; return { x: r.left - r.width * .1, y: Math.max(0, r.top - t), width: r.width * 1.2, height: r.height * .7 + t }; });
      console.log(c, k, await p.evaluate(() => game.look.poses.map(o => `${o.k} ${o.x.toFixed(0)},${o.y.toFixed(0)}`).join(' | ')));
      await p.screenshot({ path: path.join(OUT, `${W}x${H}-${c}-${k}.png`), clip });
    }
  }
  await s.close(); console.log(errs.length ? 'ERREURS : ' + [...new Set(errs)].join(' | ') : 'sans erreur', '→', OUT);
})().catch(e => { console.error(e); process.exit(1); });
