// Captures pour relecture : node tools/shot.js [dossier] [LxH,…] → chaque client avec tous ses soucis, en tablette et téléphone
const path = require('path'), fs = require('fs');
const { start } = require('./serve');
const OUT = path.resolve(process.argv[2] || '/tmp/salon-captures'); fs.mkdirSync(OUT, { recursive: true });
const SIZES = (process.argv[3] || '1280x800,800x1280,390x844,844x390').split(',').map(s => s.split('x').map(Number));
(async () => {
  const s = await start(), errs = [];
  for (const [w, h] of SIZES) {
    const p = await s.browser.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(s.url + '#c=fille'); await p.evaluate(() => { gsap.globalTimeline.timeScale(20); });
    // chaque client (lu dans CLIENTS) avec tous ses soucis ; fille et papa d'abord
    const CASES = await p.evaluate(() => Object.keys(CLIENTS).sort((a, b) => ['fille', 'papa'].includes(b) - ['fille', 'papa'].includes(a)).map(k => [k, CLIENTS[k].soins.join(',')]));
    for (const [c, so] of (process.env.ALL || w === 1280 ? CASES : CASES.slice(0, 2))) {
      await p.evaluate(hh => { location.hash = hh; }, `c=${c}&s=${so}&r=${Math.random()}`);
      await p.waitForFunction(() => game.phase === 'beaute'); await p.waitForTimeout(300);
      await p.screenshot({ path: path.join(OUT, `${w}x${h}-${c}.png`) });
    }
    await p.close();
  }
  await s.close(); console.log(errs.length ? 'ERREURS : ' + [...new Set(errs)].join(' | ') : 'sans erreur', '→', OUT);
})().catch(e => { console.error(e); process.exit(1); });
