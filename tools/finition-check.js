// Rendu sur les coiffures réelles. Les gestes bout en bout sont dans play-check.
const { start } = require('./serve');
(async () => {
  const s = await start(), errors = [];
  try {
    for (const [width, height] of [[390, 844], [1280, 800]]) {
      const p = await s.browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(s.url + '#c=fille&s=aucun&e=aucune'); await p.waitForFunction(() => typeof CLIENTS !== 'undefined');
      // les clients qui ont le fer à boucler (lu dans CLIENTS et ONGLETS : pas le papa ni le petit garçon)
      const ids = await p.evaluate(() => Object.keys(CLIENTS).filter(k => (ONGLETS.coiffer.outils[CLIENTS[k].genre] || []).includes('fer')));
      for (const id of ids) {
        await p.goto(s.url + `?portrait=${id}#c=${id}&s=aucun&e=aucune`);
        await p.waitForFunction(() => game.phase === 'beaute' && game.look.mask);
        const cuts = await p.evaluate(() => C().coupes);
        for (const cut of cuts) {
          await p.evaluate(k => { gsap.globalTimeline.timeScale(5); metCoupe(k); }, cut);
          await p.waitForFunction(() => game.look.mask && (game.look.coupe === 'base' || game.look.coupeImg.naturalWidth));
          const issues = await p.evaluate(() => {
            const L = game.look, c = C(), problems = [];
            const hair = (x, y) => {
              const q = presCheveu(pc(x, y), R(15));
              if (q) ACT_BEAUTE.fer.move(null, cvEcran(q), 120, 60);
            };
            if (game.client === 'ours') { hair(34, 27); hair(65, 26); }
            else { hair(40, 6); hair(64, 5); }
            if (game.client === 'fille' && L.coupe === 'tresse') for (let y = 40; y < 68; y += 6) hair(72, y);
            if (!L.boucles.length || L.boucles.some(b => !b.node.parentNode.matches('.frisures') || b.node.querySelector('svg'))) problems.push('boucle non masquée');
            if (c.genre === 'femme') {
              const bouche = pt(...c.levres), tube = { dataset: { tool: 'levres-rose' } };
              setFace('content');
              for (let n = 0; n < 20; n++) ACT_BEAUTE.levres.move(tube, bouche, 14, 0);
              const traces = new Set();
              for (const e of ['content', 'grimace', 'ouvre', 'ravi']) {
                setFace(e);
                const path = L.baume?.querySelector('path');
                if (!path || !path.getTotalLength() || L.baume.dataset.e !== e || +L.baume.style.opacity !== .61) problems.push('rouge ' + e);
                traces.add(path?.getAttribute('d'));
              }
              if (traces.size !== 4) problems.push('rouge figé');
              ACT_BEAUTE.coton.move(null, bouche, pw(12), 0);
              if (+L.baume?.style.opacity) problems.push('coton lèvres');
              L.couleur.pinceau = 'violet';
              c.cils.forEach(([x, y], i) => {
                const q = pt(x, y);
                for (let n = 0; n < 25; n++) {
                  ACT_BEAUTE.pinceau.move(null, q, 14, 0);
                  ACT_BEAUTE.mascara.move(null, q, 14, 0);
                }
                const alpha = +(L.ombres?.[i]?.style.opacity || 0);
                if (alpha < .8 || alpha > .92) problems.push('fard');
                const joue = pt(...c.joues[i]);
                L.couleur.gros = 'rose';
                for (let n = 0; n < 30; n++) ACT_BEAUTE.gros.move(null, joue, 14, 0);
                const voile = L.pommettes?.[i];
                if (!voile || !(+voile.style.opacity >= .35 && +voile.style.opacity <= .5)) problems.push('blush');
                if (!L.cilsP[i] || L.cils[i].getBoundingClientRect().height > pw(c.oeil) * .5) problems.push('cils');
              });
            }
            return problems;
          });
          if (issues.length) errors.push(`${width} ${id} ${cut}: ${issues}`);
          await p.waitForTimeout(300);
          if (process.argv[2] && (cut === 'tresse' || (id === 'ours' && cut === 'base'))) await p.locator('#client').screenshot({ path: `${process.argv[2]}/${width}-${id}.png` });
          const clean = await p.evaluate(() => {
            const L = game.look;
            if (getComputedStyle(L.frisures).maskImage === 'none') return false;
            if (L.boucles.some(b => !b.node.getContext('2d').getImageData(0, 0, b.node.width, b.node.height).data.some((v, i) => i % 4 === 3 && v > 100))) return false;
            ACT_BEAUTE.fer.move(null, { x: -100, y: -100 }, 100, 100);
            C().cils.forEach(([x, y]) => ACT_BEAUTE.coton.move(null, pt(x, y), 120, 0));
            if (C().genre === 'femme') {
              C().joues.forEach(([x, y]) => ACT_BEAUTE.coton.move(null, pt(x, y), 120, 0));
              if (L.pommettes?.some(n => +n.style.opacity)) return false;
            }
            return L.cilsP.every(v => !v) && L.ombres.every(n => !+n.style.opacity);
          });
          if (!clean) errors.push(`${width} ${id} ${cut}: masque, texture ou coton`);
        }
      }
      await p.close();
    }
    if (errors.length) throw Error(errors.join('; '));
    console.log('VERDICT: OK');
  } finally { await s.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
