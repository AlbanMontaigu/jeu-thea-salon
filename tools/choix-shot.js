// Captures du choix du client et de la colonne d'onglets : partie en cours puis panneau ouvert, sur 4 tailles, + gros plan des icônes des rayons.
// node tools/choix-shot.js [dossier=/tmp/salon-choix-captures]
const { start } = require('./serve');
const fs = require('fs'), dir = process.argv[2] || '/tmp/salon-choix-captures';
fs.mkdirSync(dir, { recursive: true });
(async () => {
  const s = await start();
  for (const [w, h] of [[1280, 800], [800, 1280], [390, 844], [844, 390]]) {
    const p = await s.browser.newPage({ viewport: { width: w, height: h } });
    await p.goto(s.url + '#c=papi&s=dents,barbe'); await p.waitForFunction(() => game.phase === 'beaute'); await p.waitForTimeout(900);
    await p.screenshot({ path: `${dir}/${w}x${h}-partie.png` });
    await p.click('#choix'); await p.waitForTimeout(700);
    await p.screenshot({ path: `${dir}/${w}x${h}-panneau.png` });
    if (w === 1280) {   // gros plan des onglets : femme (6 rayons) puis homme
      await p.mouse.click(3, h - 3); await p.goto(s.url + '#c=fille&s=dents&r=1'); await p.waitForFunction(() => game.phase === 'beaute'); await p.waitForTimeout(900);
      await (await p.$('#onglets')).screenshot({ path: `${dir}/icones-fille.png` });
      await p.goto(s.url + '#c=papa&s=barbe&r=2'); await p.waitForFunction(() => game.phase === 'beaute'); await p.waitForTimeout(900);
      await (await p.$('#onglets')).screenshot({ path: `${dir}/icones-papa.png` });
    }
    await p.close();
  }
  await s.close(); console.log('captures dans', dir);
})().catch(e => { console.error(e); process.exit(1); });
