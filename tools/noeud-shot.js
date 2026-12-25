// Captures des cheveux emmêlés : node tools/noeud-shot.js [dossier] [LxH,…] [clients] [--tous]
// Chaque client à cheveux : emmêlé, à moitié peigné, peigné (états posés par les fonctions du jeu ; les gestes sont dans play-check.js).
// --tous : tous les endroits possibles des nœuds à la fois (relecture des positions).
const path = require('path'), fs = require('fs');
const { start } = require('./serve');
const tous = process.argv.includes('--tous'), args = process.argv.slice(2).filter(a => a !== '--tous');
const OUT = path.resolve(args[0] || '/tmp/salon-noeuds'); fs.mkdirSync(OUT, { recursive: true });
const SIZES = (args[1] || '1280x800,390x844').split(',').map(s => s.split('x').map(Number));
(async () => {
  const s = await start(), errs = [];
  for (const [w, h] of SIZES) {
    const p = await s.browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(s.url + '#c=fille&s=aucun&e=aucune'); await p.waitForFunction(() => typeof CLIENTS !== 'undefined');
    const ids = args[2] ? args[2].split(',') : await p.evaluate(() => Object.keys(CLIENTS).filter(k => CLIENTS[k].soins.includes('cheveux')));
    for (const c of ids) {
      await p.goto("about:blank"); await p.goto(s.url + `#c=${c}&s=cheveux&e=bijou:lunettes&r=${Math.random()}`);
      await p.waitForFunction(c => game.client === c && game.phase === 'beaute', c); await p.evaluate(() => { gsap.globalTimeline.timeScale(20); }); await p.waitForTimeout(300);
      if (tous) { await p.evaluate(() => { window.espaces = pts => pts; SOINS.cheveux.noeuds = [99]; game.visite = 0; startVisit(); }); await p.waitForFunction(() => game.phase === 'beaute'); }
      await p.waitForTimeout(400);
      const clip = await p.evaluate(() => { const r = $('#client').getBoundingClientRect(), t = r.height * .2; return { x: r.left, y: Math.max(0, r.top - t), width: r.width, height: r.height * .75 + t }; });
      const shot = async n => { await p.screenshot({ path: path.join(OUT, `${w}x${h}-${c}-${n}.png`) }); await p.screenshot({ path: path.join(OUT, `${w}x${h}-${c}-${n}-zoom.png`), clip }); };
      await shot('emmele');
      await p.evaluate(() => game.cheveux.noeuds.forEach(k => { k.prog = .5; gsap.set(k.node, { opacity: 1 - .7 * k.prog }); }));
      await shot('moitie');
      await p.evaluate(() => game.cheveux.noeuds.forEach(defait)); await p.waitForTimeout(600);
      await shot('peigne');
    }
    await p.close();
  }
  await s.close(); console.log(errs.length ? 'ERREURS : ' + [...new Set(errs)].join(' | ') : 'sans erreur', '→', OUT);
})().catch(e => { console.error(e); process.exit(1); });
