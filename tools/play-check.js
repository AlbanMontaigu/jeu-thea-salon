// Joue chaque soin une fois en gestes réels (souris : appui, glisser, lâcher ; aucun raccourci), puis la beauté (coiffure, maquillage,
// bijoux, envie), le guide (un objectif à la fois, ordre libre) et la fin automatique (bravo, client suivant sans tape). node tools/play-check.js [--size 1280x800] [--only dents,cheveux,visage,barbe,refus,ordre,rayons,homme,garcon,beaute,suite,robuste,choix,aide]
// [--client maman] : le client de « dents » (fille par défaut), de « cheveux » (mamie par défaut) et de « beaute » (fille par défaut, genre femme) ; « garcon » : chaque client de ce genre
// 2>&1 | tail -20   → dernière ligne VERDICT: OK|FAIL
const { start } = require('./serve');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const [W, H] = (arg('--size') || '1280x800').split('x').map(Number);
const ONLY = arg('--only') ? arg('--only').split(',') : null;
const fails = [], ok = m => console.log('  ok', m), bad = m => { fails.push(m); console.log('  ÉCHEC', m); };
const want = k => !ONLY || ONLY.includes(k);
const CLIENT = arg('--client');

(async () => {
  const s = await start(), p = await s.browser.newPage({ viewport: { width: W, height: H } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' @' + String(e.stack || '').split('\n').slice(1, 4).join(' <')));
  const ev = (f, a) => p.evaluate(f, a);
  const go = async hash => { await p.goto(s.url + '#' + hash + '&r=' + Math.random()); await p.waitForFunction(() => game.phase === 'beaute'); await ev(() => { gsap.globalTimeline.timeScale(3); game.refus = 0; }); };
  const tab = async r => { await p.click(`.onglet[data-r="${r}"]`); await p.waitForTimeout(350); };
  // un point des cheveux (le plus proche du point x, y en % du client) → écran
  const cheveuxPt = (x, y) => ev(([x, y]) => { const h = presCheveu(pc(x, y), R(40)); return h && cvEcran(h); }, [x, y]);
  // point du client (% de son image) → écran
  const P = (x, y) => ev(([x, y]) => pt(x, y), [x, y]);
  // décalage entre le doigt (milieu de l'outil) et sa pointe
  // l'outil est dans un autre rayon : on tape d'abord son onglet (comme un enfant qui le cherche)
  const grab = async t => { const r = await ev(t => !toolEl(t) && rayonDe(t), t); if (r) await tab(r); return grab0(t); };
  const grab0 = t => ev(t => { const n = toolEl(t), r = n.getBoundingClientRect(), q = tipOf(n);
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
    const cl = CLIENT || 'fille'; console.log(`dents (${cl})`); await go(`c=${cl}&s=dents`);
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
    const cl = CLIENT || 'mamie'; console.log(`cheveux (${cl})`); await go(`c=${cl}&s=cheveux`);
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
    await tab('coiffer');
    const g0 = await grab('peigne'); await p.mouse.move(g0.x, g0.y); await p.mouse.down();
    for (const q of [await P(z[0], z[1] - 8), await P(z[0], z[1])]) await p.mouse.move(q.x - g0.dx, q.y - g0.dy, { steps: 8 });
    // Observer le déplacement réel sur toute l'animation, pas un instant à 60 ms (GSAP ×3).
    await ev(() => {
      const b = tabEl('barbier'), y = b.getBoundingClientRect().top;
      window.sautBarbier = 0;
      window.mesureBarbier = new MutationObserver(() => {
        window.sautBarbier = Math.max(window.sautBarbier, y - b.getBoundingClientRect().top);
      });
      window.mesureBarbier.observe(b, { attributes: true, attributeFilter: ['style'] });
    });
    await p.mouse.up(); await p.waitForTimeout(460);
    const saute = await ev(() => { window.mesureBarbier.disconnect(); return window.sautBarbier > 1; });
    if ((await state()).refus === 0 && saute) ok('peigne avant les ciseaux : pas de « non », l\'onglet barbier (où sont les ciseaux) sautille'); else bad('peigne sur barbe hirsute : ' + JSON.stringify({ refus: (await state()).refus, saute }));
    const ms = await ev(() => game.barbe.meches.map(m => [m.x, m.y]));
    const pts = []; for (const [x, y] of ms) pts.push(await P(x, y));
    await geste('ciseaux', pts, 6);
    if (await ev(() => game.barbe.coupee)) ok(`ciseaux : ${ms.length} mèches coupées`); else bad('mèches restantes');
    for (let i = 0; i < 4 && !(await state()).faits.includes('barbe'); i++) await geste('peigne', [await P(z[0], z[1] - 9), await P(z[0], z[1] + 9)], 10);
    if ((await state()).faits.includes('barbe')) ok('barbe peignée'); else bad('barbe pas peignée');
  }

  if (want('refus')) {
    console.log('mauvais outil'); await go('c=papa&s=barbe,dents');
    const q = await P(50, 30), home = await grab('gant');
    await geste('gant', [q]); await p.waitForTimeout(500);
    const back = await grab('gant');
    if ((await state()).refus === 1 && Math.abs(back.x - home.x) < 2 && Math.abs(back.y - home.y) < 2) ok('gant sur papa sans tache : non, et le gant revient'); else bad('mauvais outil mal refusé');
    const g = await grab('ciseaux'); await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(400);
    const g2 = await grab('ciseaux');
    if (Math.abs(g2.x - g.x) < 2 && (await state()).refus === 1) ok('une tape ne déplace pas l\'outil'); else bad('la tape a déplacé l\'outil');
  }

  // aucun ordre imposé : soins dans un autre ordre que leur définition, aller-retour coiffure ↔ propreté en plein soin,
  // le guide reste sur son objectif (un objectif fait en avance est compté et sauté), fin automatique ; puis l'ordre inverse
  if (want('ordre')) {
    const tubeC = async () => { await grab('tube'); return ev(() => { const r = toolEl('tube').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); };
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
    const faits = () => ev(() => game.phase === 'beaute' && game.visite === 1 ? [...game.faits] : game.dernier.faits);
    const bulle = () => ev(() => guideEl.dataset.k);

    console.log('ordre libre (fille) : visage → dents → cheveux, aller-retour coiffure');
    await go('c=fille&s=dents,cheveux,visage&e=aucune');
    const t0 = await ev(() => ({ tabs: $$('.onglet', ongletsEl).map(b => b.dataset.r), tab: game.tab, k: guideEl.dataset.k, on: guideEl.classList.contains('montre'), miroir: !!$('#miroir-btn') }));
    if (t0.tabs.join() === 'laver,coiffer,teinture,maquillage,parures,tampons' && t0.tab === 'laver' && t0.k === 'soin:dents' && t0.on && !t0.miroir) ok('dès l\'arrivée : 6 rayons ouverts (laver d\'abord), le chaton montre les dents, pas de miroir'); else bad('arrivée : ' + JSON.stringify(t0));
    await tache(0);
    await tab('coiffer'); await mouille();                          // en plein visage : le spray du rayon coiffer mouille les nœuds
    await tab('laver');
    const mi = await ev(() => ({ t: game.visage.taches[0].fait, m: game.cheveux.mouille, refus: game.refus }));
    if (mi.t && mi.m && !mi.refus) ok('aller-retour coiffer ↔ laver : tache effacée et cheveux mouillés gardés, aucun « non »'); else bad('aller-retour : ' + JSON.stringify(mi));
    await visage();
    const k1 = await bulle(), f0 = await faits();
    if (k1 === 'soin:dents' && f0.join() === 'visage') ok('visage fait en avance : compté, le chaton reste sur les dents'); else bad('visage en avance : ' + k1 + ' ' + f0);
    await dents();
    if (await bulle() === 'soin:cheveux') ok('dents faites : le chaton passe aux cheveux (le visage, déjà fait, est sauté)'); else bad('après les dents : ' + await bulle());
    await peigne();
    const f1 = await faits(), fin1 = await ev(() => ({ phase: game.phase, fetes: game.fetes, e: $('.expr.on', clientEl).dataset.e }));
    if (f1.join() === 'visage,dents,cheveux' && fin1.fetes === 1 && (fin1.phase !== 'beaute' || fin1.e === 'ravi')) ok('visage → dents → cheveux : tout propre, la fête part toute seule'); else bad('ordre 1 : ' + f1 + ' ' + JSON.stringify(fin1));
    await p.waitForFunction(() => game.visite === 2 && game.phase === 'beaute', null, { timeout: 6000 }).catch(() => {});
    if (await ev(() => game.visite === 2 && game.fetes === 1 && game.client !== 'fille')) ok('client suivant arrivé sans tape, une seule fête'); else bad('pas de client suivant : ' + await ev(() => game.visite + ' ' + game.fetes));

    console.log('ordre inverse (mamie) : cheveux → dents → visage, coiffure avant les soins');
    await go('c=mamie&s=visage,dents,cheveux&e=aucune');
    await tab('maquillage'); await tab('coiffer');
    await mouille(); await peigne(); await dents(); await visage();
    const f2 = await faits(), r2 = await ev(() => game.refus + (game.phase === 'beaute' ? 100 : 0));
    if (f2.join() === 'cheveux,dents,visage' && !r2) ok('cheveux → dents → visage, sans aucun refus'); else bad('ordre 2 : ' + f2 + ' refus ' + r2);
    await go('c=ours&s=cheveux&e=aucune');
    await tab('coiffer'); await p.click('.outil[data-tool="coupe-1"]'); await p.waitForTimeout(1200);
    if ((await faits()).includes('cheveux')) ok('nouvelle coupe sur cheveux emmêlés : les nœuds partent avec'); else bad('coupe + nœuds');

    // objectifs dans le désordre : la 2e chose de l'envie d'abord, puis le souci, puis la 1re ; la fête vient avec le dernier
    console.log('objectifs dans le désordre (fille) : lunettes, visage, fleur');
    await go('c=fille&s=visage&e=acc:fleur,bijou:lunettes');
    await tab('parures'); await geste('lunettes', [await P(50, 50)]); await p.waitForTimeout(500);
    const d1 = await ev(() => ({ k: guideEl.dataset.k, ok: game.envie.map(it => !!it.ok) }));
    if (d1.k === 'soin:visage' && d1.ok.join() === 'false,true') ok('lunettes en avance : comptées, le chaton montre toujours le visage'); else bad('lunettes en avance : ' + JSON.stringify(d1));
    await tab('laver'); await visage(); await p.waitForTimeout(900);
    if (await bulle() === 'envie:acc:fleur') ok('visage fait : le chaton saute les lunettes (déjà faites) et montre la fleur'); else bad('après le visage : ' + await bulle());
    await tab('parures');
    const vf = await ev(() => C().visage);
    await geste('fleur', [await P(vf[0] + 4, vf[1] - vf[3] * 2.2)]); await p.waitForTimeout(300);
    const d3 = await ev(() => ({ phase: game.phase, fetes: game.fetes, k: guideEl.dataset.k }));
    if (d3.phase !== 'beaute' && d3.fetes === 1) ok('fleur posée : tout est fait, fête (une seule)'); else bad('fin dans le désordre : ' + JSON.stringify(d3));
    await p.waitForFunction(() => game.visite === 2 && game.phase === 'beaute', null, { timeout: 6000 }).catch(() => {});
    if (await ev(() => game.visite === 2 && game.fetes === 1 && guideEl.classList.contains('montre') && !!guideEl.dataset.k)) ok('client suivant : le chaton montre déjà son premier objectif');
    else bad('client suivant : ' + await ev(() => JSON.stringify({ v: game.visite, f: game.fetes, k: guideEl.dataset.k })));
  }

  // le rangement des rayons (24/12/2026) : pour chaque client (tous ses soucis, puis aucun), aucun outil dans deux rayons, aucun rayon vide
  // ni de plus de 8 outils, chaque objectif possible (soins, chaque sorte d'envie de son genre) a son outil dans un rayon visible ;
  // à l'arrivée, le rayon ouvert est celui du premier objectif ; chaque onglet montre son icône peinte
  if (want('rayons')) {
    console.log('rayons : rangement, objectifs, rayon d\'arrivée, icônes');
    await go('c=fille&s=aucun');
    for (const cl of await ev(() => Object.keys(CLIENTS))) for (const s of ['tous', 'aucun']) {
      const soins = s === 'tous' ? await ev(cl => CLIENTS[cl].soins.join(','), cl) : 'aucun';
      await go(`c=${cl}&s=${soins}`);
      const r = await ev(() => {
        const vus = rayonsVus(), ou = {}, pb = [];
        const g = C().genre;
        if (vus.includes('maquillage') !== (g === 'femme') || vus.includes('barbier') !== (g === 'homme')) pb.push('rayons incompatibles : ' + g);
        if (g === 'garcon' && (!vus.includes('tampons') || !vus.includes('parures') || !vus.includes('teinture') || !outilsDe('coiffer').includes('gel'))) pb.push('rayons garçon incomplets');
        for (const k of vus) { const o = outilsDe(k); if (!o.length || o.length > 8) pb.push(`${k} : ${o.length} outils`); o.forEach(t => (ou[t] = ou[t] || []).push(k)); }
        Object.entries(ou).forEach(([t, ks]) => { if (ks.length > 1) pb.push(`${t} dans ${ks}`); });
        const outils = Object.keys(ou), manque = [];
        game.liste.forEach(s => SOINS[s].outils.forEach(t => { if (!outils.includes(t)) manque.push(s + ':' + t); }));
        const ch = choixEnvie(), sortes = ENVIES[genre()] || [];
        sortes.forEach(g => { if (!(ch[g] || []).length) manque.push('envie ' + g + ' impossible'); });
        sortes.forEach(g => (ch[g] || []).forEach(v => { const a = attenduBeaute([g, String(v)]); if (!a) { manque.push(`envie ${g}:${v} sans geste`); return; }
          [a[0], typeof a[1] === 'string' && a[1] !== 'tape' ? a[1] : null].filter(Boolean).forEach(t => { if (!outils.includes(t)) manque.push(`envie ${g}:${v} → ${t}`); }); }));
        const a = attendu(), but = a && rayonDe(a[0]);
        const icones = $$('.onglet', ongletsEl).map(b => { const i = $('img', b); const o = b.getBoundingClientRect(), q = i && i.getBoundingClientRect(); return !!(i && i.complete && i.naturalWidth && q.top >= o.top - 1 && q.bottom <= o.bottom + 1 && q.left >= o.left - 1 && q.right <= o.right + 1) || (b.classList.contains('emoji') && !!b.textContent); });
        return { vus, pb, manque, tab: game.tab, but, a: a && a[0], icones: icones.every(Boolean), emoji: $$('.onglet.emoji', ongletsEl).length };
      });
      if (!r.pb.length && !r.manque.length && r.tab === r.but && r.icones && !r.emoji) ok(`${cl} (${soins}) : ${r.vus.join(' ')} ; ouvert ${r.tab} (${r.a})`);
      else bad(`${cl} (${soins}) : ${JSON.stringify(r)}`);
    }
    // l'icône ne charge pas : l'onglet garde son emoji, jamais vide
    // (un contexte sans service worker : sinon le cache servirait les icônes malgré la route)
    const cx = await s.browser.newContext({ serviceWorkers: 'block', viewport: { width: W, height: H } }), p2 = await cx.newPage();
    p2.on('pageerror', e => errs.push(e.message));
    await p2.route('**/art/rayon-*.webp', rt => rt.abort());
    await p2.goto(s.url + '#c=fille&s=dents'); await p2.waitForFunction(() => game.phase === 'beaute'); await p2.waitForTimeout(400);
    const vide = await p2.evaluate(() => $$('.onglet', ongletsEl).filter(b => !b.classList.contains('emoji') || !b.textContent.trim()).map(b => b.dataset.r));
    if (!vide.length) ok('icônes absentes : chaque onglet montre son emoji'); else bad('onglets vides sans icône : ' + vide);
    await cx.close();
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
    const neutre = [...FEMME.filter(t => !/^tampon|paillettes|fer|barrette|fleur|noeud/.test(t)), ...HOMME];
    const garcon = [...FEMME.filter(t => !/^tampon|paillettes/.test(t)), ...await ev(() => ONGLETS.barbier.outils)];
    for (const [cl, g] of await ev(() => Object.entries(CLIENTS).map(([id,c]) => [id,c.genre]))) {
      const interdit = {homme:FEMME, femme:HOMME, neutre, garcon}[g];
      const nom = g === 'homme' ? 'maquillage' : g === 'femme' ? 'barbier' : 'maquillage ni barbier';
      await go(`c=${cl}&s=dents`);
      const h = await revue(), mauvais = [...new Set([...h.vus, ...h.envies, h.aide].filter(t => interdit.includes(t)))];
      if (!mauvais.length && h.vus.length >= 20) ok(`${cl} : rayons ${h.tabs.join(' ')}, ${new Set(h.envies).size} sortes d'envies, pas de ${nom}`);
      else bad(`${cl} : ${JSON.stringify({ tabs: h.tabs, mauvais, n: h.vus.length })}`);
    }
    const ic = await ev(() => $$('.onglet').map(b => b.textContent).join(''));
    await go('c=papa&s=aucun&e=rouge:rose,tampon:coeur');
    const ef = await ev(() => (game.envie || []).map(it => it[0]));
    if (ef.length && !ef.some(g => g === 'rouge' || g === 'tampon')) ok('envie forcée de maquillage pour le papa : écartée (une envie à lui à la place : ' + ef + ')'); else bad('envie forcée : ' + ef);
    // le parcours du papa : envie rasé + moustache + chapeau (et les dents, pour finir : l'envie faite en avance est comptée)
    await go('c=papa&s=dents&e=rase,moustache,chapeau:chapeau');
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
    await tab('coiffer');
    const v = c.visage, hp = await cheveuxPt(v[0], v[1] - v[3] * 1.8);
    await geste('gel', [hp, ...zig(hp, jr * 1.2, 14)], 4);
    if ((await L()).faits.includes('gel')) ok('gel frotté sur les cheveux : ils brillent'); else bad('gel : ' + (await L()).gel);
    // chapeau (rayon parures) : lâché sur le visage, il va sur le sommet de la tête
    await tab('parures');
    await geste('chapeau', [await P(v[0], v[1])]); await p.waitForTimeout(600);
    const ch = await ev(() => { const o = game.look.poses.find(o => o.k === 'chapeau'); if (!o) return null; const r = o.node.getBoundingClientRect(), t = pt(C().visage[0], sommet());
      return { bas: r.bottom - t.y, h: r.height }; });
    if (ch && ch.bas > 0 && ch.bas < ch.h * .5) ok('chapeau : posé sur le haut de la tête'); else bad('chapeau : ' + JSON.stringify(ch));
    const e = await ev(() => ({ faite: game.envieFaite, ok: game.envie.filter(it => it.ok).length, k: guideEl.dataset.k, phase: game.phase }));
    if (e.faite && e.ok === 3 && e.k === 'soin:dents' && e.phase === 'beaute') ok('envie (rasé, moustache, chapeau) faite en avance : comptée, le chaton montre encore les dents'); else bad('envie : ' + JSON.stringify(e));
    await geste('casquette', [await P(v[0], v[1] - v[3])]); await p.waitForTimeout(500);
    if (JSON.stringify((await L()).poses.filter(k => /chapeau|casquette/.test(k))) === '["casquette"]') ok('casquette : remplace le chapeau'); else bad('chapeaux : ' + (await L()).poses);
    await tab('parures');
    await geste('cravate', [await P(50, 60)]); await p.waitForTimeout(500);
    await geste('lunettes-noires', [await P(50, 40)]); await p.waitForTimeout(500);
    const ps = (await L()).poses;
    if (ps.includes('cravate') && ps.includes('lunettes-noires')) ok('cravate et lunettes noires à leur place'); else bad('bijoux homme : ' + ps);
    await geste('papillon', [await P(50, 60)]); await p.waitForTimeout(500);
    const ps2 = (await L()).poses;
    if (ps2.includes('papillon') && !ps2.includes('cravate')) ok('nœud papillon : remplace la cravate'); else bad('cou : ' + ps2);
    const aide = await ev(() => attendu()[0]);
    if (!FEMME.includes(aide)) ok('aide 👆 : ' + aide); else bad('aide de maquillage : ' + aide);
    // les dents en vrais gestes : c'était le dernier objectif → fête, client suivant
    await tab('laver');
    const tb = await ev(() => { const r = toolEl('tube').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const qb = await ev(() => pt(...boucheBox().slice(0, 2))), wb = await ev(() => pw(boucheBox()[2]));
    await geste('brosse', [tb]); await geste('brosse', [qb, ...frotte(qb, wb * .45, 16)], 5);
    if (await ev(() => guideEl.dataset.v === 'soin:dents/verre')) ok('dents brossées : la bulle montre le verre'); else bad('bulle après brossage : ' + await ev(() => guideEl.dataset.v));
    await geste('verre', [qb]); await p.waitForTimeout(1500);
    if (await ev(() => game.fetes === 1 && game.dernier.client === 'papa')) ok('papa : dents rincées, tout est fait → fête'); else bad('papa fin : ' + await ev(() => game.fetes));
  }

  // une visite complète en vrais gestes : coiffure (vignette), vaporisateur + sèche-cheveux, fer, teinture, accessoire, fard, blush, rouge,
  // mascara, coton, tampon, bijou, paillettes ; l'envie reproduite ; le miroir ; le client suivant
  // le petit garçon (genre garcon, 25/12/2026) : ses rayons (coiffer, teinture, parures d'homme, tampons ; jamais maquillage ni barbier),
  // vignette, vaporisateur + sèche-cheveux, gel, teinture, casquette, lunettes noires, cravate puis nœud papillon, paillettes, tampon ;
  // l'envie (coupe, casquette, tampon) faite → fête et client suivant tout seul. Chaque client de ce genre (lu dans CLIENTS).
  if (want('garcon')) {
    for (const cl of await ev(() => Object.keys(CLIENTS).filter(k => CLIENTS[k].genre === 'garcon'))) {
      await go(`c=${cl}&s=aucun`); const K2 = await ev(cl => CLIENTS[cl].coupes[2], cl);
      console.log(`petit garçon (${cl}) : coiffure, gel, teinture, parures, tampons, fête`);
      await go(`c=${cl}&s=aucun&e=coupe:${K2},chapeau:casquette,tampon:etoile`);
      const c = await ev(() => C()), v = c.visage, L = () => ev(() => { const L = game.look; return { coupe: L.coupe, mouille: L.mouille, seche: L.seche,
        gel: L.gelP, teinture: L.teinture, tampons: L.tampons, pail: L.paillettes, poses: L.poses.map(o => o.k), faits: [...L.faits] }; });
      const zig = (q, r, n) => { const a = []; for (let i = 0; i < n; i++) a.push({ x: q.x + (i % 2 ? r : -r), y: q.y + (i % 3 - 1) * r * .5 }); return a; };
      const tabs = await ev(() => rayonsVus().join(' '));
      if (tabs === 'coiffer teinture parures tampons') ok(`${cl} : rayons ${tabs}`); else bad(`${cl} : rayons ${tabs}`);
      await p.click('.outil[data-tool="coupe-2"]'); await p.waitForTimeout(900);
      if ((await L()).coupe === K2 && await ev(() => guideEl.dataset.k === 'envie:chapeau:casquette')) ok(`vignette : ${K2}, le chaton montre la casquette`); else bad(`coupe ${cl} : ${(await L()).coupe} ${await ev(() => guideEl.dataset.k)}`);
      const hp = await cheveuxPt(v[0], v[1] - v[3] * 1.6), hr = await ev(w => pw(w), 6);
      { const g = await grab('spray'); await p.mouse.move(g.x, g.y); await p.mouse.down();
        for (let i = 0; i < 8; i++) { await p.mouse.move(hp.x - g.dx + (i % 2 ? 12 : -12), hp.y - g.dy, { steps: 3 }); await p.waitForTimeout(140); }
        await p.mouse.up(); await p.waitForTimeout(400); }
      const m1 = (await L()).mouille;
      await geste('secheur', zig(hp, 40, 14), 4);
      const l1 = await L();
      if (m1 > .5 && l1.seche && !l1.mouille) ok('vaporisateur puis sèche-cheveux'); else bad('mouiller/sécher : ' + m1 + ' ' + JSON.stringify(l1));
      await geste('gel', [hp, ...zig(hp, hr, 14)], 4);
      if ((await L()).faits.includes('gel')) ok('gel : les cheveux brillent'); else bad('gel : ' + (await L()).gel);
      await tab('teinture');
      await geste('pinceau-teinture', [await ev(() => centreBac('rose'))]);
      await geste('pinceau-teinture', [hp, ...zig(hp, hr, 8)], 4);
      const ca = await ev(() => { const x = game.look.cvTeinture.getContext('2d').getImageData(0, 0, TOILE, game.look.cvTeinture.height).data; let n = 0; for (let i = 3; i < x.length; i += 4) if (x[i]) { if (!game.look.maskTeinture.data[i]) throw Error('hors masque'); n++; } return n; });
      if ((await L()).teinture.rose === true && ca > 50) ok(`teinture rose (${ca} px, rien hors des cheveux)`); else bad('teinture : ' + JSON.stringify((await L()).teinture) + ' ' + ca);
      await tab('parures');
      await geste('casquette', [await P(v[0], v[1])]); await p.waitForTimeout(600);
      const ch = await ev(() => { const o = game.look.poses.find(o => o.k === 'casquette'); if (!o) return null; const r = o.node.getBoundingClientRect(), t = pt(C().visage[0], sommet());
        return { bas: r.bottom - t.y, h: r.height }; });
      if (ch && ch.bas > 0 && ch.bas < ch.h * .5) ok('casquette : sur le haut de la tête'); else bad('casquette : ' + JSON.stringify(ch));
      await geste('lunettes-noires', [await P(v[0], v[1])]); await p.waitForTimeout(500);
      await geste('cravate', [await P(c.cou[0], c.cou[1] + 4)]); await p.waitForTimeout(500);
      const ps = (await L()).poses;
      await geste('papillon', [await P(c.cou[0], c.cou[1] + 4)]); await p.waitForTimeout(500);
      const ps2 = (await L()).poses;
      if (ps.includes('cravate') && ps.includes('lunettes-noires') && ps2.includes('papillon') && !ps2.includes('cravate')) ok('lunettes noires, cravate puis nœud papillon à leur place'); else bad('parures : ' + ps + ' / ' + ps2);
      await tab('tampons');
      { const g = await grab('paillettes'); await p.mouse.move(g.x, g.y); await p.mouse.down();
        for (let i = 0; i < 6; i++) { await p.mouse.move(hp.x - g.dx + (i % 2 ? 20 : -20), hp.y - g.dy + 20, { steps: 3 }); await p.waitForTimeout(140); }
        await p.mouse.up(); await p.waitForTimeout(300); }
      if (await ev(() => game.phase === 'beaute' && guideEl.dataset.k === 'envie:tampon:etoile')) ok('casquette faite : le chaton montre le tampon'); else bad('guide : ' + await ev(() => guideEl.dataset.k));
      await geste('tampon-etoile', [await P(c.joues[0][0], c.joues[0][1])]); await p.waitForTimeout(300);
      const f = await ev(() => ({ phase: game.phase, fetes: game.fetes, pail: game.look.paillettes }));
      if (f.phase === 'fin' && f.fetes === 1 && f.pail >= 2) ok('paillettes, puis le tampon étoile : tout est fait, la fête'); else bad('fête : ' + JSON.stringify(f));
      await p.waitForFunction(() => game.phase === 'beaute' && game.visite === 2, null, { timeout: 9000 }).catch(() => {});
      const st = await state();
      if (st.client !== cl && st.phase === 'beaute') ok(`client suivant tout seul : ${st.client}`); else bad('pas de client suivant : ' + JSON.stringify(st));
    }
  }

  if (want('beaute')) {
    const CLB = CLIENT && CLIENT !== 'mamie' ? CLIENT : 'fille'; await go(`c=${CLB}&s=aucun`); const K1 = await ev(cl => CLIENTS[cl].coupes[1], CLB);
    console.log(`beauté (${CLB}) : coiffure, maquillage, bijoux, envie, fin automatique`); await go(`c=${CLB}&s=aucun&e=coupe:${K1},acc:fleur,rouge:rose,bijou:collier`);
    const c = await ev(() => C()), v = c.visage, L = () => ev(() => { const L = game.look; return { coupe: L.coupe, mouille: L.mouille, seche: L.seche,
      boucles: L.boucles.length, teinture: L.teinture, fard: L.fard, blush: L.blush, rouge: L.rouge, cils: L.cilsP, tampons: L.tampons, pail: L.paillettes,
      poses: L.poses.map(o => o.k), faits: [...L.faits], envie: game.envieFaite }; });
    if ((await state()).phase === 'beaute' && await ev(K1 => !document.querySelector('.onglet[data-r="laver"]') && game.tab === 'coiffer' && guideEl.dataset.k === 'envie:coupe:' + K1, K1))
      ok('sans soin : beauté tout de suite (rayon coiffer, pas de « laver »), le chaton montre la coiffure voulue'); else bad('début de la beauté : ' + await ev(() => guideEl.dataset.k));
    // coiffure : une tape sur la vignette
    await p.click('.outil[data-tool="coupe-1"]'); await p.waitForTimeout(900);
    if ((await L()).coupe === K1 && await ev(() => $('.coupe', clientEl).classList.contains('on') && !!$('.visage.on', clientEl))) ok(`vignette : ${K1}, le visage garde son expression`);
    else bad('coiffure pas changée : ' + (await L()).coupe);
    if (await ev(() => guideEl.dataset.k === 'envie:acc:fleur')) ok(`${K1} : bravo, le chaton montre la fleur`); else bad('après la coupe : ' + await ev(() => guideEl.dataset.k));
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
    // teinture + accessoire (rayon parures)
    await tab('teinture');
    const fr = []; for (let i = 0; i < 12; i++) fr.push({ x: hl.x + (i % 2 ? 15 : -15), y: hl.y + i * 4 });
    await geste('pinceau-teinture', fr.slice(0, 3));
    if (Object.keys((await L()).teinture).length) bad('teinture à sec');
    await geste('pinceau-teinture', [await ev(() => centreBac('bleu'))]);
    await geste('pinceau-teinture', fr, 4);
    const ca = await ev(() => { const x = game.look.cvTeinture.getContext('2d').getImageData(0, 0, TOILE, game.look.cvTeinture.height).data; let n = 0; for (let i = 3; i < x.length; i += 4) if (x[i]) { if (!game.look.maskTeinture.data[i]) throw Error("hors masque"); n++; } return n; });
    if ((await L()).teinture.bleu === true && ca > 50) ok(`teinture bleue : la mèche se colore (${ca} px peints, rien hors des cheveux)`); else bad('teinture : ' + JSON.stringify((await L()).teinture) + ' ' + ca);
    // Le coton efface la mèche jusque dans la mémoire du calque. Une autre
    // teinture ne doit pas la ressusciter, la même doit pouvoir reprendre.
    const reprise = await ev(() => {
      const L = game.look, { groupes, image } = L.meches;
      const point = g => {
        const coeur = g.pixels.filter(p => p.a > 230);
        const i = coeur[Math.floor(coeur.length / 2)].j / 4;
        return { x: i % image.width, y: Math.floor(i / image.width) };
      };
      const gs = Object.values(groupes).filter(g => g.pixels.some(p => p.a > 230));
      const a = gs.find(g => g.col === 'bleu'), b = gs.find(g => g !== a);
      if (!a || !b) return false;
      const q = point(a), alpha = () => L.cvTeinture.getContext('2d').getImageData(q.x, q.y, 1, 1).data[3];
      ACT_BEAUTE.coton.move(null, cvEcran({ x: q.x + .5, y: q.y + .5 }), 1, 0);
      if (alpha() || !teindre(point(b), 'rose') || alpha()) return false;
      return teindre(q, 'bleu') && alpha() > 0;
    });
    if (reprise) ok('coton : aucun retour fantôme, recoloration possible'); else bad('coton puis recoloration');
    await tab('parures');
    const tete = await P(v[0] + 4, v[1] - v[3] * 2.2);
    await geste('fleur', [tete]); await p.waitForTimeout(600);
    const fl = await ev(() => { const o = game.look.poses.find(o => o.k === 'fleur'); if (!o) return null; const q = pc(o.x, o.y); return cheveu(q.x, q.y); });
    if (fl) ok('fleur : accrochée sur les cheveux'); else bad('fleur : ' + fl);
    // maquillage
    await tab('maquillage');
    const godet = col => ev(col => { const r = $('img', toolEl('palette')).getBoundingClientRect(), g = GODETS.find(g => g[0] === col); return { x: r.left + r.width * g[1], y: r.top + r.height * g[2] }; }, col);
    const lid = await P(c.paupieres[0][0], c.paupieres[0][1]), lw = await ev(w => pw(w), c.paupieres[0][2]);
    const avantPinceau = (await state()).refus;
    // Sortir du plateau à la verticale pour ne pas tremper le pinceau en chemin.
    const sec = await grab('pinceau');
    await geste('pinceau', [{ x: sec.x + sec.dx, y: lid.y }, lid, { x: lid.x + lw, y: lid.y }]);
    if ((await state()).refus === avantPinceau + 1) ok('pinceau sec sur les yeux : il secoue la tête'); else bad('pinceau sec accepté');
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
    const blushVisible = () => ev(() => +getComputedStyle(game.look.pommettes[0]).opacity);
    const avant = await blushVisible(); await geste('coton', [joue, ...zig(joue, jr, 10)], 4); const apres = await blushVisible();
    if (avant > .3 && apres === 0) ok(`coton : blush effacé (${avant} → ${apres})`); else bad(`coton : blush ${avant} → ${apres}`);
    // bijoux, tampon, paillettes
    await tab('parures');
    await geste('lunettes', [await P(50, 50)]); await p.waitForTimeout(500);
    await tab('tampons'); await geste('tampon-etoile', [joue]); await p.waitForTimeout(600);
    { const g = await grab('paillettes'); await p.mouse.move(g.x, g.y); await p.mouse.down();
      for (let i = 0; i < 6; i++) { await p.mouse.move(hp.x - g.dx + (i % 2 ? 20 : -20), hp.y - g.dy + 20, { steps: 3 }); await p.waitForTimeout(140); }
      await p.mouse.up(); await p.waitForTimeout(300); }
    const l3 = await L();
    if (l3.poses.includes('lunettes') && l3.tampons.etoile && l3.pail >= 2) ok('lunettes à leur place, tampon étoile sur la joue, paillettes'); else bad('bijoux : ' + JSON.stringify(l3));
    // les lunettes posées se déplacent : sorties du client, elles tombent (enlevées)
    { const r = await ev(() => { const o = game.look.poses.find(o => o.k === 'lunettes'), b = o.node.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      await p.mouse.move(r.x, r.y); await p.mouse.down(); await p.mouse.move(r.x + W, r.y, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(500);
      if (!(await L()).poses.includes('lunettes')) ok('lunettes sorties du client : enlevées'); else bad('lunettes pas enlevées'); }
    // l'envie : couettes, fleur, rouge rose faits ; il reste le collier (le chaton le montre)
    const e = await ev(() => ({ ok: game.envie.filter(it => it.ok).length, k: guideEl.dataset.k, phase: game.phase }));
    if (e.ok === 3 && e.k === 'envie:bijou:collier' && e.phase === 'beaute') ok('envie : 3 choses faites, le chaton montre le collier'); else bad('envie : ' + JSON.stringify(e));
    // le collier : dernier objectif → bravo, fête, client suivant tout seul
    await geste('collier', [await P(c.cou[0], c.cou[1])]); await p.waitForTimeout(300);
    const f = await ev(() => ({ phase: game.phase, fetes: game.fetes, joie: guideEl.classList.contains('fete'), e: $('.visage.on', clientEl) && $('.visage.on', clientEl).dataset.e }));
    if (f.phase === 'fin' && f.fetes === 1 && f.joie && f.e === 'ravi') ok('collier posé : tout est fait, il est ravi, le chaton fait la fête'); else bad('fête : ' + JSON.stringify(f));
    const t0 = Date.now();
    await p.waitForFunction(() => (game.phase === 'beaute') && game.visite === 2, null, { timeout: 9000 }).catch(() => {});
    const st = await state(), dt = (Date.now() - t0) / 1000 * 3;
    if (st.client !== CLB && st.phase === 'beaute' && dt > 1.5 && dt < 6 && await ev(() => !$$('.coupe.on', clientEl).length && game.fetes === 1))
      ok(`client suivant tout seul après ${dt.toFixed(1)} s : ${st.client}`); else bad('pas de client suivant : ' + JSON.stringify({ ...st, dt }));
  }

  // 4 clients d'affilée, chaque objectif joué en gestes souris d'après attendu() (ce que montrerait la main 👆) : les soins, puis l'envie ;
  // la fête et le client suivant viennent tout seuls. Durée d'un soin = chemin parcouru par le doigt / 60 vmin/s (un doigt d'enfant
  // qui frotte) + le temps des pschitts. Après chaque client : outils rentrés dans leur case ET encore glissables.
  if (want('suite')) {
    // le tirage : une série passe par tous les clients (CLIENTS) avant de recommencer, jamais deux fois de suite le même
    await go('r=0');
    const serie = await ev(() => { const n = Object.keys(CLIENTS).length, vus = [], sauve = [game.client, game.ordre]; game.ordre = [];
      for (let i = 0; i < 3 * n; i++) { game.client = nextClient(); vus.push(game.client); }
      [game.client, game.ordre] = sauve; return { n, vus }; });
    const series = [0, 1, 2].map(i => serie.vus.slice(i * serie.n, (i + 1) * serie.n));
    if (series.every(x => new Set(x).size === serie.n) && serie.vus.every((c, i) => !i || c !== serie.vus[i - 1])) ok(`tirage : ${serie.n} clients par série, chacun une fois (${series[0].join(' ')})`);
    else bad('tirage : ' + serie.vus.join(' '));
    // une tape valide les deux derniers objectifs d'un coup : l'étoile du bravo reste visible (vitesse réelle)
    await go('c=fille&s=cheveux&e=coupe:couettes'); await ev(() => { gsap.globalTimeline.timeScale(1); }); await tab('coiffer');
    await p.click('.outil[data-tool="coupe-1"]');
    await p.waitForFunction(() => game.phase === 'fin', null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(1600);
    const et = await ev(() => ({ phase: game.phase, star: !!$('.bravo', gObjEl), op: +getComputedStyle(gObjEl).opacity }));
    if (et.phase === 'fin' && et.star && et.op > .9) ok('deux objectifs d\'un coup : étoile du bravo visible'); else bad('étoile du bravo : ' + JSON.stringify(et));
    const ids = await ev(() => Object.keys(CLIENTS)), visites = new Set();
    console.log(ids.length + ' clients de suite');
    await go('r=1');
    const VMIN = Math.min(W, H) / 100, SPEED = 60 * VMIN, durees = {}, cible = () => ev(() => { const a = attendu(); return a && [a[0], a[1] instanceof Element ? 'tube' : a[1]]; });
    let chemin = 0, fixe = 0;
    async function trace(t, pts, steps = 6, pause = 0) {
      const g = await grab(t); let last = { x: g.x + g.dx, y: g.y + g.dy };
      await p.mouse.move(g.x, g.y); await p.mouse.down();
      for (const q of pts) { chemin += Math.hypot(q.x - last.x, q.y - last.y); last = q; await p.mouse.move(q.x - g.dx, q.y - g.dy, { steps }); if (pause) await p.waitForTimeout(pause); }
      await p.mouse.up(); await p.waitForTimeout(250);
    }
    for (let v = 1; v <= ids.length; v++) {
      const c0 = await state(), liste = await ev(() => game.liste.slice()); let soin = null, n = 0;
      const reste = () => ev(() => game.liste.some(s => !game.faits.has(s)));
      while (await reste() && n++ < 40) {
        const a = await cible(); if (!a) break;
        const s = await ev(() => game.liste.find(s => !game.faits.has(s)));
        if (s !== soin) { soin = s; chemin = 0; fixe = 0; }
        const [t, b] = a, before = JSON.stringify(a);
        if (b === 'tube') { await grab('tube'); await trace('brosse', [await ev(() => { const r = toolEl('tube').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })]); }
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
      const st = await state(), envie = await ev(() => (game.envie || []).map(String));
      if (!liste.every(s => st.faits.includes(s)) && st.phase === 'beaute') { bad(`client ${v} (${c0.client}) : soins pas finis ${st.faits}/${liste}`); break; }
      // l'envie : on suit la main 👆 (onglet, puis outil vers sa cible ; une vignette : une tape)
      for (let n = 0; n < 30 && await ev(() => game.phase === 'beaute'); n++) {
        const a = await ev(() => { const a = attendu(); if (!a) return null; const r = rayonDe(a[0]);
          if (a[1] === 'bac-teinture') return { t: a[0], r, godet: toolEl(a[1]) && centreBac(a[2]) };
          if (a[1] === 'palette') { const it = game.envie.find(it => !it.ok), g = GODETS.find(g => g[0] === it[1]), b = toolEl('palette') && $('img', toolEl('palette')).getBoundingClientRect();
            return { t: a[0], r, godet: b ? { x: b.left + b.width * g[1], y: b.top + b.height * g[2] } : null }; }
          if (typeof a[1] === 'string' && a[1] !== 'tape') { const b = toolEl(a[1]) && $('img', toolEl(a[1])).getBoundingClientRect(); return { t: a[0], r, godet: b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null }; }
          return { t: a[0], r, b: a[1] }; });
        if (!a) break;
        if (a.r && a.r !== await ev(() => game.tab)) { await p.click(`.onglet[data-r="${a.r}"]`); await p.waitForTimeout(300); continue; }
        if (a.b === 'tape') { await p.click(`.outil[data-tool="${a.t}"]`); await p.waitForTimeout(900); continue; }
        if (a.godet) { await trace(a.t, [a.godet]); continue; }
        const [x, y, w, h] = a.b, q = await P(x, y), rw = await ev(w => pw(w), w) * .3;
        await trace(a.t, [q, ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => ({ x: q.x + (i % 2 ? rw : -rw), y: q.y + (i % 3 - 1) * rw * .3 }))], 4);
        await p.waitForTimeout(250);
      }
      await p.waitForFunction(() => game.phase !== 'beaute', null, { timeout: 4000 }).catch(() => {});
      if (await ev(() => game.phase === 'beaute')) { bad(`client ${v} (${c0.client}) : envie pas finie ${envie} → ${await ev(() => JSON.stringify(attendu()))}`); break; }
      visites.add(c0.client);
      const t0 = Date.now();
      await p.waitForFunction(v => (game.phase === 'beaute') && game.visite === v + 1, v, { timeout: 9000 }).catch(() => {});
      const fete = (Date.now() - t0) / 1000 * 3;   // timeScale 3
      const chk = await ev(() => ({ phase: game.phase, client: game.client, fetes: game.fetes,
        coinces: $$('.outil', etagereEl).filter(n => { const d = Draggable.get(n); return !n.classList.contains('fixe') && (!d || !d.enabled()); }).map(n => n.dataset.tool) }));
      await p.waitForTimeout(400);
      const loin = await ev(() => $$('.outil', etagereEl).filter(n => Math.abs(gsap.getProperty(n, 'x')) > 1 || Math.abs(gsap.getProperty(n, 'y')) > 1).map(n => n.dataset.tool));
      if (chk.client !== c0.client && chk.phase === 'beaute' && !chk.coinces.length && !loin.length && chk.fetes === v && fete < 7)
        ok(`client ${v} ${c0.client} (${liste} ; ${envie.join(' ')}) → suivant ${chk.client} tout seul, fête ${fete.toFixed(1)} s`);
      else bad(`client ${v} : ${JSON.stringify({ ...chk, loin, fete })}`);
    }
    for (const id of ids) if (!visites.has(id)) bad('client absent : ' + id);
    const pire = Math.max(...Object.values(durees).flat());
    console.log('  durées estimées (s, doigt à 60 vmin/s) ' + JSON.stringify(durees));
    // téléphone en long (≥ 2:1) : l'étagère est loin sous la tête, le trajet ajoute ~1,5 s (même seuils de geste)
    const max = Math.max(W, H) / Math.min(W, H) >= 2 ? 8 : 6.5;
    if (pire <= max) ok(`chaque soin tient en ≤ ${pire} s (max ${max})`); else bad(`soin trop long : ${pire} s (max ${max})`);
  }

  // à la marge : tapes rapides, outil lâché hors de l'écran, verre repris pendant le rinçage, rotation en plein soin,
  // dernier objectif atteint pendant le geste (la fête attend qu'elle lâche, une seule fois)
  if (want('robuste')) {
    console.log('robustesse');
    await go('c=fille&s=dents,visage&e=aucune');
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
    // la dernière tache s'efface sous le gant, le doigt encore posé : la fête attend le lâcher
    await ev(() => { ouvreRayon('laver'); game.visage.taches.slice(1).forEach(efface); });
    await p.waitForTimeout(300);
    const [tx, ty, tw] = await ev(() => { const t = game.visage.taches[0]; return [t.x, t.y, t.w]; }), tq = await P(tx, ty), tr = await ev(w => pw(w) * .3, tw);
    const g3 = await grab('gant'); await p.mouse.move(g3.x, g3.y); await p.mouse.down();
    for (const q3 of [tq, ...frotte(tq, tr, 12)]) await p.mouse.move(q3.x - g3.dx, q3.y - g3.dy, { steps: 4 });
    await p.waitForTimeout(700);
    const tenu = await ev(() => ({ phase: game.phase, fait: game.faits.has('visage'), fetes: game.fetes || 0 }));
    if (tenu.fait && tenu.phase === 'beaute' && !tenu.fetes) ok('dernier objectif fait, gant encore tenu : on attend qu\'elle lâche'); else bad('pendant le geste : ' + JSON.stringify(tenu));
    await p.mouse.up(); await p.waitForTimeout(300);
    if (await ev(() => game.phase === 'fin' && game.fetes === 1)) ok('gant lâché : la fête'); else bad('après le lâcher : ' + await ev(() => game.phase + ' ' + game.fetes));
    await p.waitForFunction(() => (game.phase === 'beaute') && game.visite === 2, null, { timeout: 9000 }).catch(() => {});
    await p.waitForTimeout(400);
    const ok3 = await ev(() => (game.phase === 'beaute') && game.fetes === 1 && $$('.outil', etagereEl).every(n => n.classList.contains('fixe') || (Draggable.get(n) && Draggable.get(n).enabled())));
    if (ok3) ok('client suivant : une seule fête, outils glissables'); else bad('fête + outil tenu');
  }

  if (want('choix')) {
    console.log('choix du client');
    await go('c=fille&s=dents&e=aucune');
    const tape = async sel => { const b = await ev(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
      await p.mouse.click(b.x, b.y); await p.waitForTimeout(250); };
    const ouvert = () => ev(() => !document.getElementById('choix-voile').hidden);
    const vu = () => ev(() => ({ client: game.client, visite: game.visite, phase: game.phase, fetes: game.fetes || 0, ordre: [...game.ordre],
      liste: game.liste.join(), btn: $('.choix-tete').getAttribute('src'), imgs: [...new Set($$('.expr', clientEl).map(i => i.getAttribute('src').split('/')[1].split('-')[0]))].join() }));
    await tape('#choix');
    const pan = await ev(() => ({ n: $$('.choix-case').length, N: Object.keys(CLIENTS).length, on: $$('.choix-case.on').map(c => c.dataset.c).join() }));
    if (await ouvert() && pan.n === pan.N && pan.on === 'fille') ok(`panneau : ${pan.n} visages, la fille entourée`); else bad('panneau : ' + JSON.stringify(pan));
    // fermer sans changer : le client actuel, puis une tape à côté — la partie reste intacte
    const v0 = await vu(); await tape('.choix-case.on');
    const v1 = await vu();
    if (!await ouvert() && JSON.stringify(v1) === JSON.stringify(v0)) ok('tape sur le client actuel : on ferme, rien ne change'); else bad('client actuel : ' + JSON.stringify([v0, v1]));
    await tape('#choix'); await p.waitForTimeout(300); await p.mouse.click(4, H - 4); await p.waitForTimeout(250);
    if (!await ouvert() && JSON.stringify(await vu()) === JSON.stringify(v0)) ok('tape à côté : on ferme, rien ne change'); else bad('tape à côté');
    // chaque client, en vraies tapes : il arrive tout de suite par le chemin normal, sort de l'ordre de passage, le bouton le montre
    const ids = await ev(() => Object.keys(CLIENTS).filter(c => c !== game.client));
    let tous = true;
    for (const id of ids) {
      const a = await vu(); await tape('#choix'); await tape(`.choix-case[data-c="${id}"]`);
      await p.waitForFunction(() => game.phase === 'beaute', null, { timeout: 5000 }).catch(() => {});
      const b = await vu(), drag = await ev(() => $$('.outil', etagereEl).every(n => n.classList.contains('fixe') || (Draggable.get(n) && Draggable.get(n).enabled())));
      const bon = !await ouvert() && b.client === id && b.visite === a.visite + 1 && b.phase === 'beaute' && !b.ordre.includes(id) && b.btn === `art/${id}-v-base.webp` && b.imgs === id && drag;
      if (!bon) { tous = false; bad(`choix ${id} : ` + JSON.stringify(b)); }
    }
    if (tous) ok(`${ids.length} clients choisis un à un : chacun arrive, hors de l'ordre de passage, bouton à jour, outils glissables`);
    // la série continue ensuite : le client suivant n'est pas celui qu'on vient de choisir
    const tout = () => ev(() => { game.liste.forEach(s => game.faits.add(s)); (game.envie || []).forEach(it => { it.ok = true; }); guideMaj(); });
    await ev(() => { gsap.globalTimeline.timeScale(6); });
    const avant = await vu(); await tout();
    await p.waitForFunction(v => game.visite === v + 1 && game.phase === 'beaute', avant.visite, { timeout: 8000 }).catch(() => {});
    const apres = await vu();
    if (apres.visite === avant.visite + 1 && apres.client !== avant.client && apres.fetes === avant.fetes + 1) ok(`la série continue : ${avant.client} → ${apres.client}`); else bad('série après un choix : ' + JSON.stringify([avant, apres]));
    // double tape sur le bouton : le panneau reste ouvert ; double tape sur un visage : une seule arrivée
    const btn = await ev(() => { const r = $('#choix').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await p.mouse.click(btn.x, btn.y); await p.mouse.click(btn.x, btn.y); await p.waitForTimeout(250);
    if (await ouvert()) ok('double tape sur le bouton : le panneau reste ouvert'); else bad('double tape : panneau refermé');
    const cible = ids.find(c => c !== apres.client), a2 = await vu();
    const f = await ev(c => { const r = $(`.choix-case[data-c="${c}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, cible);
    await p.mouse.click(f.x, f.y); await p.mouse.click(f.x, f.y); await p.waitForTimeout(400);
    await p.waitForFunction(() => game.phase === 'beaute', null, { timeout: 5000 }).catch(() => {});
    const b2 = await vu();
    if (b2.client === cible && b2.visite === a2.visite + 1 && b2.imgs === cible) ok('double tape sur un visage : un seul client arrive'); else bad('double tape visage : ' + JSON.stringify([a2, b2]));
    // pendant l'arrivée (le fauteuil pivote) : le choix remplace l'arrivée, jamais deux clients
    await p.goto(s.url + '#c=mamie&s=dents&r=' + Math.random()); await p.waitForFunction(() => typeof game !== 'undefined' && game.client === 'mamie');
    await ev(() => { gsap.globalTimeline.timeScale(.2); });
    const ph = await ev(() => game.phase); await tape('#choix'); await tape('.choix-case[data-c="ours"]'); await ev(() => { gsap.globalTimeline.timeScale(3); });
    await p.waitForFunction(() => game.phase === 'beaute', null, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(600);
    const b3 = await vu();
    if (ph === 'arrive' && b3.client === 'ours' && b3.imgs === 'ours' && b3.visite === 2 && b3.phase === 'beaute') ok('choix pendant l\'arrivée : un seul client, l\'ours'); else bad('pendant l\'arrivée : ' + ph + ' ' + JSON.stringify(b3));
    // pendant la fête : panneau ouvert, aucun client suivant derrière lui ; un choix → ce client, et plus rien ne part ensuite
    await tout(); await p.waitForTimeout(150);
    const a4 = await vu(); await tape('#choix'); await p.waitForTimeout(2600);
    const b4 = await vu();
    if (a4.phase === 'fin' && b4.client === a4.client && b4.visite === a4.visite && b4.phase === 'fin') ok('panneau ouvert pendant la fête : pas de client suivant derrière lui'); else bad('fête + panneau : ' + JSON.stringify([a4, b4]));
    await tape('.choix-case[data-c="papa"]'); await p.waitForTimeout(3000);
    const c4 = await vu();
    if (c4.client === 'papa' && c4.visite === a4.visite + 1 && c4.phase === 'beaute' && c4.fetes === a4.fetes) ok('choix pendant la fête : le papa, et rien ne part après'); else bad('après choix en fête : ' + JSON.stringify(c4));
    // pendant le départ : le client suivant attend que le panneau se ferme, puis arrive (une fois)
    await tout(); await p.waitForFunction(() => game.phase === 'depart', null, { timeout: 6000 }).catch(() => {});
    const a5 = await vu(); await tape('#choix'); await p.waitForTimeout(1500);
    const b5 = await vu(); await p.mouse.click(4, H - 4);
    await p.waitForFunction(() => game.phase === 'beaute', null, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(1500);
    const c5 = await vu();
    if (a5.phase === 'depart' && b5.visite === a5.visite && c5.visite === a5.visite + 1 && c5.phase === 'beaute') ok('panneau ouvert au départ : le suivant attend, puis arrive une fois'); else bad('départ : ' + JSON.stringify([a5, b5, c5]));
    // outil tenu à l'ouverture : le dernier objectif fait sous le doigt ne lance pas la fête derrière le panneau
    await p.goto(s.url + '#c=fille&s=visage&e=aucune&r=' + Math.random()); await p.waitForFunction(() => game.phase === 'beaute');
    await ev(() => { gsap.globalTimeline.timeScale(3); ouvreRayon('laver'); game.visage.taches.slice(1).forEach(efface); }); await p.waitForTimeout(300);
    const [tx, ty, tw] = await ev(() => { const t = game.visage.taches[0]; return [t.x, t.y, t.w]; }), tq = await P(tx, ty), tr = await ev(w => pw(w) * .3, tw);
    const g = await grab('gant'); await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move(tq.x - g.dx, tq.y - g.dy, { steps: 6 });
    await ev(() => $('#choix').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));   // une autre main tape le bouton
    for (const q of frotte(tq, tr, 12)) await p.mouse.move(q.x - g.dx, q.y - g.dy, { steps: 4 });
    await p.mouse.up(); await p.waitForTimeout(1500);
    const a6 = await ev(() => ({ fait: game.faits.has('visage'), phase: game.phase, fetes: game.fetes || 0, ouvert: !document.getElementById('choix-voile').hidden }));
    await p.mouse.click(4, H - 4); await p.waitForTimeout(700);
    const b6 = await ev(() => ({ phase: game.phase, fetes: game.fetes || 0 }));
    if (a6.fait && a6.ouvert && a6.phase === 'beaute' && !a6.fetes && b6.fetes === 1) ok('outil tenu, panneau ouvert : la fête attend qu\'il se ferme, puis vient une fois'); else bad('outil tenu : ' + JSON.stringify([a6, b6]));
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
