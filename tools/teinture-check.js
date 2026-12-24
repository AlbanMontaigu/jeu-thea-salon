// node tools/teinture-check.js [dossier de captures existant]
const { start } = require('./serve');
const assert = require('node:assert/strict');
(async () => {
  const s = await start();
  try {
    for (const [width, height] of [[390, 844], [1280, 800]]) {
      const p = await s.browser.newPage({ viewport: { width, height }, hasTouch: true, serviceWorkers: 'block' });
      const cdp = await p.context().newCDPSession(p), errors = [];
      p.on('pageerror', e => errors.push(e.message));
      const shot = async k => { if (process.argv[2]) await p.screenshot({ path: `${process.argv[2]}/${width}-${k}.png` }); };
      const go = async id => {
        await p.goto(s.url + `?test=${Date.now()}#c=${id}&s=aucun&e=teinture:rose,bijou:lunettes`);
        await p.waitForFunction(id => game.client === id && game.phase === 'beaute' && !!game.look.mask, id);
        assert.equal(await p.evaluate(() => game.tab), 'teinture'); await p.waitForTimeout(600);
      };
      const drag = async (pts, cancel = false) => {
        const g = await p.evaluate(() => {
          const n = toolEl('pinceau-teinture'), b = n.getBoundingClientRect(), q = tipOf(n);
          const x = b.left + b.width / 2, y = b.top + b.height / 2;
          return { x, y, dx: (x - q.x) * 1.12, dy: (y - q.y) * 1.12 };
        });
        const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
        await touch('touchStart', [{ x: g.x, y: g.y }]); await p.waitForTimeout(160);
        for (const q of pts) { await touch('touchMove', [{ x: q.x + g.dx, y: q.y + g.dy }]); await p.waitForTimeout(40); }
        await touch(cancel ? 'touchCancel' : 'touchEnd', []); await p.waitForTimeout(450);
      };
      await go('fille'); await shot('avant');
      assert.deepEqual(await p.evaluate(() => attendu()), ['pinceau-teinture', 'bac-teinture', 'rose']);
      const hair = await p.evaluate(() => [34, 36, 38, 40, 42].map(x => cvEcran(pc(x, 6))));
      await drag(hair); assert.equal(await p.evaluate(() => !!game.look.meches), false);
      for (const col of ['bleu', 'violet', 'or', 'rose']) {
        const q = await p.evaluate(c => centreBac(c), col);
        await drag([{ x: q.x - 4, y: q.y }, q]);
        assert.equal(await p.evaluate(() => game.look.couleur.teinture), col);
      }
      await drag(hair, true); await shot('apres');
      assert.equal(await p.evaluate(() => !!game.envie[0].ok), true);
      console.log(width, 'tactile : sec, 4 couleurs, teinture acquise avant interruption');
      if (width === 1280) for (const id of ['fille', 'mamie', 'ours', 'papa']) {
        await go(id);
        for (const k of await p.evaluate(() => C().coupes)) {
          if (k !== 'base') await p.evaluate(k => metCoupe(k), k);
          await p.waitForFunction(() => game.look.mask && (game.look.coupe === 'base' || game.look.coupeImg.naturalWidth));
          const result = await p.evaluate(() => {
            const L = game.look, { width: w, height: h, data } = L.mask;
            const ctx = L.cvTeinture.getContext('2d');
            if (ctx.getImageData(0, 0, w, h).data.some(Boolean)) throw Error('coupe non effacée');
            prepareTeinture(L);
            for (const g of Object.values(L.meches.groupes)) {
              const i = g.pixels[0].j / 4;
              teindre({ x: i % w, y: Math.floor(i / w) }, 'rose');
            }
            const a = ctx.getImageData(0, 0, w, h).data, tons = new Set(); let n = 0;
            for (let j = 3; j < a.length; j += 4) if (a[j]) {
              if (a[j] > data[j]) throw Error('débordement');
              n++; tons.add(a[j - 2]);
            }
            return [n, tons.size];
          });
          await p.waitForTimeout(650); await shot(id + '-' + k);
          console.log(id, k, ...result); assert(result[0] > 100 && result[1] > 20);
        }
      }
      await p.route('**/bac-teinture.webp', route => route.abort());
      await p.goto(s.url + '?panne#c=fille&s=aucun&e=teinture:or,bijou:lunettes');
      await p.waitForFunction(() => game.phase === 'beaute');
      assert.deepEqual(await p.evaluate(() => game.envie.map(it => it[0])), ['bijou']);
      assert.deepEqual(errors, []); await p.close();
    }
    console.log('VERDICT: OK');
  } finally { await s.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
