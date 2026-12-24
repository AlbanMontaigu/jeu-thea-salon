// Captures du papa au barbier : node tools/homme-shot.js [dossier] [LxH,…] → mousse à moitié rasée, puis fini (gel, moustache frisée,
// joues qui brillent, chapeau, cravate, lunettes noires), envie dans la bande. Raccourcis (pas de gestes) : c'est pour regarder.
const path = require('path'), fs = require('fs');
const { start } = require('./serve');
const OUT = path.resolve(process.argv[2] || '/tmp/salon-genre'); fs.mkdirSync(OUT, { recursive: true });
const SIZES = (process.argv[3] || '1280x800,800x1280,390x844').split(',').map(s => s.split('x').map(Number));
(async () => {
  const s = await start(), errs = [];
  for (const [w, h] of SIZES) {
    const p = await s.browser.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(s.url + '#c=papa&s=aucun&e=rase,moustache,chapeau:chapeau'); await p.waitForFunction(() => game.phase === 'beaute');
    await p.evaluate(() => { gsap.globalTimeline.timeScale(20); ouvreRayon('barbier'); mousses().forEach((b, i) => { if (i % 7 < 5) montreMousse(b); }); game.look.savon = true; apresEtagere(); });
    await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, `${w}x${h}-papa-mousse.png`) });
    await p.evaluate(() => {
      const L = game.look, c = C();
      L.mousse.forEach(b => { if (b.on) { b.on = false; b.node.style.opacity = 0; } });
      gsap.set(L.gel, { opacity: 1 });
      c.moustache.forEach(([x, y], i) => { L.cire[i] = 1; L.pointes[i] = souci('pointe pointe-' + i, POINTE(c.poilFonce, c.poil), x, y, 9, 9 * c.ar * .75); });
      L.apres = [3, 3]; brille(0); brille(1);
      const [x, y] = chapeauPt('chapeau'); poseNode({ chapeau: true, k: 'chapeau', src: 'chapeau', x, y });
      poseNode({ k: 'cravate', src: 'cravate', x: c.cou[0], y: c.cou[1] - 3 }); poseNode({ k: 'lunettes-noires', src: 'lunettes-noires', x: c.lunettes[0], y: c.lunettes[1] });
      ouvreRayon('parures');
    });
    await p.waitForTimeout(800); await p.screenshot({ path: path.join(OUT, `${w}x${h}-papa-fini.png`) });
    await p.close();
  }
  await s.close(); console.log(errs.length ? 'ERREURS : ' + [...new Set(errs)].join(' | ') : 'sans erreur', '→', OUT);
})().catch(e => { console.error(e); process.exit(1); });
