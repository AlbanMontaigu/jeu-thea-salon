// node tools/touch-check.js : doigt Chrome, y compris interruption par le système.
const { start } = require('./serve');
(async () => {
  const s = await start();
  try {
    const p = await s.browser.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    const cdp = await p.context().newCDPSession(p);
    const touch = (type, q) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [q] : [] });
    const poses = () => p.evaluate(() => game.look.poses.map(o => o.k));
    const check = async (label, expected) => {
      const actual = (await poses()).join(',');
      console.log(label, actual || 'vide');
      if (actual !== expected) errors.push(`${label}: ${actual} au lieu de ${expected}`);
    };
    async function drag(sel, target, cancel = false) {
      const b = await p.locator(sel).boundingBox();
      const x = b.x + b.width / 2, y = b.y + b.height / 2;
      await touch('touchStart', { x, y });
      for (let i = 1; i <= 8; i++) await touch('touchMove', { x: x + (target.x - x) * i / 8, y: y + (target.y - y) * i / 8 });
      await p.waitForTimeout(100);
      await touch(cancel ? 'touchCancel' : 'touchEnd');
      await p.waitForTimeout(850);
    }
    await p.goto(s.url + '#c=fille&s=aucun&e=aucune');
    await p.waitForFunction(() => game.phase === 'beaute' && game.look.mask);
    await p.tap('.onglet[data-r="deco"]');
    await p.waitForTimeout(600);
    const [a, b] = await p.evaluate(() => [35, 65].map(x => cvEcran(presCheveu(pc(x, 15), R(35)))));
    const bow = '.outil[data-tool="noeud-rose"]';
    await drag(bow, a, true);
    await check('pose interrompue', '');
    await drag(bow, a);
    await check('ruban posé', 'noeud');
    await drag('.pose.acc', { x: 25, y: 350 }, true);
    await check('retrait interrompu', 'noeud');
    if (!(await poses()).length) await drag(bow, a);
    await drag('.outil[data-tool="fleur"]', b);
    await check('deux accessoires', 'noeud,fleur');
    await drag('.pose.acc:has(img[src$="noeud-rose.webp"])', b);
    await check('pas de pile après déplacement', 'noeud');
    await drag('.pose.acc:has(img[src$="noeud-rose.webp"])', { x: 25, y: 350 });
    await check('retrait volontaire', '');
    // Lâché sur le ventre : l'outil rentre dans sa case. Puis ruban et barrette du même côté : aucun n'efface l'autre.
    const au = (x, y) => p.evaluate(([x, y]) => pt(x, y), [x, y]);
    for (const [c, coupe] of [['ours', 'base'], ['mamie', 'couettes']]) {
      await p.evaluate(c => { location.hash = `c=${c}&s=aucun&e=aucune&r=${Math.random()}`; }, c);
      await p.waitForFunction(c => game.client === c && game.phase === 'beaute' && game.look.mask, c);
      await p.evaluate(k => metCoupe(k), coupe); await p.waitForTimeout(900);
      await p.tap('.onglet[data-r="deco"]'); await p.waitForTimeout(600);
      const [vx, vy, rx, ry] = await p.evaluate(() => C().visage);
      await drag('.outil[data-tool="fleur"]', await au(50, 83));
      await check(`${c} : fleur lâchée sur le ventre`, '');
      await drag(bow, await au(vx - rx * 1.1, vy - ry * 1.5));
      await drag('.outil[data-tool="barrette"]', await au(vx - rx * 1.3, vy + ry * .2));
      await check(`${c} : ruban et barrette`, 'noeud,barrette');
    }
    await p.evaluate(() => { location.hash = 'c=fille&s=aucun&e=aucune&r=2'; });
    await p.waitForFunction(() => game.client === 'fille' && game.phase === 'beaute' && game.look.mask);
    await p.waitForTimeout(500);
    // Isoler la fin du geste : état juste avant l'interruption, sans dépendre du débit de move.
    async function interrompre(tool, prepare, propre) {
      const b = await p.locator(`.outil[data-tool="${tool}"]`).boundingBox();
      await touch('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2 });
      await p.evaluate(prepare);
      await touch('touchCancel');
      await p.waitForTimeout(450);
      if (!await p.evaluate(propre)) errors.push(`${tool} : état résiduel après annulation`);
    }
    await p.tap('.onglet[data-r="coiffure"]');
    await p.waitForTimeout(500);
    await interrompre('fer', () => { game.look.ferD = .4; }, () => game.look.ferD === 0);
    await p.evaluate(() => { location.hash = 'c=fille&s=dents&e=aucune'; });
    await p.waitForFunction(() => game.phase === 'beaute' && game.dents && toolEl('brosse'));
    await p.waitForTimeout(500);
    await interrompre('brosse', () => { ouvre(true); }, () => !game.dents.ouvert);
    if (errors.length) throw Error(errors.join('; '));
    console.log('VERDICT: OK');
  } finally { await s.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
