// Scénario de mesure pour ../jeux-thea/tools/perf-check.js (FRAMEWORK § 17) :
//   node ../jeux-thea/tools/perf-check.js . 2>&1 | tail -30
// la petite fille (cheveux + visage) : arrivée (le fauteuil pivote) → repos → frotter les taches au gant, spray, peigne
// → se faire beau (3 poses), miroir, fête (confetti), client suivant → aide 👆 (voile + main)
const where = (page, f, a) => page.evaluate(f, a);
const centre = (page, t) => page.evaluate(t => { const r = toolEl(t).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, t);
module.exports = {
  hash: '#c=fille&s=visage,cheveux',
  phases: [
    { name: 'arrivee', ms: 2000, run: async (page, h) => { await h.wait(100); } },
    { name: 'repos', ms: 5000, rest: true },
    { name: 'jeu', run: async (page, h) => {
      // gant : on frotte chaque tache (le doigt tient le gant par son milieu, sa pointe est au milieu aussi)
      const ts = await where(page, () => game.visage.taches.map(t => pt(t.x, t.y)));
      for (const q of ts) {
        const g = await centre(page, 'gant');
        await page.mouse.move(g.x, g.y); await page.mouse.down();
        for (let i = 0; i < 10; i++) await page.mouse.move(q.x + (i % 2 ? 25 : -25), q.y + 10, { steps: 4 });
        await page.mouse.up(); await h.wait(400);
      }
      // spray au-dessus des cheveux, puis peigne de haut en bas sur chaque nœud
      const z = await where(page, () => pt(C().cheveux.zone[0], C().cheveux.zone[1]));
      const s = await centre(page, 'spray');
      await page.mouse.move(s.x, s.y); await page.mouse.down();
      for (let i = 0; i < 10; i++) { await page.mouse.move(z.x + (i % 2 ? 20 : -20), z.y + 20, { steps: 3 }); await h.wait(150); }
      await page.mouse.up(); await h.wait(400);
      const ks = await where(page, () => game.cheveux.noeuds.map(k => [pt(k.x, k.y - 8), pt(k.x, k.y + 8)]));
      for (const [a, b] of ks) for (let r = 0; r < 2; r++) {
        if (!(await where(page, () => !!toolEl('peigne')))) break;
        const g = await where(page, () => { const n = toolEl('peigne'), r = n.getBoundingClientRect(), q = tipOf(n); return { x: r.left + r.width / 2, y: r.top + r.height / 2, dy: q.y - r.top - r.height / 2 }; });
        await page.mouse.move(g.x, g.y); await page.mouse.down();
        await page.mouse.move(a.x, a.y - g.dy, { steps: 8 }); await page.mouse.move(b.x, b.y - g.dy, { steps: 10 });
        await page.mouse.up(); await h.wait(350);
      }
      await h.wait(2000);
      for (const t of ['levres-rose', 'blush', 'noeud-rouge']) {
        const g = await centre(page, t), q = await where(page, () => pt(50, 30));
        await h.drag(g.x, g.y, q.x, q.y); await h.wait(1500);
      }
      await h.wait(7000);
    } },
    { name: 'aide', ms: 4000, run: async (page, h) => { await h.tapEl('.tk-help'); } },
  ],
};
