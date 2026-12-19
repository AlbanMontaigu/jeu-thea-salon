// Joue chaque soin une fois en gestes réels (souris : appui, glisser, lâcher ; aucun raccourci), puis la beauté (coiffure, maquillage,
// bijoux, envie) et le miroir. node tools/play-check.js [--size 1280x800] [--only dents,cheveux,visage,barbe,refus,ordre,homme,beaute,suite,robuste,aide]
// 2>&1 | tail -20   → dernière ligne VERDICT: OK|FAIL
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
  const go = async hash => { await p.goto(s.url + '#' + hash + '&r=' + Math.random()); await p.waitForFunction(() => game.phase === 'beaute'); await ev(() => { gsap.globalTimeline.timeScale(3); game.refus = 0; }); };
  const tab = async r => { await p.click(`.onglet[data-r="${r}"]`); await p.waitForTimeout(350); };
  // un point des cheveux (le plus proche du point x, y en % du client) → écran
  const cheveuxPt = (x, y) => ev(([x, y]) => { const h = presCheveu(pc(x, y), R(40)); return h && cvEcran(h); }, [x, y]);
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
    await geste('verre', [q]);
    if ((await state()).refus === 0) ok('verre avant le brossage : une gorgée, pas de « non »'); else bad('verre avant brossage refusé');
    await geste('brosse', frotte(q, w * .4, 4));
    const s0 = await state();
    if (s0.refus === 0 && s0.pate) ok('brosse sans dentifrice : elle va le chercher toute seule'); else bad('brosse sans dentifrice : ' + JSON.stringify(s0));
    await geste('brosse', [q, ...frotte(q, w * .45, 16)], 5);
    if ((await state()).mousse) ok('dents brossées : mousse'); else bad('brossage pas fini');
    await geste('verre', [q]); await p.waitForTimeout(1500);
    const st = await state();
    if (st.faits.includes('dents')) ok('rincé au verre : dents propres'); else bad('rinçage raté');
    if (st.phase === 'beaute' && await ev(() => $('.expr.on', clientEl).dataset.e === 'ravi')) ok('tout propre : ravi, on continue à jouer'); else bad('après le dernier soin : ' + st.phase);
  }

  if (want('cheveux')) {
    console.log('cheveux (mamie)'); await go('c=mamie&s=cheveux');
    const z = await ev(() => C().cheveux.zone), zc = await P(z[0], z[1]);
    const k0 = await ev(() => game.cheveux.noeuds.map(k => [k.x, k.y]));
    const a0 = await P(k0[0][0], k0[0][1] - 6), b0 = await P(k0[0][0], k0[0][1] + 6);
    await geste('peigne', [a0, b0]);
    if ((await state()).refus === 0 && await ev(() => game.cheveux.noeuds[0].prog > 0)) ok('peigne avant le spray : ça démêle quand même (moins vite)'); else bad('peigne sans spray refusé');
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
    if ((await state()).refus === 0) ok('peigne avant les ciseaux : pas de « non » (les ciseaux sautillent)'); else bad('peigne sur barbe hirsute refusé');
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

  // aucun ordre imposé : soins dans un autre ordre que leur définition, aller-retour coiffure ↔ propreté en plein soin,
  // miroir avec de la saleté (il la montre, on revient jouer), puis l'ordre inverse sur un autre client
  if (want('ordre')) {
    const tubeC = () => ev(() => { const r = toolEl('tube').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const tache = async (i) => { const [x, y, w] = await ev(i => { const t = game.visage.taches[i]; return [t.x, t.y, t.w]; }, i), q = await P(x, y), r = await ev(w => pw(w) * .3, w); await geste('gant', [q, ...frotte(q, r, 10)], 4); };
    const visage = async () => { const n = await ev(() => game.visage.taches.length); for (let i = 0; i < n; i++) if (!await ev(i => game.visage.taches[i].fait, i)) await tache(i); };
    const dents = async () => { const q = await ev(() => pt(...boucheBox().slice(0, 2))), w = await ev(() => pw(boucheBox()[2]));
      await geste('brosse', [await tubeC()]); await geste('brosse', [q, ...frotte(q, w * .45, 16)], 5); await geste('verre', [q]); await p.waitForTimeout(1500); };
    const mouille = async () => { const z = await ev(() => C().cheveux.zone), zc = await P(z[0], z[1]), g = await grab('spray');
      await p.mouse.move(g.x, g.y); await p.mouse.down();
      for (let i = 0; i < 8; i++) { await p.mouse.move(zc.x - g.dx + (i % 2 ? 15 : -15), zc.y - g.dy, { steps: 4 }); await p.waitForTimeout(140); }
      await p.mouse.up(); await p.waitForTimeout(300); };
    const peigne = async () => { for (const [x, y] of await ev(() => game.cheveux.noeuds.map(k => [k.x, k.y]))) for (let k = 0; k < 4; k++) {
      if (await ev(([x, y]) => game.cheveux.noeuds.find(k => k.x === x && k.y === y).fait, [x, y])) break;
      await geste('peigne', [await P(x, y - 7), await P(x, y + 7)], 10); } await p.waitForTimeout(600); };
    const faits = () => ev(() => [...game.faits]);

    console.log('ordre libre (fille) : visage → dents → cheveux, aller-retour coiffure');
    await go('c=fille&s=dents,cheveux,visage&e=aucune');
    const t0 = await ev(() => ({ tabs: $$('.onglet', ongletsEl).map(b => b.dataset.r), tab: game.tab, miroir: $('#miroir-btn').classList.contains('on') }));
    if (t0.tabs.length === 5 && t0.tab === 'proprete' && t0.miroir) ok('dès l\'arrivée : 5 rayons ouverts, miroir prêt'); else bad('arrivée : ' + JSON.stringify(t0));
    await tache(0);
    await tab('coiffure'); await mouille();                         // en plein visage : le spray du rayon coiffure mouille les nœuds
    await tab('proprete');
    const mi = await ev(() => ({ t: game.visage.taches[0].fait, m: game.cheveux.mouille, refus: game.refus }));
    if (mi.t && mi.m && !mi.refus) ok('aller-retour coiffure ↔ propreté : tache effacée et cheveux mouillés gardés, aucun « non »'); else bad('aller-retour : ' + JSON.stringify(mi));
    await p.click('#miroir-btn'); await p.waitForTimeout(1300);
    const sale = await ev(() => ({ phase: game.phase, visite: game.visite, vu: game.vuSale, miroir: $$('.miroir').length }));
    if (sale.phase === 'beaute' && sale.visite === 1 && sale.vu && !sale.miroir) ok('miroir encore sale : il montre, on revient jouer'); else bad('miroir sale : ' + JSON.stringify(sale));
    await visage(); await dents(); await peigne();
    const f1 = await faits();
    if (f1.join() === 'visage,dents,cheveux' && await ev(() => $('.expr.on', clientEl).dataset.e === 'ravi')) ok('visage → dents → cheveux : tout propre, ravi'); else bad('ordre 1 : ' + f1);

    console.log('ordre inverse (mamie) : cheveux → dents → visage, coiffure avant les soins');
    await go('c=mamie&s=visage,dents,cheveux&e=aucune');
    await tab('maquillage'); await tab('proprete');
    await mouille(); await peigne(); await dents(); await visage();
    const f2 = await faits(), r2 = await ev(() => game.refus);
    if (f2.join() === 'cheveux,dents,visage' && !r2) ok('cheveux → dents → visage, sans aucun refus'); else bad('ordre 2 : ' + f2 + ' refus ' + r2);
    await go('c=ours&s=cheveux&e=aucune');
    await tab('coiffure'); await p.click('.outil[data-tool="coupe-1"]'); await p.waitForTimeout(1200);
    if ((await faits()).includes('cheveux')) ok('nouvelle coupe sur cheveux emmêlés : les nœuds partent avec'); else bad('coupe + nœuds');
  }

  // chaque client ne voit que ce qui lui va (Alban, 19/12/2026) : le papa a son barbier, jamais de maquillage (rayons, étagère, envies, aide) ;
  // la fille et la mamie : pas de barbier ; l'ours (neutre) : ni maquillage ni barbier. Puis le parcours du papa en vrais gestes.
  if (want('homme')) {
    console.log('homme / femme : ce qui est proposé, parcours du barbier');
    await go('c=papa&s=dents');
    const FEMME = await ev(() => [...ONGLETS.maquillage.outils, 'fer', 'barrette', 'fleur', 'noeud-rose', 'boucles', 'collier', 'tampon-etoile', 'tampon-coeur', 'tampon-papillon', 'paillettes']);
    const HOMME = await ev(() => [...ONGLETS.barbier.outils, 'gel', 'chapeau', 'casquette', 'cravate', 'lunettes-noires']);
    const revue = () => ev(() => { const vus = []; for (const r of rayonsVus()) { ouvreRayon(r); vus.push(...$$('.outil', etagereEl).map(n => n.dataset.tool)); }
      ouvreRayon(rayonsVus()[0]);
      const envies = [], v = game.visite; game.visite = 1;
      for (let i = 0; i < 40; i++) { tireEnvie(null); (game.envie || []).forEach(it => envies.push(outilEnvie(it))); }
      game.visite = v; game.envie = null;
      return { tabs: rayonsVus(), vus, envies, aide: attendu()[0] }; });
    for (const [cl, interdit, nom] of [['papa', FEMME, 'maquillage'], ['fille', HOMME, 'barbier'], ['mamie', HOMME, 'barbier'], ['ours', [...FEMME.filter(t => !/^tampon|paillettes|fer|barrette|fleur|noeud/.test(t)), ...HOMME], 'maquillage ni barbier']]) {
      await go(`c=${cl}&s=dents`);
      const h = await revue(), mauvais = [...new Set([...h.vus, ...h.envies, h.aide].filter(t => interdit.includes(t)))];
      if (!mauvais.length && h.vus.length >= 20) ok(`${cl} : rayons ${h.tabs.join(' ')}, ${new Set(h.envies).size} sortes d'envies, pas de ${nom}`);
      else bad(`${cl} : ${JSON.stringify({ tabs: h.tabs, mauvais, n: h.vus.length })}`);
    }
    const ic = await ev(() => $$('.onglet').map(b => b.textContent).join(''));
    await go('c=papa&s=aucun&e=rouge:rose,tampon:coeur');
    if (await ev(() => game.envie === null)) ok('envie forcée de maquillage pour le papa : écartée'); else bad('envie forcée : ' + JSON.stringify(await ev(() => game.envie)));
    // le parcours du papa : envie rasé + moustache + chapeau
    await go('c=papa&s=aucun&e=rase,moustache,chapeau:chapeau');
    const c = await ev(() => C()), L = () => ev(() => { const L = game.look; return { savon: L.savon, mousse: L.mousse.filter(b => b.on).length, faits: [...L.faits],
      cire: L.cire, apres: L.apres, gel: L.gelP, poses: L.poses.map(o => o.k), envie: game.envieFaite, refus: game.refus }; });
    const tabs = await ev(() => $$('.onglet').map(b => b.dataset.r + b.textContent));
    if (tabs.some(t => t.startsWith('barbier')) && !tabs.some(t => t.startsWith('maquillage'))) ok('papa : rayons ' + tabs.join(' ')); else bad('rayons du papa : ' + tabs);
    await tab('barbier');
    const j0 = await P(c.rasage[0][0], c.rasage[0][1]), j1 = await P(c.rasage[1][0], c.rasage[1][1]), jr = await ev(w => pw(w), c.rasage[0][2]);
    const zig = (q, r, n) => { const a = []; for (let i = 0; i < n; i++) a.push({ x: q.x + (i % 2 ? r : -r), y: q.y + (i % 3 - 1) * r * .5 }); return a; };
    await geste('blaireau', [j0, ...zig(j0, jr * .6, 4)]);
    if ((await L()).refus === 1 && !(await L()).mousse) ok('blaireau sec sur la joue : il secoue la tête (le bol sautille)'); else bad('blaireau sec : ' + JSON.stringify(await L()));
    const bol = await ev(() => { const r = $('img', toolEl('bol')).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await geste('blaireau', [bol, j0, ...zig(j0, jr * .8, 10), j1, ...zig(j1, jr * .8, 10)], 4);
    const l1 = await L();
    if (l1.savon && l1.mousse >= 10 && l1.faits.includes('mousse')) ok(`blaireau trempé dans le bol : mousse sur les joues (${l1.mousse} flocons)`); else bad('mousse : ' + JSON.stringify(l1));
    await geste('rasoir', [j0, ...zig(j0, jr * .8, 10), j1, ...zig(j1, jr * .8, 10)], 4);
    const l2 = await L();
    if (!l2.mousse && l2.faits.includes('rase')) ok('rasoir : la mousse part par bandes, rasé de près'); else bad('rasoir : ' + JSON.stringify(l2));
    await geste('rasoir', [j0, ...zig(j0, jr, 3)]);
    if ((await L()).refus === 1) ok('rasoir sans mousse : pas de « non », le blaireau sautille'); else bad('rasoir sans mousse refusé');
    // la serviette chaude essuie la mousse restante
    await geste('blaireau', [bol, j1, ...zig(j1, jr * .8, 4)], 4);
    await geste('serviette', [await P(c.visage[0], c.visage[1])]); await p.waitForTimeout(1400);
    const l3 = await L();
    if (l3.faits.includes('serviette') && !l3.mousse) ok('serviette chaude sur le visage : vapeur, la mousse est essuyée'); else bad('serviette : ' + JSON.stringify(l3));
    { const g = await grab('apres'); await p.mouse.move(g.x, g.y); await p.mouse.down();
      for (const q of [j0, j1]) for (let i = 0; i < 4; i++) { await p.mouse.move(q.x - g.dx + (i % 2 ? 10 : -10), q.y - g.dy, { steps: 3 }); await p.waitForTimeout(290); }
      await p.mouse.up(); await p.waitForTimeout(400); }
    const l4 = await L();
    if (l4.faits.includes('frais') && await ev(() => $$('.glint', clientEl).length === 2)) ok(`après-rasage tapoté : les joues brillent (${l4.apres})`); else bad('après-rasage : ' + JSON.stringify(l4.apres));
    const m0 = await P(...c.moustache[0]), m1 = await P(...c.moustache[1]), mr = await ev(w => pw(w), 3);
    await geste('cire', [m0, ...zig(m0, mr, 10), m1, ...zig(m1, mr, 10)], 4);
    const l5 = await L();
    if (l5.faits.includes('moustache') && await ev(() => $$('.pointe', clientEl).length === 2)) ok('cire : la moustache frise aux deux bouts'); else bad('cire : ' + JSON.stringify(l5.cire));
    // gel (rayon coiffure)
    await tab('coiffure');
    const v = c.visage, hp = await cheveuxPt(v[0], v[1] - v[3] * 1.8);
    await geste('gel', [hp, ...zig(hp, jr * 1.2, 14)], 4);
    if ((await L()).faits.includes('gel')) ok('gel frotté sur les cheveux : ils brillent'); else bad('gel : ' + (await L()).gel);
    // chapeau (rayon 🎩) : lâché sur le visage, il va sur le sommet de la tête
    await tab('deco');
    await geste('chapeau', [await P(v[0], v[1])]); await p.waitForTimeout(600);
    const ch = await ev(() => { const o = game.look.poses.find(o => o.k === 'chapeau'); if (!o) return null; const r = o.node.getBoundingClientRect(), t = pt(C().visage[0], sommet());
      return { bas: r.bottom - t.y, h: r.height }; });
    if (ch && ch.bas > 0 && ch.bas < ch.h * .5) ok('chapeau : posé sur le haut de la tête'); else bad('chapeau : ' + JSON.stringify(ch));
    const e = await ev(() => ({ faite: game.envieFaite, ok: $$('#envie .item.ok').length, dore: $('#envie').classList.contains('faite') }));
    if (e.faite && e.ok === 3 && e.dore) ok('envie (rasé, moustache, chapeau) exaucée : 3 étoiles, bulle dorée'); else bad('envie : ' + JSON.stringify(e));
    await geste('casquette', [await P(v[0], v[1] - v[3])]); await p.waitForTimeout(500);
    if (JSON.stringify((await L()).poses.filter(k => /chapeau|casquette/.test(k))) === '["casquette"]') ok('casquette : remplace le chapeau'); else bad('chapeaux : ' + (await L()).poses);
    await tab('bijoux');
    await geste('cravate', [await P(50, 60)]); await p.waitForTimeout(500);
    await geste('lunettes-noires', [await P(50, 40)]); await p.waitForTimeout(500);
    const ps = (await L()).poses;
    if (ps.includes('cravate') && ps.includes('lunettes-noires')) ok('cravate et lunettes noires à leur place'); else bad('bijoux homme : ' + ps);
    await geste('papillon', [await P(50, 60)]); await p.waitForTimeout(500);
    const ps2 = (await L()).poses;
    if (ps2.includes('papillon') && !ps2.includes('cravate')) ok('nœud papillon : remplace la cravate'); else bad('cou : ' + ps2);
    const aide = await ev(() => attendu()[0]);
    if (!FEMME.includes(aide)) ok('aide 👆 : ' + aide); else bad('aide de maquillage : ' + aide);
    await p.click('#miroir-btn'); await p.waitForTimeout(500);
    const m = await ev(() => ({ pointes: $$('.miroir .reflet .pointe').length, chap: $$('.miroir .reflet .chapeau').length }));
    if (m.pointes === 2 && m.chap === 1) ok('miroir : il se voit moustache frisée et casquette'); else bad('miroir : ' + JSON.stringify(m));
  }

  // une visite complète en vrais gestes : coiffure (vignette), vaporisateur + sèche-cheveux, fer, craie, accessoire, fard, blush, rouge,
  // mascara, coton, tampon, bijou, paillettes ; l'envie reproduite ; le miroir ; le client suivant
  if (want('beaute')) {
    console.log('beauté : coiffure, maquillage, bijoux, envie, miroir'); await go('c=fille&s=aucun&e=coupe:couettes,acc:fleur,rouge:rose');
    const c = await ev(() => C()), v = c.visage, L = () => ev(() => { const L = game.look; return { coupe: L.coupe, mouille: L.mouille, seche: L.seche,
      boucles: L.boucles.length, craie: L.craie, fard: L.fard, blush: L.blush, rouge: L.rouge, cils: L.cilsP, tampons: L.tampons, pail: L.paillettes,
      poses: L.poses.map(o => o.k), faits: [...L.faits], envie: game.envieFaite }; });
    if ((await state()).phase === 'beaute' && await ev(() => !document.querySelector('.onglet[data-r="proprete"]') && game.tab === 'coiffure' && $('#envie').classList.contains('on')))
      ok('sans soin : beauté tout de suite (rayon coiffure, pas de 🧼), envie montrée'); else bad('début de la beauté');
    // coiffure : une tape sur la vignette
    await p.click('.outil[data-tool="coupe-1"]'); await p.waitForTimeout(900);
    if ((await L()).coupe === 'couettes' && await ev(() => $('.coupe', clientEl).classList.contains('on') && !!$('.visage.on', clientEl))) ok('vignette : couettes, le visage garde son expression');
    else bad('coiffure pas changée : ' + (await L()).coupe);
    await p.waitForTimeout(300);
    // vaporisateur puis sèche-cheveux
    const hp = await cheveuxPt(v[0], v[1] - v[3] * 1.6), hl = await cheveuxPt(v[0] - v[2] * 1.2, v[1]);
    { const g = await grab('spray'); await p.mouse.move(g.x, g.y); await p.mouse.down();
      for (let i = 0; i < 8; i++) { await p.mouse.move(hp.x - g.dx + (i % 2 ? 12 : -12), hp.y - g.dy, { steps: 3 }); await p.waitForTimeout(140); }
      await p.mouse.up(); await p.waitForTimeout(400); }
    const m1 = (await L()).mouille;
    const zz = []; for (let i = 0; i < 14; i++) zz.push({ x: hp.x + (i % 2 ? 40 : -40), y: hp.y + (i % 3) * 10 });
    await geste('secheur', zz, 4);
    const l1 = await L();
    if (m1 > .5 && l1.seche && !l1.mouille) ok(`vaporisateur : mouillés (${m1.toFixed(2)}) ; sèche-cheveux : secs`); else bad('mouiller/sécher : ' + m1 + ' ' + JSON.stringify(l1));
    // fer à boucler sur deux mèches
    await geste('fer', [hl, { x: hl.x, y: hl.y + 30 }, { x: hl.x, y: hl.y + 60 }, hp, { x: hp.x + 30, y: hp.y }, { x: hp.x + 60, y: hp.y + 10 }], 8);
    const nb = (await L()).boucles;
    if (nb >= 2) ok(`fer : ${nb} boucles`); else bad('fer : ' + nb + ' boucle(s)');
    // peigne : défait une boucle
    const b0 = await ev(() => { const b = game.look.boucles[0]; return pt(b.x, b.y); });
    await geste('peigne', [{ x: b0.x, y: b0.y - 20 }, b0, { x: b0.x, y: b0.y + 20 }]);
    if ((await L()).boucles === nb - 1) ok('peigne : la boucle touchée est défaite'); else bad('peigne : ' + (await L()).boucles);
    // craie + accessoire
    await tab('deco');
    const fr = []; for (let i = 0; i < 12; i++) fr.push({ x: hl.x + (i % 2 ? 15 : -15), y: hl.y + i * 4 });
    await geste('craie-bleu', fr, 4);
    const ca = await ev(() => { const x = game.look.cvCraie.getContext('2d').getImageData(0, 0, TOILE, game.look.cvCraie.height).data; let n = 0; for (let i = 3; i < x.length; i += 4) if (x[i] > 20) n++; return n; });
    if ((await L()).craie.bleu >= .5 && ca > 50) ok(`craie bleue : la mèche se colore (${ca} px peints, rien hors des cheveux)`); else bad('craie : ' + JSON.stringify((await L()).craie) + ' ' + ca);
    const tete = await P(v[0] + 4, v[1] - v[3] * 2.2);
    await geste('fleur', [tete]); await p.waitForTimeout(600);
    const fl = await ev(() => { const o = game.look.poses.find(o => o.k === 'fleur'); if (!o) return null; const q = pc(o.x, o.y); return cheveu(q.x, q.y); });
    if (fl) ok('fleur : accrochée sur les cheveux'); else bad('fleur : ' + fl);
    // maquillage
    await tab('maquillage');
    const godet = col => ev(col => { const r = $('img', toolEl('palette')).getBoundingClientRect(), g = GODETS.find(g => g[0] === col); return { x: r.left + r.width * g[1], y: r.top + r.height * g[2] }; }, col);
    const lid = await P(c.paupieres[0][0], c.paupieres[0][1]), lw = await ev(w => pw(w), c.paupieres[0][2]);
    await geste('pinceau', [lid, { x: lid.x + lw, y: lid.y }]);
    if ((await state()).refus === 1) ok('pinceau sec sur les yeux : il secoue la tête'); else bad('pinceau sec accepté');
    const pal = await godet('violet');
    const zig = (q, r, n) => { const a = []; for (let i = 0; i < n; i++) a.push({ x: q.x + (i % 2 ? r : -r), y: q.y }); return a; };
    await geste('pinceau', [pal, lid, ...zig(lid, lw * .7, 10)], 4);
    const lid2 = await P(c.paupieres[1][0], c.paupieres[1][1]);
    await geste('pinceau', [lid2, ...zig(lid2, lw * .7, 8)], 4);
    const l2 = await L();
    if (l2.fard.violet >= .5 && l2.faits.includes('fard')) ok('fard : pinceau trempé (violet), frotté sur les paupières'); else bad('fard : ' + JSON.stringify(l2.fard));
    const joue = await P(c.joues[0][0], c.joues[0][1]), jr = await ev(w => pw(w), c.joueR);
    await geste('gros-pinceau', [await godet('peche'), joue, ...zig(joue, jr, 10)], 4);
    if ((await L()).faits.includes('blush')) ok('blush : gros pinceau trempé, frotté sur la joue'); else bad('blush : ' + JSON.stringify((await L()).blush));
    const lv = await P(c.levres[0], c.levres[1]), lr = await ev(w => pw(w), c.levres[2] * .35);
    await geste('levres-rose', [lv, ...zig(lv, lr, 12)], 4);
    if ((await L()).rouge.rose >= .5) ok('rouge à lèvres rose : frotté sur les lèvres'); else bad('rouge : ' + JSON.stringify((await L()).rouge));
    const y1 = await P(c.cils[0][0], c.cils[0][1]), y2 = await P(c.cils[1][0], c.cils[1][1]), ow = await ev(w => pw(w), c.oeil * .4);
    await geste('mascara', [y1, ...zig(y1, ow, 8), y2, ...zig(y2, ow, 8)], 4);
    if ((await L()).cils.every(x => x >= 1)) ok('mascara : les cils ont poussé'); else bad('mascara : ' + (await L()).cils);
    const px = () => ev(() => { const x = game.look.cvFard.getContext('2d').getImageData(0, 0, TOILE, game.look.cvFard.height).data; let n = 0; for (let i = 3; i < x.length; i += 4) if (x[i] > 25) n++; return n; });
    const avant = await px(); await geste('coton', [joue, ...zig(joue, jr, 10)], 4); const apres = await px();
    if (apres < avant * .9) ok(`coton : efface (${avant} → ${apres} px)`); else bad(`coton : ${avant} → ${apres}`);
    // bijoux, tampon, paillettes
    await tab('bijoux');
    await geste('lunettes', [await P(50, 50)]); await p.waitForTimeout(500);
    await geste('tampon-etoile', [joue]); await p.waitForTimeout(600);
    { const g = await grab('paillettes'); await p.mouse.move(g.x, g.y); await p.mouse.down();
      for (let i = 0; i < 6; i++) { await p.mouse.move(hp.x - g.dx + (i % 2 ? 20 : -20), hp.y - g.dy + 20, { steps: 3 }); await p.waitForTimeout(140); }
      await p.mouse.up(); await p.waitForTimeout(300); }
    const l3 = await L();
    if (l3.poses.includes('lunettes') && l3.tampons.etoile && l3.pail >= 2) ok('lunettes à leur place, tampon étoile sur la joue, paillettes'); else bad('bijoux : ' + JSON.stringify(l3));
    // les lunettes posées se déplacent : sorties du client, elles tombent (enlevées)
    { const r = await ev(() => { const o = game.look.poses.find(o => o.k === 'lunettes'), b = o.node.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      await p.mouse.move(r.x, r.y); await p.mouse.down(); await p.mouse.move(r.x + W, r.y, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(500);
      if (!(await L()).poses.includes('lunettes')) ok('lunettes sorties du client : enlevées'); else bad('lunettes pas enlevées'); }
    // l'envie (couettes + fleur + rouge rose) est reproduite → grosse joie
    const e = await ev(() => ({ faite: game.envieFaite, ok: $$('#envie .item.ok').length }));
    if (e.faite && e.ok === 3) ok('envie reproduite : 3 étoiles, grosse joie'); else bad('envie : ' + JSON.stringify(e));
    // le miroir
    await p.click('#miroir-btn'); await p.waitForTimeout(500);
    const m = await ev(() => ({ phase: game.phase, reflet: !!document.querySelector('.miroir .reflet .coupe.on'), cv: $$('.miroir .reflet canvas').length }));
    if (m.phase === 'fin' && m.reflet && m.cv === 2) ok('miroir : il se voit avec sa coiffure et son maquillage'); else bad('miroir : ' + JSON.stringify(m));
    await p.waitForFunction(() => (game.phase === 'beaute') && game.visite === 2, null, { timeout: 9000 }).catch(() => {});
    const st = await state();
    if (st.client !== 'fille' && st.phase === 'beaute' && await ev(() => !document.querySelector('.miroir') && !$$('.coupe.on', clientEl).length))
      ok('client suivant : ' + st.client + ' (' + st.phase + '), miroir rangé'); else bad('pas de client suivant : ' + JSON.stringify(st));
  }

  // 4 clients d'affilée, chaque soin joué en gestes souris d'après attendu() (ce que montrerait la main 👆), puis un bijou et le miroir.
  // Durée d'un soin = chemin parcouru par le doigt / 60 vmin/s (un doigt d'enfant qui frotte) + le temps des pschitts.
  // Après chaque client : outils rentrés dans leur case ET encore glissables, rien qui traîne (miroir, effets).
  if (want('suite')) {
    console.log('4 clients d\'affilée');
    await go('r=1');
    const VMIN = Math.min(W, H) / 100, SPEED = 60 * VMIN, durees = {}, cible = () => ev(() => { const a = attendu(); return a && [a[0], a[1] instanceof Element ? 'tube' : a[1]]; });
    let chemin = 0, fixe = 0;
    async function trace(t, pts, steps = 6, pause = 0) {
      const g = await grab(t); let last = { x: g.x + g.dx, y: g.y + g.dy };
      await p.mouse.move(g.x, g.y); await p.mouse.down();
      for (const q of pts) { chemin += Math.hypot(q.x - last.x, q.y - last.y); last = q; await p.mouse.move(q.x - g.dx, q.y - g.dy, { steps }); if (pause) await p.waitForTimeout(pause); }
      await p.mouse.up(); await p.waitForTimeout(250);
    }
    for (let v = 1; v <= 4; v++) {
      const c0 = await state(), liste = await ev(() => game.liste.slice()); let soin = null, n = 0;
      const reste = () => ev(() => game.liste.some(s => !game.faits.has(s)));
      while (await reste() && n++ < 40) {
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
        if (after.faits.includes(soin)) (durees[soin] = durees[soin] || []).push(+(chemin / SPEED + fixe).toFixed(1));
        if (JSON.stringify(await cible()) === before && await reste()) await p.waitForTimeout(100);
      }
      const st = await state();
      if (!liste.every(s => st.faits.includes(s))) { bad(`client ${v} (${c0.client}) : soins pas finis ${st.faits}/${liste}`); break; }
      await p.waitForFunction(() => game.phase === 'beaute', null, { timeout: 5000 });
      await p.click('.onglet[data-r="bijoux"]'); await p.waitForTimeout(300);
      await trace('lunettes', [await P(50, 45)]); await p.waitForTimeout(500);
      const lun = await ev(() => game.look.poses.some(o => o.k === 'lunettes'));
      if (!lun) bad(`client ${v} : lunettes pas posées`);
      await p.click('#miroir-btn');
      await p.waitForFunction(() => game.phase === 'fin', null, { timeout: 6000 }).catch(() => {});
      const t0 = Date.now();
      await p.waitForFunction(v => (game.phase === 'beaute') && game.visite === v + 1, v, { timeout: 9000 }).catch(() => {});
      const fete = (Date.now() - t0) / 1000 * 3;   // timeScale 3
      const chk = await ev(() => ({ phase: game.phase, client: game.client,
        coinces: $$('.outil', etagereEl).filter(n => { const d = Draggable.get(n); return !n.classList.contains('fixe') && (!d || !d.enabled()); }).map(n => n.dataset.tool),
        miroir: $$('.miroir').length }));
      await p.waitForTimeout(400);
      const loin = await ev(() => $$('.outil', etagereEl).filter(n => Math.abs(gsap.getProperty(n, 'x')) > 1 || Math.abs(gsap.getProperty(n, 'y')) > 1).map(n => n.dataset.tool));
      if (chk.phase === 'beaute' && !chk.coinces.length && !loin.length && !chk.miroir && fete < 7)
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
    await ev(() => { game.liste.forEach(s => game.faits.add(s)); ouvreRayon('coiffure'); fin(); });
    await p.waitForTimeout(150);
    const g3 = await grab('secheur'); await p.mouse.move(g3.x, g3.y); await p.mouse.down(); await p.mouse.move(g3.x - 200, g3.y, { steps: 5 });
    await p.waitForFunction(() => (game.phase === 'beaute') && game.visite === 2, null, { timeout: 9000 }).catch(() => {});
    await p.mouse.up(); await p.waitForTimeout(400);
    const ok3 = await ev(() => (game.phase === 'beaute') && $$('.outil', etagereEl).every(n => n.classList.contains('fixe') || (Draggable.get(n) && Draggable.get(n).enabled())));
    if (ok3) ok('outil tenu pendant la fête : client suivant normal'); else bad('fête + outil tenu');
  }

  if (want('aide')) {
    console.log('aide 👆');
    await go('c=papa&s=barbe,dents,visage');
    await ev(() => { gsap.globalTimeline.timeScale(20); }); await p.waitForTimeout(800);
    const seul = await ev(() => ({ nudge: document.querySelector('.tk-help').classList.contains('tk-nudge'), main: !!document.querySelector('.tk-hand') }));
    if (seul.nudge && !seul.main) ok('après 10 s : seul le bouton bouge, aucune aide toute seule'); else bad('aide seule : ' + JSON.stringify(seul));
    for (const etat of ['soins', 'beauté']) {
      if (etat === 'beauté') await ev(() => { game.liste.forEach(s => game.faits.add(s)); beaute(); });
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
