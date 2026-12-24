// Captures du guide (le chaton et sa bulle) : node tools/guide-shot.js [dossier] [LxH,…]
// - <taille>-objectifs.png : planche de la bande du haut pour chaque sorte d'objectif (4 soucis, puis chaque chose d'envie) ;
// - <taille>-soin.png (écran entier, un souci), -bravo.png (un objectif fait : le chaton se réjouit, la bulle change),
//   -fete.png (tout est fait), -suivant.png (le client suivant arrivé tout seul, son premier objectif).
// Raccourcis (pas de gestes) : c'est pour regarder ; les gestes sont dans play-check.js.
const path = require('path'), fs = require('fs');
const { start } = require('./serve');
const OUT = path.resolve(process.argv[2] || '/tmp/salon-guide'); fs.mkdirSync(OUT, { recursive: true });
const SIZES = (process.argv[3] || '1280x800,390x844').split(',').map(s => s.split('x').map(Number));
const SORTES = [['fille', 's=dents'], ['mamie', 's=cheveux'], ['ours', 's=visage'], ['papa', 's=barbe'],
  ['fille', 's=aucun&e=coupe:tresse,bijou:collier'], ['fille', 's=aucun&e=acc:fleur,bijou:collier'], ['fille', 's=aucun&e=rouge:rose,bijou:collier'],
  ['mamie', 's=aucun&e=fard:bleu,bijou:collier'], ['ours', 's=aucun&e=tampon:coeur,bijou:lunettes'], ['mamie', 's=aucun&e=bijou:boucles,tampon:coeur'],
  ['ours', 's=aucun&e=teinture:violet,bijou:lunettes'], ['papa', 's=aucun&e=chapeau:casquette,bijou:cravate'], ['papa', 's=aucun&e=rase,bijou:cravate'],
  ['papa', 's=aucun&e=moustache,bijou:cravate'], ['papa', 's=aucun&e=gel,bijou:cravate']];
(async () => {
  const s = await start(), errs = [];
  for (const [w, h] of SIZES) {
    const p = await s.browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const va = async (c, q) => { await p.goto('about:blank'); await p.goto(s.url + `#c=${c}&${q}&r=${Math.random()}`);
      await p.waitForFunction(() => game.phase === 'beaute' && guideEl.classList.contains('montre')); await p.waitForTimeout(700); };
    const bande = () => p.evaluate(() => { const r = $('.bar').getBoundingClientRect(); return { x: 0, y: 0, width: r.width, height: r.bottom }; });
    // la planche : une bande par sorte d'objectif
    const bandes = [];
    for (const [c, q] of SORTES) { await va(c, q); const f = path.join(OUT, `.b${bandes.length}.png`); await p.screenshot({ path: f, clip: await bande() }); bandes.push(f); }
    await p.evaluate(async fs => {
      const ims = await Promise.all(fs.map(src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; })));
      const cv = document.createElement('canvas'); cv.width = ims[0].width; cv.height = ims.reduce((a, i) => a + i.height, 0);
      let y = 0; for (const i of ims) { cv.getContext('2d').drawImage(i, 0, y); y += i.height; }
      window.__planche = cv.toDataURL('image/png');
    }, bandes.map(f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64')));
    fs.writeFileSync(path.join(OUT, `${w}x${h}-objectifs.png`), Buffer.from((await p.evaluate(() => window.__planche)).split(',')[1], 'base64'));
    bandes.forEach(f => fs.unlinkSync(f));
    // un souci, le bravo quand il est fait, la fête, le client suivant
    await va('fille', 's=visage&e=acc:fleur');
    await p.screenshot({ path: path.join(OUT, `${w}x${h}-soin.png`) });
    await p.evaluate(() => game.visage.taches.forEach(efface)); await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(OUT, `${w}x${h}-bravo.png`) });
    await p.waitForTimeout(900);
    await p.evaluate(() => { game.envie.forEach(it => { it.ok = true; }); guideMaj(); }); await p.waitForTimeout(700);
    await p.screenshot({ path: path.join(OUT, `${w}x${h}-fete.png`) });
    await p.waitForFunction(() => game.visite === 2 && game.phase === 'beaute' && guideEl.classList.contains('montre'), null, { timeout: 9000 }); await p.waitForTimeout(700);
    await p.screenshot({ path: path.join(OUT, `${w}x${h}-suivant.png`) });
    await p.close();
  }
  await s.close(); console.log(errs.length ? 'ERREURS : ' + [...new Set(errs)].join(' | ') : 'sans erreur', '→', OUT);
})().catch(e => { console.error(e); process.exit(1); });
