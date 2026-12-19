// Fabrique icons/*.png : la petite fille ravie (peinte) avec son nœud rose, sur fond rose du salon.
// node tools/make-icons.js — dépendance : playwright-core + Chrome. Dernière ligne : VERDICT: OK|FAIL
const path = require('path');
const { start, ROOT } = require('./serve');
(async () => {
  const s = await start(), p = await s.browser.newPage({ viewport: { width: 512, height: 512 } });
  await p.goto(s.url.replace('index.html', 'art/bg-l.webp'));
  await p.evaluate(h => { document.body.style.margin = '0'; document.body.innerHTML = h; }, `<div id="i" style="position:fixed;inset:0;overflow:hidden;background:radial-gradient(circle at 50% 35%,#ffe3ec,#f49bb9)">
    <img src="/art/fille-ravi.webp" style="position:absolute;left:50%;top:9%;width:92%;transform:translateX(-50%)">
    <img src="/art/noeud-rose.webp" style="position:absolute;left:56%;top:5%;width:26%"></div>`);
  await p.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth));
  await p.screenshot({ path: path.join(ROOT, 'icons', 'icon-512.png') });
  // 192 et 180 : réduites depuis la 512 (python3 + Pillow)
  require('child_process').execFileSync('python3', ['-c', `from PIL import Image
im = Image.open('${path.join(ROOT, 'icons', 'icon-512.png')}')
for n, s in (('icon-192', 192), ('apple-touch-icon', 180)): im.resize((s, s), Image.LANCZOS).save('${path.join(ROOT, 'icons')}/' + n + '.png')`]);
  await s.close(); console.log('VERDICT: OK');
})().catch(e => { console.error(e); console.log('VERDICT: FAIL'); process.exit(1); });
