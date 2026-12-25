// Deux gestes distincts : vérification tactile et captures facultatives.
const { start } = require('./serve'), assert = require('node:assert/strict');
(async () => {
  const s = await start();
  try {
    const p = await s.browser.newPage({ hasTouch: true }), cd = await p.context().newCDPSession(p);
    const ev = f => p.evaluate(f), pause = ms => p.waitForTimeout(ms);
    const touch = (type, q) => cd.send('Input.dispatchTouchEvent', {type, touchPoints:q ? [q] : []});
    async function drag(t, pts) {
      const g = await p.evaluate(t => {
        const n = toolEl(t), r = n.getBoundingClientRect(), q = tipOf(n);
        return {x:r.x+r.width/2, y:r.y+r.height/2, q};
      }, t);
      await touch('touchStart', {x:g.x,y:g.y});
      await touch('touchMove',{x:g.x,y:g.y-24}); await pause(145);
      let x=g.x,y=g.y-24;
      for (const q of pts) {
        const tip = await p.evaluate(t=>tipOf(toolEl(t)),t);
        x+=q.x-tip.x; y+=q.y-tip.y;
        await touch('touchMove',{x,y});
        await pause(65);
      }
      await touch('touchEnd'); await pause(450);
    }
    const rest = () => ev(() => [...clientEl.querySelectorAll('.repousse')].filter(n => +getComputedStyle(n).opacity > .1).length);
    for (const id of ['papi','papa']) {
      await p.setViewportSize({width:995,height:1280});
      await p.goto(s.url+'#c='+id+'&s=barbe&e=rase,chapeau:chapeau');
      await p.waitForFunction(id => game.client===id && game.phase==='beaute',id); await pause(550);
      const shot = async k => {
        if(process.argv[2]) await p.screenshot({path:`${process.argv[2]}/${id}-${k}.png`,clip:await ev(()=>{const a=pt(15,9),b=pt(85,77);return {x:a.x,y:a.y,width:b.x-a.x,height:b.y-a.y};})});
      };
      await shot(0); assert.equal(await rest(),14,'repousse initiale');
      const cheeks = () => ev(()=>C().rasage.map(([x,y,r])=>[[x,y],[x-2,y],[x+2,y],[x,y-2],[x,y+2]].map(a=>pt(...a))));
      let [a,b] = await cheeks();
      await drag('rasoir',a); assert.equal(await rest(),14);
      const bol = await ev(()=>{const r=toolEl('bol').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
      await drag('blaireau',[bol,...a]); await drag('rasoir',a);
      assert.equal(await rest(),7,'une joue'); assert(!await ev(()=>game.look.faits.has('rase')));
      await shot(1); await p.setViewportSize({width:1280,height:800}); await pause(500);
      assert.equal(await rest(),7); b=(await cheeks())[1];
      await drag('blaireau',b); await drag('serviette',b); await pause(1900);
      assert.equal(await rest(),7); assert(!await ev(()=>game.look.mousse.some(x=>x.on)));
      if (id==='papa') await drag('blaireau',(await cheeks())[0]);
      await drag('blaireau',b); await drag('rasoir',b); assert.equal(await rest(),0);
      if (id==='papa') {
        assert(await ev(()=>game.look.mousse.some(x=>x.on) && !game.look.faits.has('rase')));
        await drag('serviette',b); await pause(1900);
      }
      assert(await ev(()=>game.look.faits.has('rase') && game.barbe.meches.every(m=>!m.fait)));
      await p.setViewportSize({width:995,height:1280}); await pause(500); await shot(2);
      await drag('ciseaux',await ev(()=>game.barbe.meches.map(m=>pt(m.x,m.y)))); await pause(1100);
      assert(await ev(()=>game.barbe.coupee && game.barbe.meches.every(m=>+getComputedStyle(m.node).opacity===0)));
      await shot(3); console.log(id,'OK rasoir sec, une joue, rotation, serviette, rasage, coupe');
    }
  } finally {await s.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
