// Mise en page : 6 tailles (tablette et téléphone, paysage et portrait), étagère des soins puis chaque rayon de la beauté, puis une rotation.
// Rien ne défile, rien ne se chevauche (boutons de la bande, le guide et sa bulle, client, onglets, étagère), outils ≥ 44 px et ≥ 12 vmin, tout dans l'écran,
// coin de la date (haut droit) libre ; onglets en une colonne au bord droit, à droite du client ; panneau du choix du client ouvert. node tools/overlap-check.js 2>&1 | tail -20 → dernière ligne VERDICT: OK|FAIL
const { start } = require('./serve');
const SIZES = [[1280, 800], [800, 1280], [1024, 768], [390, 844], [844, 390], [360, 640]];
const fails = [];
(async () => {
  const s = await start();
  const mesure = p => p.evaluate(() => {
    const R = n => { const r = n.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
    const inter = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
    const W = innerWidth, H = innerHeight, vmin = Math.min(W, H) / 100, pb = [];
    const dans = (r, m = 1) => r.l >= -m && r.t >= -m && r.r <= W + m && r.b <= H + m;
    if (document.documentElement.scrollHeight > H + 1 || document.documentElement.scrollWidth > W + 1) pb.push('la page défile');
    const scene = R(document.getElementById('scene')), et = R(document.getElementById('etagere'));
    const btns = [...document.querySelectorAll('.bar .tk-btn, .bar .tk-help, #choix, .onglet')].map(R);
    // le guide (chaton + bulle, toujours là) : sa zone à lui, jamais sur le client, l'étagère, un bouton, ni dans le coin de la date
    const gd = document.getElementById('guide'), gb = gd.querySelector('.g-bulle'), gc = gd.querySelector('.g-chat');
    if (!gd.classList.contains('montre') && !document.querySelector('.guide.fete')) pb.push('guide sans bulle');
    for (const [nom, e] of [['bulle du guide', R(gb)], ['chaton', R(gc)]]) {
      if (!dans(e)) pb.push(nom + ' hors écran'); if (inter(e, scene) > 1) pb.push(nom + ' sur le client'); if (inter(e, et) > 1) pb.push(nom + ' sur l\'étagère');
      if (e.r > W - 10 * vmin && e.t < 3.5 * vmin) pb.push(nom + ' dans le coin de la date');
      btns.forEach((b, i) => { if (inter(b, e) > 1) pb.push('bouton ' + i + ' sur ' + nom); }); }
    if (inter(R(gb), R(gc)) > 1) pb.push('bulle sur le chaton');
    const outils = [...document.querySelectorAll('.outil')].map(n => [n.dataset.tool, R(n)]);
    if (!dans(scene)) pb.push('client hors écran');
    if (inter(scene, et) > 1) pb.push('client sous l\'étagère');
    btns.forEach((b, i) => { if (!dans(b)) pb.push('bouton ' + i + ' hors écran'); for (let j = i + 1; j < btns.length; j++) if (inter(b, btns[j]) > 1) pb.push('boutons ' + i + '/' + j + ' l\'un sur l\'autre');
      if (inter(b, scene) > 1) pb.push('bouton ' + i + ' sur le client'); if (inter(b, et) > 1) pb.push('bouton ' + i + ' sur l\'étagère');
      if (b.w < 44) pb.push('bouton ' + i + ' < 44 px'); if (b.r > W - 10 * vmin && b.t < 3.5 * vmin) pb.push('bouton dans le coin de la date'); });
    outils.forEach(([t, r]) => { if (!dans(r)) pb.push(t + ' hors écran'); if (r.w < 44 || r.w < 12 * vmin - 1) pb.push(t + ' trop petit (' + r.w.toFixed(0) + ' px)');
      if (inter(r, scene) > 1) pb.push(t + ' sur le client'); });
    for (let i = 0; i < outils.length; i++) for (let j = i + 1; j < outils.length; j++) if (inter(outils[i][1], outils[j][1]) > 1) pb.push(outils[i][0] + ' sur ' + outils[j][0]);
    if (scene.h < 0.4 * (H - et.h) && W < H) pb.push('client tout petit');
    // les onglets : une seule colonne au bord droit, à droite du client (et de l'étagère en paysage), dans les deux orientations
    const tabs = [...document.querySelectorAll('.onglet')].map(R), sal = document.querySelector('.salon'), cs = getComputedStyle(sal);
    const bordDroit = W - parseFloat(cs.paddingRight);
    if (tabs.length > 6) pb.push(tabs.length + ' onglets');
    tabs.forEach((t, i) => { if (Math.abs(t.l - tabs[0].l) > 1) pb.push('onglet ' + i + ' hors de la colonne');
      if (t.l < scene.r - 1) pb.push('onglet ' + i + ' pas à droite du client'); if (W > H && t.l < et.r - 1) pb.push('onglet ' + i + ' pas à droite de l\'étagère');
      if (Math.abs(t.r - bordDroit) > 2) pb.push('onglet ' + i + ' pas au bord droit (' + Math.round(bordDroit - t.r) + ' px)');
      if (i && t.t < tabs[i - 1].b - 1) pb.push('onglets ' + (i - 1) + '/' + i + ' pas en colonne'); });
    if (W < H && tabs.length && tabs[tabs.length - 1].b > et.t + 1) pb.push('onglets sur l\'étagère (portrait)');
    return { pb, scene: Math.round(scene.w) + 'x' + Math.round(scene.h), outil: Math.round(outils[0][1].w) };
  });
  for (const [w, h] of SIZES) {
    const p = await s.browser.newPage({ viewport: { width: w, height: h } });
    await p.goto(s.url + '#c=fille&s=cheveux,dents,visage&e=coupe:tresse,acc:couronne,bijou:collier'); await p.waitForFunction(() => game.phase === 'beaute');
    await p.evaluate(() => { gsap.globalTimeline.timeScale(20); document.querySelectorAll('.tk-help').forEach(b => { b.style.animation = 'none'; }); });
    await p.waitForTimeout(300);
    const a = await mesure(p);
    await p.evaluate(() => { game.liste.forEach(s => game.faits.add(s)); beaute(); }); await p.waitForTimeout(300);
    const pb = [...a.pb.map(x => 'soins : ' + x)];
    for (const r of await p.evaluate(() => rayonsVus())) {
      await p.evaluate(r => ouvreRayon(r), r); await p.waitForTimeout(250);
      pb.push(...(await mesure(p)).pb.map(x => r + ' : ' + x));
    }
    // le papa : ses rayons à lui (barbier, parures d'homme), mousse sur les joues, envie d'homme
    await p.evaluate(() => { location.hash = 'c=papa&s=barbe&e=rase,moustache,chapeau:casquette&r=' + Math.random(); });
    await p.waitForFunction(() => game.phase === 'beaute' && game.client === 'papa'); await p.waitForTimeout(300);
    await p.evaluate(() => mousses().forEach(montreMousse));
    for (const r of await p.evaluate(() => rayonsVus())) {
      await p.evaluate(r => ouvreRayon(r), r); await p.waitForTimeout(250);
      pb.push(...(await mesure(p)).pb.map(x => 'papa ' + r + ' : ' + x));
    }
    for (const id of await p.evaluate(()=>Object.keys(CLIENTS).filter(k=>!['fille','papa'].includes(k)))) {
      await p.evaluate(id=>{ location.hash=`c=${id}&s=${CLIENTS[id].soins.join(',')}&r=${Math.random()}`; },id);
      await p.waitForFunction(id=>game.phase==='beaute' && game.client===id,id);
      await p.waitForTimeout(300);
      for(const r of await p.evaluate(()=>rayonsVus())) {
        await p.evaluate(r=>ouvreRayon(r),r); await p.waitForTimeout(150);
        pb.push(...(await mesure(p)).pb.map(x=>id+' '+r+' : '+x));
      }
    }
    console.log(`${w}x${h} client ${a.scene}, outils ${a.outil} px ${pb.length ? '→ ' + pb.join(' ; ') : 'ok'}`);
    pb.forEach(x => fails.push(`${w}x${h} ${x}`));
    await p.close();
  }
  // le panneau du choix du client : tous les visages en grandes cases, dans l'écran, sans défilement, le client actuel entouré
  const panneau = p => p.evaluate(() => {
    const R = n => { const r = n.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
    const W = innerWidth, H = innerHeight, vmin = Math.min(W, H) / 100, pb = [], cs = [...document.querySelectorAll('.choix-case')];
    if (document.getElementById('choix-voile').hidden) return ['panneau fermé'];
    if (cs.length !== Object.keys(CLIENTS).length) pb.push(cs.length + ' visages');
    if (document.documentElement.scrollHeight > H + 1 || document.documentElement.scrollWidth > W + 1) pb.push('la page défile');
    const g = document.querySelector('.choix-grille'); if (g.scrollHeight > g.clientHeight + 1) pb.push('la grille défile');
    const rs = cs.map(R);
    rs.forEach((r, i) => { if (r.l < 0 || r.t < 0 || r.r > W || r.b > H) pb.push('visage ' + i + ' hors écran');
      if (r.w < 56 || r.w < 12 * vmin - 1) pb.push('visage ' + i + ' trop petit (' + Math.round(r.w) + ' px)');
      for (let j = i + 1; j < rs.length; j++) if (Math.min(r.r, rs[j].r) - Math.max(r.l, rs[j].l) > 1 && Math.min(r.b, rs[j].b) - Math.max(r.t, rs[j].t) > 1) pb.push('visages ' + i + '/' + j + ' l\'un sur l\'autre'); });
    const on = cs.filter(c => c.classList.contains('on')).map(c => c.dataset.c);
    if (on.join() !== game.client) pb.push('entouré : ' + on.join() + ' au lieu de ' + game.client);
    return pb;
  });
  for (const [w, h] of SIZES) {
    const p = await s.browser.newPage({ viewport: { width: w, height: h } });
    await p.goto(s.url + '#c=lion&s=visage'); await p.waitForFunction(() => game.phase === 'beaute');
    await p.click('#choix'); await p.waitForTimeout(500);
    const pb = await panneau(p);
    console.log(`${w}x${h} panneau du choix ${pb.length ? '→ ' + pb.join(' ; ') : 'ok'}`);
    pb.forEach(x => fails.push(`${w}x${h} panneau : ${x}`));
    if (w === 390) {   // rotation panneau ouvert : il suit, la partie reste
      await p.setViewportSize({ width: h, height: w }); await p.waitForTimeout(500);
      const pr = await panneau(p), st = await p.evaluate(() => game.client + ':' + game.phase);
      if (pr.length || st !== 'lion:beaute') fails.push('rotation panneau ouvert : ' + pr.join(' ; ') + ' ' + st); else console.log('rotation panneau ouvert : ok');
    }
    await p.close();
  }
  // rotation en pleine partie : la mise en page suit, la partie continue
  const p = await s.browser.newPage({ viewport: { width: 800, height: 1280 } });
  await p.goto(s.url + '#c=fille&s=cheveux,visage'); await p.waitForFunction(() => game.phase === 'beaute');
  await p.waitForFunction(() => !$$('.onglet', ongletsEl).some(b => gsap.isTweening(b)));   // onglets posés (leur entrée les grossit)
  const avant = await p.evaluate(() => game.visage.taches.length + ':' + game.client);
  await p.setViewportSize({ width: 1280, height: 800 }); await p.waitForTimeout(500);
  const r = await mesure(p), apres = await p.evaluate(() => game.visage.taches.length + ':' + game.client + ':' + game.phase);
  if (r.pb.length || apres !== avant + ':beaute') fails.push('rotation : ' + r.pb.join(' ; ') + ' ' + avant + ' → ' + apres);
  else console.log('rotation portrait → paysage : ok, même partie');
  await s.close();
  fails.forEach(f => console.log('ÉCHEC', f));
  console.log('VERDICT: ' + (fails.length ? 'FAIL' : 'OK'));
})().catch(e => { console.error(e); console.log('VERDICT: FAIL'); process.exit(1); });
