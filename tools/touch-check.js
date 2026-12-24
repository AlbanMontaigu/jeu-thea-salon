// node tools/touch-check.js : doigt Chrome, y compris interruption par le système (et au dernier objectif : la fête vient quand même).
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
    await p.tap('.onglet[data-r="parures"]');
    await p.waitForTimeout(600);
    const [a, b] = await p.evaluate(() => [35, 65].map(x => cvEcran(presCheveu(pc(x, 15), R(35)))));
    const bow = '.outil[data-tool="noeud-rose"]';
    await drag(bow, a, true);
    await check('pose interrompue', '');
    await drag(bow, a);
    await check('ruban posé', 'noeud');
    await drag('#client .pose.acc', { x: 25, y: 350 }, true);
    await check('retrait interrompu', 'noeud');
    if (!(await poses()).length) await drag(bow, a);
    await drag('.outil[data-tool="fleur"]', b);
    await check('deux accessoires', 'noeud,fleur');
    await drag('#client .pose.acc:has(img[src$="noeud-rose.webp"])', b);
    await check('pas de pile après déplacement', 'noeud');
    await drag('#client .pose.acc:has(img[src$="noeud-rose.webp"])', { x: 25, y: 350 });
    await check('retrait volontaire', '');
    // Lâché sur le ventre : l'outil rentre dans sa case. Puis ruban et barrette du même côté : aucun n'efface l'autre.
    const au = (x, y) => p.evaluate(([x, y]) => pt(x, y), [x, y]);
    for (const [c, coupe] of [['ours', 'base'], ['mamie', 'couettes']]) {
      await p.evaluate(c => { location.hash = `c=${c}&s=aucun&e=aucune&r=${Math.random()}`; }, c);
      await p.waitForFunction(c => game.client === c && game.phase === 'beaute' && game.look.mask, c);
      await p.evaluate(k => metCoupe(k), coupe); await p.waitForTimeout(900);
      await p.tap('.onglet[data-r="parures"]'); await p.waitForTimeout(600);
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
    await p.tap('.onglet[data-r="coiffer"]');
    await p.waitForTimeout(500);
    await interrompre('fer', () => { game.look.ferD = .4; }, () => game.look.ferD === 0);
    await p.evaluate(() => { location.hash = 'c=fille&s=dents&e=aucune'; });
    await p.waitForFunction(() => game.phase === 'beaute' && game.dents && toolEl('brosse'));
    await p.waitForTimeout(500);
    await interrompre('brosse', () => { ouvre(true); }, () => !game.dents.ouvert);
    // le dernier objectif atteint sous le doigt, puis le geste coupé par le système : la fête attend, puis vient quand même, une fois
    await p.evaluate(() => { location.hash = 'c=fille&s=visage&e=aucune&r=3'; });
    await p.waitForFunction(() => game.phase === 'beaute' && game.visage && toolEl('gant'));
    await p.waitForTimeout(500);
    await p.evaluate(() => game.visage.taches.slice(1).forEach(efface));
    const [tq, tr] = await p.evaluate(() => { const t = game.visage.taches[0]; return [pt(t.x, t.y), pw(t.w) * .3]; });
    const tip = await p.evaluate(() => { const n = toolEl('gant'), r = n.getBoundingClientRect(), q = tipOf(n); return { x: r.left + r.width / 2, y: r.top + r.height / 2, dx: q.x - r.left - r.width / 2, dy: q.y - r.top - r.height / 2 }; });
    await touch('touchStart', { x: tip.x, y: tip.y });
    for (let i = 1; i <= 8; i++) await touch('touchMove', { x: tip.x + (tq.x - tip.dx - tip.x) * i / 8, y: tip.y + (tq.y - tip.dy - tip.y) * i / 8 });
    for (let i = 0; i < 16; i++) await touch('touchMove', { x: tq.x - tip.dx + (i % 2 ? tr : -tr), y: tq.y - tip.dy });
    await p.waitForTimeout(500);
    const tenu = await p.evaluate(() => ({ fait: game.faits.has('visage'), phase: game.phase, fetes: game.fetes || 0 }));
    console.log('dernier objectif sous le doigt', JSON.stringify(tenu));
    if (!tenu.fait || tenu.phase !== 'beaute' || tenu.fetes) errors.push('fin pendant le geste : ' + JSON.stringify(tenu));
    await touch('touchCancel');
    await p.waitForFunction(() => game.visite === 2 && game.phase === 'beaute', null, { timeout: 8000 }).catch(() => {});
    const apres = await p.evaluate(() => ({ visite: game.visite, fetes: game.fetes, phase: game.phase }));
    console.log('geste coupé par le système : client suivant', JSON.stringify(apres));
    if (apres.visite !== 2 || apres.fetes !== 1) errors.push('après le geste coupé : ' + JSON.stringify(apres));
    if (errors.length) throw Error(errors.join('; '));
    console.log('VERDICT: OK');
  } finally { await s.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
