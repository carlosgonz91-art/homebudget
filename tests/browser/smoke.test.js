const { APP, DATA, SHOTS, need } = require('./lib.js');
need('p1.json', 'p2.json', 'qa-profile.json');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const prof of ['qa-profile.json','p1.json','p2.json']) for (const [tag,vp] of [['m',{width:412,height:915}],['d',{width:1280,height:900}]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: tag==='m', isMobile: tag==='m' });
    const p = await ctx.newPage(); const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
    await p.goto(APP); await p.waitForTimeout(700);
    await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.waitForTimeout(300);
    await p.setInputFiles('input[data-chg=restore]', DATA + '/' + prof);
    await p.waitForSelector('.dlgbox',{timeout:20000}); await p.click('.dlgbox .btn:not(.ghost)'); await p.waitForTimeout(3000);
    await p.reload(); await p.waitForTimeout(2500);
    const months = await p.evaluate(() => months().slice(0,4));
    for (const tab of ['dash','budgets','activity','invest','audit','settings']) for (const m of months) {
      await p.evaluate(([t,m]) => { UI.tab=t; UI.month=m; render(); }, [tab,m]); await p.waitForTimeout(150);
      for (const k of ['cat','flow','merch']) { await p.evaluate(k=>{UI.wt=Object.assign(UI.wt||{},{spend:k});render();},k); }
      for (const k of ['inv','loans','cds']) { await p.evaluate(k=>{UI.wt=Object.assign(UI.wt||{},{money:k});render();},k); }
    }
    await p.evaluate(() => { UI.tab='invest'; UI.iv='loans'; render(); UI.iv='inv'; render(); UI.ivEdit=true; render(); UI.ivEdit=false; render(); UI.notesOpen=true; notesPaint(); UI.wedit=true; UI.tab='dash'; render(); UI.wedit=false; render(); });
    const html = await p.evaluate(() => document.body.innerText);
    const flags = ['ACT-','undefined','NaN','[object'].filter(f => html.includes(f));
    console.log(prof, tag, 'errors:', errs.length, errs.slice(0,3), 'flags:', flags);
    if (errs.length || flags.length) bad++;
    await ctx.close();
  }
  await b.close(); console.log(bad ? 'SMOKE ISSUES '+bad : 'SMOKE OK');
})();
