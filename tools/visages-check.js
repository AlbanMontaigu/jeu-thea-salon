// Vérifier que le jeu n'étire pas les expressions en changeant de coiffure.
const { start } = require('./serve');
(async () => {
  const s = await start();
  try {
    const p = await s.browser.newPage({ viewport: { width: 655, height: 1280 }, hasTouch: true });
    await p.goto(s.url + '#c=maman2&s=aucun&e=aucune');
    await p.waitForFunction(() => game.phase === 'beaute');
    const erreurs = await p.evaluate(async () => {
      const erreurs = [];
      for (const [id, c] of Object.entries(CLIENTS)) for (const e of EXPR) {
        const [base, face] = await Promise.all(['', '-v'].map(async suffix => {
          const im = new Image(); im.src = `art/${id}-${e}${suffix}.webp`; await im.decode(); return im;
        }));
        const w = base.width * c.visage[2] / 50, h = base.height * c.visage[3] / 50;
        if (Math.abs(face.width - w) > 2 || Math.abs(face.height - h) > 2)
          erreurs.push(`${id}/${e}: ${face.width}x${face.height} au lieu de ${Math.round(w)}x${Math.round(h)}`);
      }
      return erreurs;
    });
    await p.tap('.onglet[data-r="coiffer"]');
    for (const [i, k] of ['chignon', 'boucles', 'tresse'].entries()) {
      await p.tap(`.outil[data-tool="coupe-${i + 1}"]`);
      await p.waitForFunction(k => game.look.coupe === k && document.querySelector('.visage.on')?.dataset.e === 'ravi', k, { timeout: 4000 });
      await p.waitForTimeout(1000);
      if (process.argv[2]) await p.screenshot({path: `${process.argv[2]}-${k}.png`});
    }
    if (erreurs.length) throw Error(erreurs.join('\n'));
    console.log('Visages et trois coupes de maman2 : OK');
  } finally { await s.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
