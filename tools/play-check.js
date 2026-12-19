// Joue chaque soin une fois en gestes réels (souris : appui, glisser, lâcher ; aucun raccourci) puis « se faire beau » et la fin.
// node tools/play-check.js [--size 1280x800] [--only dents,cheveux,visage,barbe,refus,beau] 2>&1 | tail -20   → dernière ligne VERDICT: OK|FAIL
const { start } = require('./serve');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const [W, H] = (arg('--size') || '1280x800').split('x').map(Number);
const ONLY = arg('--only') ? arg('--only').split(',') : null;
const fails = [], ok = m => console.log('  ok', m), bad = m => { fails.push(m); console.log('  ÉCHEC', m); };
const want = k => !ONLY || ONLY.includes(k);

(async () => {
  const s = await start(), p = await s.browser.newPage({ viewport: { width: W, height: H } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ev = (f, a) => p.evaluate(f, a);
  const go = async hash => { await p.goto(s.url + '#' + hash + '&r=' + Math.random()); await p.waitForFunction(() => game.phase === 'soin'); await ev(() => { gsap.globalTimeline.timeScale(3); game.refus = 0; }); };
  // point du client (% de son image) → écran
  const P = (x, y) => ev(([x, y]) => pt(x, y), [x, y]);
  // décalage entre le doigt (milieu de l'outil) et sa pointe
  const grab = t => ev(t => { const n = toolEl(t), r = n.getBoundingClientRect(), q = tipOf(n);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, dx: q.x - r.left - r.width / 2, dy: q.y - r.top - r.height / 2 }; }, t);
  // glisse l'outil t pour que sa pointe passe par les points donnés, puis lâche
  async function geste(t, pts, steps = 8) {
    const g = await grab(t);
    await p.mouse.move(g.x, g.y); await p.mouse.down();
    for (const q of pts) await p.mouse.move(q.x - g.dx, q.y - g.dy, { steps });
    await p.mouse.up(); await p.waitForTimeout(450);
  }
  const frotte = (q, r, n = 6) => { const a = []; for (let i = 0; i < n; i++) a.push({ x: q.x + (i % 2 ? r : -r), y: q.y + (i % 3 - 1) * r * .3 }); return a; };
  const state = () => ev(() => ({ faits: [...game.faits], refus: game.refus, phase: game.phase, client: game.client, pate: game.pate,
    mousse: game.dents && game.dents.mousse, mouille: game.cheveux && game.cheveux.mouille }));

  if (want('dents')) {
    console.log('dents (fille)'); await go('c=fille&s=dents');
    const c = await ev(() => C().dents), q = await P(c[0], c[1]), w = await ev(w => pw(w), c[2]);
    await geste('brosse', frotte(q, w * .4, 4));
    if ((await state()).refus === 1) ok('brosse sans dentifrice : il secoue la tête'); else bad('brosse sans dentifrice acceptée');
    const tube = await ev(() => { const r = toolEl('tube').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await geste('brosse', [tube]);
    if ((await state()).pate) ok('brosse trempée dans le dentifrice'); else bad('pas de dentifrice sur la brosse');
    await geste('verre', [q]);
    if ((await state()).refus === 2) ok('verre avant le brossage : refusé'); else bad('verre avant brossage accepté');
    await geste('brosse', [q, ...frotte(q, w * .45, 16)], 5);
    if ((await state()).mousse) ok('dents brossées : mousse'); else bad('brossage pas fini');
    await geste('verre', [q]); await p.waitForTimeout(1500);
    const st = await state();
    if (st.faits.includes('dents')) ok('rincé au verre : dents propres'); else bad('rinçage raté');
    if (st.phase === 'beau') ok('dernier soin → se faire beau'); else bad('pas de passage au « beau » : ' + st.phase);
  }

  if (want('cheveux')) {
    console.log('cheveux (mamie)'); await go('c=mamie&s=cheveux');
    const z = await ev(() => C().cheveux.zone), zc = await P(z[0], z[1]);
    const k0 = await ev(() => game.cheveux.noeuds.map(k => [k.x, k.y]));
    const a0 = await P(k0[0][0], k0[0][1] - 6), b0 = await P(k0[0][0], k0[0][1] + 6);
    await geste('peigne', [a0, b0]);
    if ((await state()).refus === 1) ok('peigne avant le spray : refusé'); else bad('peigne sans spray accepté');
    const g = await grab('spray');
    await p.mouse.move(g.x, g.y); await p.mouse.down();
    for (let i = 0; i < 14; i++) { await p.mouse.move(zc.x - g.dx + (i % 2 ? 15 : -15), zc.y - g.dy, { steps: 4 }); await p.waitForTimeout(140); }
    const n = await ev(() => game.cheveux.n); await p.mouse.up(); await p.waitForTimeout(400);
    if ((await state()).mouille && n >= 2) ok(`spray : ${n} pschitts, cheveux mouillés`); else bad('spray : cheveux pas mouillés (' + n + ')');
    for (const [x, y] of k0) for (let pass = 0; pass < 4; pass++) {
      const done = await ev(([x, y]) => game.cheveux.noeuds.find(k => k.x === x && k.y === y).fait, [x, y]); if (done) break;
      await geste('peigne', [await P(x, y - 7), await P(x, y + 7)], 10);
    }
    await p.waitForTimeout(800);
    if ((await state()).faits.includes('cheveux')) ok(`peigné : ${k0.length} nœuds défaits`); else bad('nœuds restants');
  }

  if (want('visage')) {
    console.log('visage (ours)'); await go('c=ours&s=visage,dents');
    const ts = await ev(() => game.visage.taches.map(t => [t.x, t.y, t.w]));
    for (const [x, y, w] of ts) { const q = await P(x, y), r = await ev(w => pw(w) * .3, w); await geste('gant', [q, ...frotte(q, r, 10)], 4); }
    await p.waitForTimeout(500);
    if ((await state()).faits.includes('visage')) ok(`gant : ${ts.length} taches effacées`); else bad('taches restantes');
  }

  if (want('barbe')) {
    console.log('barbe (papa)'); await go('c=papa&s=barbe,visage');
    const z = await ev(() => C().barbe.zone);
    await geste('peigne', [await P(z[0], z[1] - 8), await P(z[0], z[1] + 8)]);
    if ((await state()).refus === 1) ok('peigne avant les ciseaux : refusé'); else bad('peigne sur barbe hirsute accepté');
    const ms = await ev(() => game.barbe.meches.map(m => [m.x, m.y]));
    const pts = []; for (const [x, y] of ms) pts.push(await P(x, y));
    await geste('ciseaux', pts, 6);
    if (await ev(() => game.barbe.coupee)) ok(`ciseaux : ${ms.length} mèches coupées`); else bad('mèches restantes');
    for (let i = 0; i < 4 && !(await state()).faits.includes('barbe'); i++) await geste('peigne', [await P(z[0], z[1] - 9), await P(z[0], z[1] + 9)], 10);
    if ((await state()).faits.includes('barbe')) ok('barbe peignée'); else bad('barbe pas peignée');
  }

  if (want('refus')) {
    console.log('mauvais outil'); await go('c=papa&s=barbe');
    const q = await P(50, 30), home = await grab('gant');
    await geste('gant', [q]); await p.waitForTimeout(500);
    const back = await grab('gant');
    if ((await state()).refus === 1 && Math.abs(back.x - home.x) < 2 && Math.abs(back.y - home.y) < 2) ok('gant sur papa sans tache : non, et le gant revient'); else bad('mauvais outil mal refusé');
    const g = await grab('ciseaux'); await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(400);
    const g2 = await grab('ciseaux');
    if (Math.abs(g2.x - g.x) < 2 && (await state()).refus === 1) ok('une tape ne déplace pas l\'outil'); else bad('la tape a déplacé l\'outil');
  }

  if (want('beau')) {
    console.log('se faire beau, miroir, client suivant'); await go('c=fille&s=visage');
    const ts = await ev(() => game.visage.taches.map(t => [t.x, t.y, t.w]));
    for (const [x, y, w] of ts) { const q = await P(x, y), r = await ev(w => pw(w) * .3, w); await geste('gant', [q, ...frotte(q, r, 10)], 4); }
    await p.waitForFunction(() => game.phase === 'beau' && document.querySelector('.outil[data-tool="levres-rouge"]'), null, { timeout: 5000 });
    await p.waitForTimeout(600);
    const c = await ev(() => C());
    await geste('levres-rouge', [await P(c.levres[0], c.levres[1])]); await p.waitForTimeout(900);
    await geste('blush', [await P(c.joues[0][0], c.joues[0][1])]); await p.waitForTimeout(1300);
    await geste('noeud-violet', [await P(50, 20)]); await p.waitForTimeout(900);
    const n = await ev(() => ({ l: $$('#client > .beau-levres').length, b: $$('#client > .beau-blush').length, n: $$('#client > .beau-noeud').length }));
    if (n.l === 1 && n.b === 2 && n.n === 1) ok('rouge à lèvres, blush (2 joues), nœud posés'); else bad('beau : ' + JSON.stringify(n));
    await p.waitForFunction(() => game.phase === 'fin', null, { timeout: 6000 }).catch(() => {});
    const m = await ev(() => !!document.querySelector('.miroir .reflet img.on'));
    if (m) ok('il se regarde dans le miroir'); else bad('pas de miroir');
    await p.waitForFunction(() => game.phase === 'soin' && game.visite === 2, null, { timeout: 9000 }).catch(() => {});
    const st = await state();
    if (st.phase === 'soin' && st.client !== 'fille') ok('client suivant : ' + st.client); else bad('pas de client suivant : ' + st.phase + ' ' + st.client);
    if (await ev(() => !!toolEl('brosse') && !document.querySelector('.miroir'))) ok('étagère des soins revenue, miroir rangé'); else bad('étagère ou miroir');
  }

  // 6 clients d'affilée, chaque étape jouée en gestes souris d'après attendu() (ce que montrerait la main 👆).
  // Durée d'un soin = chemin parcouru par le doigt / 60 vmin/s (un doigt d'enfant qui frotte) + le temps des pschitts.
  // Après chaque client : outils rentrés dans leur case ET encore glissables, rien qui traîne (miroir, effets).
  if (want('suite')) {
    console.log('6 clients d\'affilée');
    await go('r=1');
    const VMIN = Math.min(W, H) / 100, SPEED = 60 * VMIN, durees = {}, cible = () => ev(() => { const a = attendu(); return a && [a[0], a[1] instanceof Element ? 'tube' : a[1]]; });
    let chemin = 0, fixe = 0;
    async function trace(t, pts, steps = 6, pause = 0) {
      const g = await grab(t); let last = { x: g.x + g.dx, y: g.y + g.dy };
      await p.mouse.move(g.x, g.y); await p.mouse.down();
      for (const q of pts) { chemin += Math.hypot(q.x - last.x, q.y - last.y); last = q; await p.mouse.move(q.x - g.dx, q.y - g.dy, { steps }); if (pause) await p.waitForTimeout(pause); }
      await p.mouse.up(); await p.waitForTimeout(250);
    }
    for (let v = 1; v <= 6; v++) {
      const c0 = await state(), liste = await ev(() => game.liste.slice()); let soin = null, n = 0;
      while ((await state()).phase === 'soin' && n++ < 40) {
        const a = await cible(); if (!a) break;
        const s = await ev(() => game.liste.find(s => !game.faits.has(s)));
        if (s !== soin) { soin = s; chemin = 0; fixe = 0; }
        const [t, b] = a, before = JSON.stringify(a);
        if (b === 'tube') { await trace('brosse', [await ev(() => { const r = toolEl('tube').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })]); }
        else {
          const q = await P(b[0], b[1]), rw = await ev(w => pw(w), b[2]), rh = await ev(h => cRect().height * h / 100, b[3]);
          if (t === 'verre') { await trace('verre', [q]); await p.waitForTimeout(1300); }
          else if (t === 'spray') { const pts = []; for (let i = 0; i < 6; i++) pts.push({ x: q.x + (i % 2 ? rw : -rw) * .08, y: q.y }); await trace('spray', pts, 3, 130); fixe += 6 * .13; }
          else {
            // peigne, ciseaux, gant : le doigt reste posé et va d'un nœud (mèche, tache) au suivant tant que c'est le même outil
            const g = await grab(t); let last = { x: g.x + g.dx, y: g.y + g.dy }, cur = a, k = 0;
            await p.mouse.move(g.x, g.y); await p.mouse.down();
            while (cur && cur[0] === t && k++ < 12) {
              const [x, y, w, h] = cur[1], c = await P(x, y), cw = await ev(w => pw(w), w), ch = await ev(h => cRect().height * h / 100, h);
              const pts = t === 'gant' ? [c, ...[0, 1, 2, 3, 4, 5].map(i => ({ x: c.x + (i % 2 ? cw : -cw) * .3, y: c.y + (i % 3 - 1) * ch * .15 }))]
                : [{ x: c.x, y: c.y - ch * .45 }, { x: c.x, y: c.y + ch * .45 }];
              const avant = JSON.stringify(cur);
              for (const q2 of pts) {
                chemin += Math.hypot(q2.x - last.x, q2.y - last.y); last = q2; await p.mouse.move(q2.x - g.dx, q2.y - g.dy, { steps: 5 });
                cur = await cible(); if (JSON.stringify(cur) !== avant) break;   // fini : on passe au suivant
              }
            }
            await p.mouse.up(); await p.waitForTimeout(250);
          }
        }
        await p.waitForTimeout(200);
        const after = await state();
        if (after.faits.includes(soin) || after.phase !== 'soin') (durees[soin] = durees[soin] || []).push(+(chemin / SPEED + fixe).toFixed(1));
        if (JSON.stringify(await cible()) === before && after.phase === 'soin') await p.waitForTimeout(100);
      }
      const st = await state();
      if (!liste.every(s => st.faits.includes(s))) { bad(`client ${v} (${c0.client}) : soins pas finis ${st.faits}/${liste}`); break; }
      await p.waitForFunction(() => game.phase === 'beau' && toolEl('blush'), null, { timeout: 5000 });
      const c = await ev(() => C());
      await trace('levres-rouge', [await P(c.levres[0], c.levres[1])]); await p.waitForTimeout(500);
      await trace('blush', [await P(c.joues[0][0], c.joues[0][1])]); await p.waitForTimeout(800);
      await trace('noeud-rose', [await P(c.noeud[0], c.noeud[1])]);
      await p.waitForFunction(() => game.phase === 'fin', null, { timeout: 6000 }).catch(() => {});
      const t0 = Date.now();
      await p.waitForFunction(v => game.phase === 'soin' && game.visite === v + 1, v, { timeout: 8000 }).catch(() => {});
      const fete = (Date.now() - t0) / 1000 * 3;   // timeScale 3
      const chk = await ev(() => ({ phase: game.phase, client: game.client,
        coinces: $$('.outil', etagereEl).filter(n => { const d = Draggable.get(n); return !n.classList.contains('fixe') && (!d || !d.enabled()); }).map(n => n.dataset.tool),
        miroir: $$('.miroir').length }));
      await p.waitForTimeout(400);
      const loin = await ev(() => $$('.outil', etagereEl).filter(n => Math.abs(gsap.getProperty(n, 'x')) > 1 || Math.abs(gsap.getProperty(n, 'y')) > 1).map(n => n.dataset.tool));
      if (chk.phase === 'soin' && !chk.coinces.length && !loin.length && !chk.miroir && fete < 4.5)
        ok(`client ${v} ${c0.client} (${liste}) → suivant ${chk.client}, fête ${fete.toFixed(1)} s`);
      else bad(`client ${v} : ${JSON.stringify({ ...chk, loin, fete })}`);
    }
    const pire = Math.max(...Object.values(durees).flat());
    console.log('  durées estimées (s, doigt à 60 vmin/s) ' + JSON.stringify(durees));
    // téléphone en long (≥ 2:1) : l'étagère est loin sous la tête, le trajet ajoute ~1,5 s (même seuils de geste)
    const max = Math.max(W, H) / Math.min(W, H) >= 2 ? 8 : 6.5;
    if (pire <= max) ok(`chaque soin tient en ≤ ${pire} s (max ${max})`); else bad(`soin trop long : ${pire} s (max ${max})`);
  }

  // à la marge : tapes rapides, outil lâché hors de l'écran, verre repris pendant le rinçage, rotation en plein soin, outil pendant la fête
  if (want('robuste')) {
    console.log('robustesse');
    await go('c=fille&s=dents,visage');
    for (let i = 0; i < 6; i++) { const g = await grab('gant'); await p.mouse.click(g.x, g.y); }
    const g = await grab('gant'); await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move(W + 40, -40, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(500);
    const back = await grab('gant');
    if (Math.abs(back.x - g.x) < 2 && Math.abs(back.y - g.y) < 2) ok('tapes rapides et lâcher hors de l\'écran : le gant revient'); else bad('gant pas revenu');
    const tube = await ev(() => { const r = toolEl('tube').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await geste('brosse', [tube]);
    const q = await ev(() => pt(...boucheBox().slice(0, 2))), w = await ev(() => pw(boucheBox()[2]));
    const g2 = await grab('brosse'); await p.mouse.move(g2.x, g2.y); await p.mouse.down();
    await p.mouse.move(q.x - g2.dx, q.y - g2.dy, { steps: 8 });
    const ouvert = await ev(() => ({ o: game.dents.ouvert, img: $('.expr.on', clientEl).dataset.e }));
    for (const pt2 of frotte(q, w * .4, 16)) await p.mouse.move(pt2.x - g2.dx, pt2.y - g2.dy, { steps: 4 });
    await p.mouse.up(); await p.waitForTimeout(300);
    if (ouvert.o && ouvert.img === 'ouvre') ok('la brosse arrive : il ouvre grand la bouche'); else bad('bouche pas ouverte : ' + JSON.stringify(ouvert));
    await p.setViewportSize({ width: H, height: W }); await p.waitForTimeout(500);   // rotation en plein soin
    const q2 = await ev(() => pt(...boucheBox().slice(0, 2)));
    await geste('verre', [q2]);
    const r0 = (await state()).refus; await geste('verre', [q2]);       // reprendre le verre pendant le rinçage : rien
    await p.waitForTimeout(1500);
    const st = await ev(() => ({ refus: game.refus, faits: [...game.faits], o: game.dents.ouvert, img: $('.expr.on', clientEl).dataset.e }));
    if (st.faits.includes('dents') && st.refus === r0 && !st.o && st.img !== 'ouvre') ok('après rotation : rincé, bouche refermée, verre repris sans « non »'); else bad('rinçage/rotation : ' + JSON.stringify(st));
    await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(400);
    await ev(() => { game.liste.forEach(s => game.faits.add(s)); game.phase = 'beau'; buildShelf(BEAU); game.beau = { levres: 'levres-rose', blush: 'blush', noeud: 'noeud-rose' }; fin(); });
    await p.waitForTimeout(150);
    const g3 = await grab('blush'); await p.mouse.move(g3.x, g3.y); await p.mouse.down(); await p.mouse.move(g3.x - 200, g3.y, { steps: 5 });
    await p.waitForFunction(() => game.phase === 'soin' && game.visite === 2, null, { timeout: 8000 }).catch(() => {});
    await p.mouse.up(); await p.waitForTimeout(400);
    const ok3 = await ev(() => game.phase === 'soin' && $$('.outil', etagereEl).every(n => n.classList.contains('fixe') || (Draggable.get(n) && Draggable.get(n).enabled())));
    if (ok3) ok('outil tenu pendant la fête : client suivant normal'); else bad('fête + outil tenu');
  }

  if (want('aide')) {
    console.log('aide 👆');
    await go('c=papa&s=barbe,dents,visage');
    await ev(() => { gsap.globalTimeline.timeScale(20); }); await p.waitForTimeout(800);
    const seul = await ev(() => ({ nudge: document.querySelector('.tk-help').classList.contains('tk-nudge'), main: !!document.querySelector('.tk-hand') }));
    if (seul.nudge && !seul.main) ok('après 10 s : seul le bouton bouge, aucune aide toute seule'); else bad('aide seule : ' + JSON.stringify(seul));
    for (const etat of ['soins', 'beau']) {
      if (etat === 'beau') await ev(() => { game.phase = 'beau'; buildShelf(BEAU); });
      await p.waitForTimeout(200);
      await p.click('.tk-help'); await p.waitForTimeout(300);
      const a = await ev(() => ({ main: !!document.querySelector('.tk-hand'), outil: attendu()[0] }));
      if (a.main) ok(`${etat} : la main montre ${a.outil}`); else bad(etat + ' : pas de main d\'aide');
      await p.mouse.click(5, H - 5); await p.waitForTimeout(200);
    }
  }

  if (errs.length) bad('erreurs JS : ' + [...new Set(errs)].join(' | '));
  await s.close();
  console.log(fails.length ? `${fails.length} échec(s)` : 'tout est passé');
  console.log('VERDICT: ' + (fails.length ? 'FAIL' : 'OK'));
})().catch(e => { console.error(e); console.log('VERDICT: FAIL'); process.exit(1); });
