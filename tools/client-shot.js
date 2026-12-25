// Relecture d'un client peint : node tools/client-shot.js [dossier] [clients] [LxH,…]   (par défaut : maman,garcon ; 1280x800,800x1280)
// Pour chaque client : ses 4 expressions (grimace, content, ravi, bouche ouverte), emmêlé (nœuds tirés, puis tous les endroits possibles),
// chaque coiffure teinte (une couleur par mèche) avec des parures de son genre (posées par les fonctions du jeu, sans geste).
// Une capture par état (cadrée sur le client) : <dossier>/<LxH>-<client>-<état>.png
const path = require('path'), fs = require('fs');
const { start } = require('./serve');
const OUT = path.resolve(process.argv[2] || '/tmp/salon-clients-captures'); fs.mkdirSync(OUT, { recursive: true });
const IDS = (process.argv[3] || 'maman,garcon').split(',');
const SIZES = (process.argv[4] || '1280x800,800x1280').split(',').map(s => s.split('x').map(Number));
// parures par genre, une ligne par coiffure : accessoires de cheveux (acc), chapeaux, bijoux
const PARURES = {
  femme: [['fleur', 'collier'], ['couronne', 'boucles', 'lunettes'], ['barrette', 'collier'], ['noeud-rose', 'boucles']],
  neutre: [['fleur', 'papillon'], ['couronne', 'lunettes'], ['barrette'], ['noeud-rose', 'papillon']],
  homme: [['lunettes', 'papillon'], ['casquette', 'cravate'], ['chapeau', 'lunettes-noires'], ['couronne', 'papillon']],
  garcon: [['lunettes', 'papillon'], ['casquette', 'cravate'], ['chapeau', 'lunettes-noires'], ['couronne', 'papillon']],
};
(async () => {
  const s = await start(), errs = [];
  for (const [w, h] of SIZES) {
    const p = await s.browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const clip = () => p.evaluate(() => { const r = clientEl.getBoundingClientRect(), t = r.height * .2;
      return { x: Math.max(0, r.left - r.width * .1), y: Math.max(0, r.top - t), width: r.width * 1.2, height: r.height * .8 + t }; });
    const shot = async n => p.screenshot({ path: path.join(OUT, `${w}x${h}-${n}.png`), clip: await clip() });
    const va = async (c, hash) => { await p.goto('about:blank'); await p.goto(s.url + `#c=${c}&${hash}&r=${Math.random()}`);
      await p.waitForFunction(c => game.client === c && game.phase === 'beaute', c); await p.evaluate(() => { gsap.globalTimeline.timeScale(20); }); await p.waitForTimeout(400); };
    for (const c of IDS) {
      await va(c, 's=aucun&e=aucune');
      for (const e of ['grimace', 'content', 'ravi', 'ouvre']) { await p.evaluate(e => setFace(e), e); await p.waitForTimeout(150); await shot(`${c}-${e}`); }
      await va(c, 's=cheveux&e=aucune'); await shot(`${c}-emmele`);
      await p.evaluate(() => { window.espaces = pts => pts; SOINS.cheveux.noeuds = [99]; game.visite = 0; startVisit(); });
      await p.waitForFunction(() => game.phase === 'beaute'); await p.waitForTimeout(500); await shot(`${c}-emmele-tous`);
      await va(c, 's=aucun&e=aucune');
      const coupes = await p.evaluate(() => C().coupes), genre = await p.evaluate(() => C().genre);
      for (let i = 0; i < coupes.length; i++) {
        await p.evaluate(k => metCoupe(k), coupes[i]);
        await p.waitForFunction(() => game.look.maskTeinture && (game.look.coupe === 'base' || game.look.coupeImg.naturalWidth));
        await p.waitForTimeout(300);
        await p.evaluate(async ([parures, teint]) => {
          const L = game.look, c = C(), v = c.visage, cols = ['rose', 'bleu', 'violet', 'or'];
          L.poses.forEach(o => o.node.remove()); L.poses = [];
          if (teint) { prepareTeinture(L); const w = L.maskTeinture.width;
            Object.values(L.meches.groupes).forEach((g, j) => { const i = g.pixels.find(p => p.a > 120).j / 4; teindre({ x: i % w, y: Math.floor(i / w) }, cols[j % 4]); }); }
          for (const k of parures) {
            if (ACCS[k === 'noeud-rose' ? 'noeud' : k]) {   // accessoire de cheveux : lâché sur le haut de la tête, comme un doigt
              const n = document.createElement('div'); n.dataset.tool = k; n.innerHTML = '<img>'; document.body.appendChild(n);
              const y = k === 'couronne' ? v[1] - v[3] * 2.4 : v[1] - v[3] * 1.4, x = k === 'couronne' ? v[0] : v[0] + v[2] * (k === 'barrette' ? -1.1 : 1);
              window.home = () => {}; poseAcc(n, pt(x, y)); await new Promise(r => setTimeout(r, 300));
            } else if (CHAPEAUX[k]) { const [x, y] = chapeauPt(k); poseNode({ chapeau: true, k, src: k, x, y }); }
            else { const s = PLACE[k] || k, spots = s === 'yeux' ? [c.lunettes] : k === 'boucles' ? c.oreilles : k === 'collier' ? [[c.cou[0], c.cou[1] - 2.5]] : k === 'cravate' ? [[c.cou[0], c.cou[1] - 3]] : [[c.cou[0], c.cou[1] - 1]];
              spots.forEach(([x, y]) => poseNode({ k, src: k === 'boucles' ? 'boucle' : k, x, y })); }
          }
          setFace('ravi');
        }, [PARURES[genre][i % 4], i > 0]);
        await p.waitForTimeout(600);
        await shot(`${c}-coupe-${coupes[i]}`);
      }
    }
    await p.close();
  }
  await s.close(); console.log(errs.length ? 'ERREURS : ' + [...new Set(errs)].join(' | ') : 'sans erreur', '→', OUT);
})().catch(e => { console.error(e); process.exit(1); });
