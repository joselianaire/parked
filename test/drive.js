// Drives a real multi-question level with the keyboard only (no teleporting): steer toward the right stall, stop inside it, repeat.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 760 }, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  const save = { v: 1, epoch: 0, t: 5, profile: { tag: 'spearcamarus', name: 'Elliot Xyan' }, stars: {}, skills: {}, car: 'muscle', cars: {}, horn: 'beep', plate: 'ELLIOT',
    opt: { sound: false, voice: false, lefty: false, all: true }, stat: { parks: 0, bumps: 0, wrong: 0, cones: 0 }, help: { read: 3, math: 3, drive: 2 }, helpSet: true };
  await page.addInitScript(s => { try { localStorage.setItem('park-it-save-v1', s); } catch (e) {} }, JSON.stringify(save));
  await page.goto('file://' + path.join(__dirname, '../dist/test.html'));
  await page.waitForTimeout(500);
  const out = [];
  for (const level of [8, 11, 35]) {
    await page.evaluate(n => window.__T.startLevel(n), level);
    const t0 = Date.now();
    let coachCards = 0, held = new Set();
    const key = async (k, on) => { if (on && !held.has(k)) { await page.keyboard.down(k); held.add(k); } else if (!on && held.has(k)) { await page.keyboard.up(k); held.delete(k); } };
    while (Date.now() - t0 < 90000) {
      const st = await page.evaluate(() => {
        const G = window.__T.G, t = G.lv.answers.filter(a => a.ok)[0];
        return { done: G.done, between: G.between, paused: G.paused, coach: !!document.querySelector('#modal.on .card.coach'), card: !!document.querySelector('#modal.on .stars-big'),
          x: G.car.x, y: G.car.y, a: G.car.a, v: G.car.v, tx: t.x, ty: t.y, inSpot: !!G.inSpot, round: G.round, rounds: G.rounds, bumps: G.bumps, wrong: G.wrong };
      });
      if (st.card) { out.push('level ' + (level + 1) + ': finished ' + st.rounds + ' questions by real driving in ' + Math.round((Date.now() - t0) / 100) / 10 + ' s, Coach cards closed ' + coachCards + ', bumps ' + st.bumps + ', wrong ' + st.wrong + ', stars ' + (await page.evaluate(() => document.querySelectorAll('#modal .stars-big .on').length))); break; }
      if (st.coach) { for (const k of Array.from(held)) await key(k, false); await page.click('#modal [data-act=close]'); coachCards++; continue; }
      if (st.between || st.done || st.paused) { for (const k of Array.from(held)) await key(k, false); await page.waitForTimeout(60); continue; }
      // aim at a point below the stall first, then straight up into it
      const lined = Math.abs(st.x - st.tx) < 14, aimX = st.tx, aimY = lined || st.y < 300 ? st.ty : 330;
      const want = Math.atan2(aimY - st.y, aimX - st.x);
      let err = want - st.a; while (err > Math.PI) err -= 2 * Math.PI; while (err < -Math.PI) err += 2 * Math.PI;
      const inside = Math.abs(st.x - st.tx) < 20 && st.y < st.ty + 14;
      await key('ArrowLeft', !inside && err < -0.06); await key('ArrowRight', !inside && err > 0.06);
      await key('ArrowUp', !inside && !st.inSpot);
      await page.waitForTimeout(40);
    }
    for (const k of Array.from(held)) await key(k, false);
    if (!out.some(o => o.indexOf('level ' + (level + 1) + ':') === 0)) out.push('level ' + (level + 1) + ': NOT FINISHED ' + JSON.stringify(await page.evaluate(() => ({ r: window.__T.G.round, x: window.__T.G.car.x, y: window.__T.G.car.y }))));
  }
  console.log(out.join('\n'));
  console.log(errors.length ? 'PAGE ERRORS ' + errors.join(' | ') : 'no page errors');
  await browser.close();
})().catch(e => { console.error('CRASH', e); process.exit(1); });
