// Android phone behavior: Back closes popups (and keeps your place), popups don't pop the keyboard,
// edit popups sit at the bottom, toasts sit above the tab bar, and nothing is cut off at 375 px.
// Uses demo data, so it needs no profile. Run with the server up: node android.test.js
const { APP } = require('./lib.js');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); };
  for (const vp of [{ width: 412, height: 915 }, { width: 375, height: 746 }]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36' });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(APP); await p.waitForTimeout(700);
    await p.click('[data-act=demo]'); await p.waitForTimeout(1200);
    // Activity: open a transaction from far down the list, then press Back
    await p.click('nav [data-tab=txns]'); await p.waitForTimeout(600);
    await p.evaluate(() => window.scrollTo(0, 900)); await p.waitForTimeout(200);
    const y0 = await p.evaluate(() => scrollY);
    const row = await p.$('[data-act=txedit]');
    if (row) {
      const tgt = await p.evaluateHandle(() => [...document.querySelectorAll('[data-act=txedit]')].find(e => e.getBoundingClientRect().top > 120 && e.getBoundingClientRect().bottom < innerHeight - 120));
      await tgt.asElement().click();
      await p.waitForTimeout(500);
    }
    const open = await p.evaluate(() => document.getElementById('dlg').classList.contains('show'));
    ok(open, vp.width + ': tapping a transaction opens its details');
    if (open) {
      const foc = await p.evaluate(() => { const a = document.activeElement; return a && a.matches('input,textarea,select') ? a.id || a.tagName : ''; });
      ok(!foc, vp.width + ': details open without focusing a text box (keyboard stays down), focused ' + foc);
      const box = await p.evaluate(() => { const r = document.querySelector('#dlg .dlgbox').getBoundingClientRect(); return { bottom: r.bottom, h: innerHeight, sheet: document.querySelector('#dlg .dlgbox').classList.contains('sheet') }; });
      if (box.sheet) ok(Math.abs(box.bottom - box.h) < 2, vp.width + ': edit popup sits at the bottom of the screen');
      await p.goBack(); await p.waitForTimeout(500);
      const st = await p.evaluate(() => ({ open: document.getElementById('dlg').classList.contains('show'), tab: UI.tab, y: scrollY }));
      ok(!st.open, vp.width + ': Back closes the popup');
      ok(st.tab === 'txns', vp.width + ': Back stays on Activity (was ' + st.tab + ')');
      ok(Math.abs(st.y - y0) < 60, vp.width + ': Back keeps your place in the list (' + y0 + ' → ' + st.y + ')');
    }
    // Back on a tab goes to the previous tab
    await p.click('nav [data-tab=budgets]'); await p.waitForTimeout(400); // a real tap: Chrome skips history entries made without one
    await p.goBack(); await p.waitForTimeout(400);
    ok(await p.evaluate(() => UI.tab === 'txns'), vp.width + ': Back goes to the previous tab');
    // toast: above the tab bar, not over the middle of the screen
    await p.evaluate(() => toast('Saved')); await p.waitForTimeout(400);
    const t = await p.evaluate(() => { const r = document.getElementById('toast').getBoundingClientRect(), n = document.querySelector('nav').getBoundingClientRect(); return { b: r.bottom, nt: n.top, h: innerHeight }; });
    ok(t.b <= t.nt + 2 && t.b > t.h * 0.6, vp.width + ': toast sits just above the tab bar (bottom ' + Math.round(t.b) + ', tab bar ' + Math.round(t.nt) + ')');
    // nothing cut off with "..." on the Overview hero tiles
    await p.evaluate(() => { document.querySelector('[data-tab=dash]').click(); }); await p.waitForTimeout(500);
    const cut = await p.evaluate(() => [...document.querySelectorAll('.hxt em,.hxt b,.hxt span')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent));
    ok(!cut.length, vp.width + ': hero tiles not cut off: ' + cut.join(' | '));
    errs.forEach(e => fails.push(vp.width + ': page error: ' + e));
    await ctx.close();
  }
  await b.close();
  if (fails.length) { console.log(fails.join('\n')); console.log('ANDROID TEST FAILED'); process.exit(1); }
  console.log('ANDROID TEST PASSED');
})();
