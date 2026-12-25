// Images dont un objectif dépend, bloquées : le jeu ne propose jamais un objectif impossible, et n'en garde aucun qui le deviendrait.
// - cheveux emmêlés (art/<id>-emmele.webp) : jamais de nœuds invisibles, le soin n'est pas proposé ; s'il ne charge qu'en cours de
//   visite (erreur tardive), le soin est retiré proprement et le chaton passe à la suite ;
// - masques des cheveux (art/<id>-cheveux-<coupe>.webp) : ni accessoire, ni teinture, ni gel dans l'envie (rien ne s'y accrocherait) ;
// - il reste toujours un objectif, et la fin vient toute seule.
// node tools/images-check.js 2>&1 | tail -12 → dernière ligne VERDICT: OK|FAIL
const { start } = require('./serve');
const fails = [], ok = m => console.log('  ok', m), bad = m => { fails.push(m); console.log('  ÉCHEC', m); };
(async () => {
  const s = await start();
  // Détecter aussi les fichiers que le jeu écarterait silencieusement en cas de panne.
  const audit = await s.browser.newPage({serviceWorkers:'block'});
  await audit.goto(s.url);
  const catalogue = await audit.evaluate(async () => {
    const sw = await (await fetch('sw.js')).text(), erreurs = [];
    let n=0;
    for (const [id,c] of Object.entries(CLIENTS)) {
      const fichiers = [...EXPR.flatMap(e=>[e,e+'-v']), ...(c.soins.includes('cheveux') ? ['emmele'] : []),
        ...c.coupes.flatMap(k=>['v-'+k,'cheveux-'+k,'teinture-'+k,...(k==='base'?[]:['coupe-'+k])])];
      await Promise.all(fichiers.map(async f=>{
        const src=`./art/${id}-${f}.webp`, im=new Image(); im.src=src;
        if(!sw.includes(src)) erreurs.push('absent du cache : '+src);
        try { await im.decode(); n++; } catch { erreurs.push('illisible : '+src); }
      }));
    }
    return {n,erreurs,ids:Object.keys(CLIENTS)};
  });
  await audit.close();
  if(catalogue.erreurs.length) catalogue.erreurs.forEach(bad);
  else ok(`${catalogue.n} images décodées et référencées dans sw.js : ${catalogue.ids.join(', ')}`);
  const page = async (motif, delai = 0) => {
    const p = await s.browser.newPage({ viewport: { width: 1024, height: 768 } });
    p.on('pageerror', e => bad('erreur JS : ' + e.message));
    await p.route(motif, r => delai ? setTimeout(() => r.abort(), delai) : r.abort());
    return p;
  };
  const etat = p => p.evaluate(() => ({ liste: game.liste.slice(), noeuds: $$('.noeud', clientEl).length, k: guideEl.dataset.k, phase: game.phase,
    envie: (game.envie || []).map(it => it[0]), n: objectifs().length }));
  // tout faire d'un coup (raccourci : c'est l'enchaînement qu'on regarde ici) et attendre le client suivant
  const finit = (p, v) => p.evaluate(() => { game.liste.forEach(x => { if (!game.faits.has(x)) fini(x); }); (game.envie || []).forEach(it => { it.ok = true; }); guideMaj(); })
    .then(() => p.waitForFunction(v => game.visite === v + 1 && game.phase === 'beaute', v, { timeout: 8000 }));

  console.log('cheveux emmêlés indisponibles');
  let p = await page('**/*-emmele.webp');
  await p.goto(s.url + '#c=mamie&s=cheveux,visage&e=aucune'); await p.waitForFunction(() => game.phase === 'beaute'); await p.waitForTimeout(400);
  let e = await etat(p);
  if (e.liste.join() === 'visage' && !e.noeuds && e.k === 'soin:visage') ok('mamie : le soin des cheveux est retiré, le chaton montre le visage'); else bad('mamie : ' + JSON.stringify(e));
  await p.goto(s.url + '#c=ours&s=cheveux&e=aucune&r=1'); await p.waitForFunction(() => game.phase === 'beaute'); await p.waitForTimeout(400);
  e = await etat(p);
  if (!e.liste.length && !e.noeuds && e.n === 1 && e.k.startsWith('envie:')) ok('ours : plus de souci, une envie le remplace (' + e.k + ')'); else bad('ours : ' + JSON.stringify(e));
  // les clients qui peuvent avoir les cheveux emmêlés (lus dans CLIENTS), deux fois
  await p.evaluate(() => { const ks = Object.keys(CLIENTS).filter(k => CLIENTS[k].soins.includes('cheveux')); game.ordre = [...ks, ...ks]; });
  let vus = [];
  for (let v = 1; v <= 6; v++) {
    await finit(p, v).catch(() => bad('visite ' + v + ' : pas de client suivant'));
    e = await etat(p); vus.push(e.liste.join('+') || '-');
    if (e.liste.includes('cheveux') || e.noeuds || !e.n) bad('visite ' + (v + 1) + ' : ' + JSON.stringify(e));
  }
  ok('6 clients de suite : jamais de nœuds, toujours un objectif, chacun part tout seul (' + vus.join(' ') + ')');
  await p.close();

  console.log('erreur en cours de visite');
  p = await page('**/*-emmele.webp', 2500);   // (sans attendre « load » : il attendrait aussi cette image)
  await p.goto(s.url + '#c=fille&s=cheveux&e=bijou:lunettes', { waitUntil: 'commit' }); await p.waitForFunction(() => typeof game !== 'undefined' && game.phase === 'beaute');
  const avant = await etat(p);
  await p.waitForFunction(() => !game.liste.includes('cheveux'), null, { timeout: 5000 }).catch(() => {});
  await p.waitForTimeout(500);
  e = await etat(p);
  if (avant.k === 'soin:cheveux' && !e.liste.length && !e.noeuds && e.k === 'envie:bijou:lunettes' && e.phase === 'beaute')
    ok('la peinture des nœuds échoue après l\'arrivée : soin retiré, le chaton passe aux lunettes, on joue');
  else bad('erreur tardive : ' + JSON.stringify({ avant, e }));
  await p.close();

  console.log('masques des cheveux indisponibles');
  p = await page('**/*-cheveux-*.webp');
  await p.goto(s.url + '#c=fille&s=aucun&e=acc:fleur,teinture:rose,bijou:lunettes'); await p.waitForFunction(() => game.phase === 'beaute'); await p.waitForTimeout(500);
  e = await etat(p);
  if (e.envie.join() === 'bijou' && e.k === 'envie:bijou:lunettes') ok('fleur et teinture écartées de l\'envie, il reste les lunettes'); else bad('masque : ' + JSON.stringify(e));
  const envies = await p.evaluate(() => { const a = []; for (let i = 0; i < 30; i++) a.push(...choses(3).map(it => it[0])); return [...new Set(a)]; });
  if (!envies.some(g => ['acc', 'teinture', 'gel'].includes(g))) ok('envies tirées : ' + envies.join(' ') + ' (rien qui s\'accroche aux cheveux)'); else bad('envies : ' + envies);
  await p.close();

  await s.close();
  console.log('VERDICT: ' + (fails.length ? 'FAIL' : 'OK'));
})().catch(e => { console.error(e); console.log('VERDICT: FAIL'); process.exit(1); });
