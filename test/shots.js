// Opens the built page in a real browser engine at tablet and phone sizes, plays through it, and saves pictures.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const sharp = require('/opt/npm-tools/node_modules/sharp');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const F = n => path.join(__dirname, 'node_modules/@fontsource', n);
const FONT_CSS = `
@font-face{font-family:'Andika';font-weight:400;src:url(https://fonts.gstatic.com/x/andika-400.woff2) format('woff2')}
@font-face{font-family:'Andika';font-weight:700;src:url(https://fonts.gstatic.com/x/andika-700.woff2) format('woff2')}
@font-face{font-family:'Bungee';font-weight:400;src:url(https://fonts.gstatic.com/x/bungee-400.woff2) format('woff2')}`;
const errors = [], results = [];
const check = (name, ok, detail) => { results.push((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  -> ' + detail : '')); };
const only = process.argv[2] || 'all';

async function open(browser, vp, opts) {
  opts = opts || {};
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: opts.dsf || 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  if (opts.hangFonts) await page.route('https://fonts.googleapis.com/**', () => {}); // never answers, like a blocked host
  else await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: FONT_CSS }));
  await page.route('https://fonts.gstatic.com/**', r => {
    const u = r.request().url();
    const f = u.includes('bungee') ? F('bungee/files/bungee-latin-400-normal.woff2') : u.includes('700') ? F('andika/files/andika-latin-700-normal.woff2') : F('andika/files/andika-latin-400-normal.woff2');
    r.fulfill({ contentType: 'font/woff2', body: fs.readFileSync(f) });
  });
  page.on('console', m => { if (m.type() === 'error') errors.push((opts.tag || '') + ' console: ' + m.text()); });
  page.on('pageerror', e => errors.push((opts.tag || '') + ' pageerror: ' + e.message));
  if (opts.save) await page.addInitScript(s => { try { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('park-it-save-v1', s); sessionStorage.setItem('seeded', '1'); } } catch (e) {} }, JSON.stringify(opts.save));
  if (opts.init) await page.addInitScript(opts.init);
  const t0 = Date.now();
  await page.goto('file://' + path.join(__dirname, '../dist/test.html'), { waitUntil: 'load' });
  page.__loadMs = Date.now() - t0;
  await page.waitForTimeout(opts.settle == null ? 700 : opts.settle);
  return { ctx, page };
}
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });
const richSave = () => {
  const stars = {};
  for (let i = 0; i < 17; i++) stars[i] = i % 3 === 1 ? 2 : 3;
  return { v: 1, epoch: 0, t: 1000, profile: { tag: 'spearcamarus', name: 'Elliot Xyan' }, stars, car: 'muscle', cars: {}, horn: 'beep', plate: 'ELLIOT',
    skills: { 'read.word': [6, 1], 'read.color': [3, 0], 'read.numword': [2, 1], 'math.count': [5, 0], 'math.order': [3, 2], 'math.compare': [2, 0], 'math.add': [7, 3] },
    opt: { sound: true, voice: true, lefty: false, all: false }, stat: { parks: 30, bumps: 12, wrong: 7, cones: 4 },
    help: { read: 2, math: 2, drive: 2 }, helpSet: true, seen: SEEN_ALL() };
};
const SEEN_ALL = () => { const o = {}; ['read.word', 'read.color', 'read.numword', 'read.rhyme', 'read.sentence', 'read.opposite', 'read.category', 'read.spell', 'math.count', 'math.order', 'math.compare', 'math.add', 'math.sub', 'math.missing', 'math.place', 'math.skip', 'math.story'].forEach(k => { o[k] = 1; }); return o; };
// park, then wait until the game has judged it
async function answer(page, pick) {
  const b = await page.evaluate(() => { const G = window.__T.G; return { r: G.round, w: G.wrong, s: G.step }; });
  await park(page, pick);
  await page.waitForFunction(o => { const G = window.__T.G; return G.done || G.between || G.round !== o.r || G.wrong !== o.w || G.step !== o.s; }, b, { timeout: 6000 });
}
// answer every question of the level correctly and wait for the finish card
async function finish(page) {
  for (let k = 0; k < 14; k++) {
    if (await page.evaluate(() => window.__T.G.done)) break;
    await page.waitForFunction(() => !window.__T.G.between && !window.__T.G.paused, null, { timeout: 6000 });
    await answer(page, 'right');
  }
  await page.waitForSelector('#modal.on .stars-big', { timeout: 6000 });
  await page.waitForTimeout(700);
}
const coachOpen = page => page.evaluate(() => !!document.querySelector('#modal.on .card.coach'));
async function park(page, pick) { // put the car into a stall and let the game notice
  await page.evaluate(which => {
    const T = window.__T, G = T.G;
    const s = which === 'right' ? G.lv.answers.filter(a => (G.q.seq ? !a.used && a.label === G.q.seq[G.step] : a.ok))[0] : G.lv.answers.filter(a => !a.ok && !a.used && !(G.q.seq && a.label === G.q.seq[G.step]))[0];
    G.car.x = s.x; G.car.y = s.y; G.car.a = s.a; G.car.v = 0;
  }, pick);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const IPAD_L = { width: 1180, height: 760 }, IPAD_P = { width: 820, height: 1100 }, PHONE_P = { width: 390, height: 760 }, PHONE_L = { width: 844, height: 390 };

  if (only === 'all' || only === 'a') {
    // ---- A: first visit on a tablet, drive level 1 with the keyboard, then steer with two fingers ----
    const { ctx, page } = await open(browser, IPAD_L, { tag: 'A' });
    await shot(page, 'a1-home');
    await page.click('[data-act=play]');
    await page.waitForTimeout(300);
    const first = await page.evaluate(() => ({ rows: document.querySelectorAll('#modal.on .g-row').length, on: window.__T.G.on === true, title: (document.querySelector('#modal h2') || {}).textContent }));
    check('the very first drive opens the three help gauges before the level', first.rows === 3 && !first.on, JSON.stringify(first));
    await page.click('#modal [data-act=help-set][data-k=math][data-v="3"]'); await page.waitForTimeout(150);
    await shot(page, 'a1b-help-first-run');
    const set1 = await page.evaluate(() => ({ math: window.__T.helpOf('math'), read: window.__T.helpOf('read'), pressed: document.querySelector('#modal .g-row[data-k=math] [aria-pressed="true"]').textContent, desc: document.querySelector('#modal .g-row[data-k=math] .g-desc').textContent }));
    check('tapping a gauge sets that subject only', set1.math === 3 && set1.read === 2 && set1.pressed === 'Lots of help', JSON.stringify(set1));
    await page.click('#modal [data-act=help-done]');
    await page.waitForTimeout(500);
    check('"Start driving" starts the level', await page.evaluate(() => window.__T.G.on === true && window.__T.G.i === 0));
    await shot(page, 'a2-level1');
    await page.keyboard.down('ArrowUp'); await page.waitForFunction(() => window.__T.G.inSpot, null, { timeout: 9000 }); await page.waitForTimeout(250); await page.keyboard.up('ArrowUp');
    await page.waitForTimeout(2600);
    await shot(page, 'a3-complete');
    const h2 = await page.textContent('#modal .card h2').catch(() => null);
    check('level 1 can be driven and finished with GO only', !!h2, 'card title: ' + h2);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('park-it-save-v1') || '{}'));
    check('finishing a level writes the save', saved.stars && saved.stars[0] >= 1, 'stars for level 1: ' + (saved.stars && saved.stars[0]));
    await page.click('[data-act=next]');
    await page.waitForTimeout(500);
    const wheel = await page.locator('#wheel').boundingBox(), go = await page.locator('#ped-go').boundingBox();
    const cdp = await ctx.newCDPSession(page);
    const pts = [{ x: go.x + go.width / 2, y: go.y + go.height / 2, id: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts });
    await page.waitForTimeout(550);
    pts.push({ x: wheel.x + wheel.width * 0.12, y: wheel.y + wheel.height / 2, id: 2 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts });
    await page.waitForTimeout(1150);
    await shot(page, 'a4-level2-two-fingers');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(700);
    const car = await page.evaluate(() => ({ a: window.__T.G.car.a, x: window.__T.G.car.x, y: window.__T.G.car.y, v: window.__T.G.car.v }));
    check('two fingers at once: GO pedal plus steering wheel turns the car left', car.a < -1.9 && car.y < 480, JSON.stringify(car));
    check('car stops when the pedal is released', Math.abs(car.v) < 1, 'speed ' + car.v);
    // reload: progress must still be there
    await page.reload(); await page.waitForTimeout(700);
    const chip = await page.textContent('#home-chip');
    check('progress survives a reload', /3 stars/.test(chip), chip);
    const kept = await page.evaluate(() => ({ math: window.__T.helpOf('math'), set: window.__T.getS().helpSet, line: document.querySelector('#home-help').textContent }));
    check('the help gauges survive a reload', kept.math === 3 && kept.set === true && /Math 3/.test(kept.line), JSON.stringify(kept));
    await page.click('[data-act=play]'); await page.waitForTimeout(400);
    check('the gauges are not asked for twice', await page.evaluate(() => window.__T.G.on === true && !document.querySelector('#modal.on .g-row')));
    await ctx.close();
  }

  if (only === 'all' || only === 'b') {
    // ---- B: a save with progress; menus, garage, license, every level ----
    const { ctx, page } = await open(browser, IPAD_L, { tag: 'B', save: richSave() });
    await shot(page, 'b0-home');
    await page.click('[data-act=map]'); await page.waitForTimeout(300); await shot(page, 'b1-map');
    await page.click('.screen.on [data-act=home]'); await page.click('[data-act=garage]'); await page.waitForTimeout(400); await shot(page, 'b2-garage-paint');
    await page.click('[data-act=tab][data-v=decal]'); await page.click('[data-act=decal][data-v=number]'); await page.click('[data-act=dc][data-v=yellow]'); await page.waitForTimeout(300); await shot(page, 'b3-garage-decal');
    for (let i = 0; i < 5; i++) await page.click('[data-act=car-next]');
    await page.waitForTimeout(300); await shot(page, 'b4-garage-locked');
    await page.click('.screen.on [data-act=home]'); await page.click('[data-act=profile]'); await page.waitForTimeout(400); await shot(page, 'b5-license');
    await page.click('[data-act=edit-profile]'); await page.waitForTimeout(200); await shot(page, 'b6-edit');
    await page.fill('#in-plate', 'spear 5'); await page.click('#modal button[type=submit]'); await page.waitForTimeout(200);
    check('plate edit is saved in capitals', (await page.textContent('#lic-plate')) === 'SPEAR 5', await page.textContent('#lic-plate'));
    await page.click('.screen.on [data-act=home]'); await page.click('[data-act=settings]'); await page.waitForTimeout(200); await shot(page, 'b7-settings');
    await page.click('[data-act=toggle][data-v=all]'); await page.click('[data-act=close]');

    // wrong answer then right answer on an adding level
    await page.evaluate(() => window.__T.startLevel(17)); await page.waitForTimeout(400);
    await park(page, 'wrong'); await page.waitForTimeout(1100);
    await shot(page, 'b8-wrong-answer');
    const w1 = await page.evaluate(() => ({ wrong: window.__T.G.wrong, hint: window.__T.G.hint, dots: document.querySelectorAll('#sign-body .dot').length, toast: document.querySelector('#toast').textContent }));
    check('a wrong stall counts once and shows counting dots', w1.wrong === 1 && w1.dots > 0, JSON.stringify(w1));
    await page.waitForTimeout(1500);
    const w2 = await page.evaluate(() => window.__T.G.wrong);
    check('sitting in the wrong stall does not count twice', w2 === 1, 'wrong = ' + w2);
    const tw = await page.evaluate(() => document.querySelector('#toast').textContent);
    check('the wrong pick is explained, not just refused', /is not \d+\./.test(tw) || /too (small|big)/.test(tw), tw);
    await answer(page, 'right');
    const mid = await page.evaluate(() => ({ between: window.__T.G.between, round: window.__T.G.round, done: window.__T.G.done, toast: document.querySelector('#toast').textContent }));
    check('the first right answer leads to another question, not the end', mid.between && !mid.done && /=/.test(mid.toast), JSON.stringify(mid));
    await page.waitForFunction(() => window.__T.G.round === 2 && !window.__T.G.between, null, { timeout: 5000 });
    await page.waitForTimeout(500);
    await shot(page, 'b8b-second-question');
    const r2 = await page.evaluate(() => { const G = window.__T.G; return { y: Math.round(G.car.y), hint: G.hint, pips: document.querySelectorAll('#hud-round i').length, now: document.querySelectorAll('#hud-round i.done').length }; });
    check('the car goes back to the start and the hints reset for question two', r2.y > 450 && r2.hint === 0 && r2.pips === 3 && r2.now === 1, JSON.stringify(r2));
    await finish(page);
    await shot(page, 'b9-complete-2stars');
    const st = await page.evaluate(() => ({ stars: document.querySelectorAll('#modal .stars-big .on').length, tips: Array.from(document.querySelectorAll('#modal .tip')).map(t => t.textContent) }));
    check('one wrong answer in three questions gives 2 stars', st.stars === 2 && st.tips.some(t => /first try: 2 of 3/.test(t)), JSON.stringify(st));

    // spell the name, letter by letter
    await page.evaluate(() => window.__T.startLevel(34)); await page.waitForTimeout(400);
    for (let k = 0; k < 3; k++) await answer(page, 'right');
    await page.waitForTimeout(300);
    await shot(page, 'b10-spell-name-midway');
    await finish(page);
    const sp = await page.textContent('#modal .explain').catch(() => null);
    check('spelling the name finishes after six letters', sp === 'E-L-L-I-O-T spells Elliot.', String(sp));
    await shot(page, 'b11-spell-complete');

    // every level, as contact sheets
    const tiles = [];
    for (let i = 0; i < 40; i++) {
      await page.evaluate(n => window.__T.startLevel(n), i);
      await page.waitForTimeout(260);
      const buf = await page.screenshot();
      tiles.push(await sharp(buf).resize(590, 380).png().toBuffer());
      if ([4, 9, 19, 22, 24, 29, 39].includes(i)) fs.writeFileSync(path.join(OUT, 'lv' + String(i + 1).padStart(2, '0') + '.png'), buf);
    }
    for (let s = 0; s < 5; s++) {
      const comp = tiles.slice(s * 8, s * 8 + 8).map((input, k) => ({ input, left: (k % 2) * 590, top: Math.floor(k / 2) * 380 }));
      await sharp({ create: { width: 1180, height: 1520, channels: 3, background: '#000' } }).composite(comp).png().toFile(path.join(OUT, 'sheet' + (s + 1) + '.png'));
    }
    // all the cars, big
    await page.evaluate(() => {
      const T = window.__T, c = document.createElement('canvas');
      c.width = 1180; c.height = 760; c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;background:#3d424b';
      document.body.appendChild(c);
      const x = c.getContext('2d');
      T.GARAGE.forEach((id, i) => {
        x.save(); x.translate(130 + (i % 5) * 230, 110 + Math.floor(i / 5) * 190); x.scale(2.1, 2.1); T.drawCar(x, id, T.defaultCfg(id), { a: 0, t: 0.3, scale: 2.1 }); x.restore();
      });
      const extra = [['hatch', { paint: 'gold', decal: 'star', dc: 'red', top: 'siren', spoiler: true }], ['muscle', { paint: 'rainbow', decal: 'flames', dc: 'red', glow: 'pink' }],
        ['pickup', { paint: 'white', decal: 'side', dc: 'blue', top: 'bags' }], ['suv', { paint: 'pink', decal: 'number', dc: 'white', num: 5, top: 'surf', glow: 'green' }], ['roadster', { paint: 'sky', decal: 'fat', dc: 'white', spoiler: true }]];
      extra.forEach((e, i) => { x.save(); x.translate(130 + i * 230, 500); x.scale(2.1, 2.1); T.drawCar(x, e[0], Object.assign(T.defaultCfg(e[0]), e[1]), { a: 0, t: 0.3, scale: 2.1 }); x.restore(); });
      const more = [['van', { paint: 'yellow', decal: 'stripes', dc: 'black', spoiler: true }], ['super', { paint: 'lime', decal: 'number', dc: 'black', num: 7, spoiler: true }], ['racer', { paint: 'blue', decal: 'stripes', dc: 'yellow' }],
        ['monster', { paint: 'green', decal: 'number', dc: 'yellow', num: 9, spoiler: true }], ['hotrod', { paint: 'red', decal: 'number', dc: 'white', num: 3, glow: 'gold' }]];
      more.forEach((e, i) => { x.save(); x.translate(130 + i * 230, 670); x.scale(2.1, 2.1); T.drawCar(x, e[0], Object.assign(T.defaultCfg(e[0]), e[1]), { a: 0, t: 0.3, scale: 2.1 }); x.restore(); });
    });
    await shot(page, 'b12-cars');
    await ctx.close();
  }

  if (only === 'all' || only === 'c') {
    // ---- C/D/E: other screen shapes ----
    for (const [tag, vp] of [['c-ipad-portrait', IPAD_P], ['d-phone-portrait', PHONE_P], ['e-phone-landscape', PHONE_L]]) {
      const { ctx, page } = await open(browser, vp, { tag, save: Object.assign(richSave(), { opt: { sound: true, voice: true, lefty: false, all: true } }) });
      await shot(page, tag + '-1-home');
      await page.click('[data-act=map]'); await page.waitForTimeout(300); await shot(page, tag + '-2-map');
      await page.click('.screen.on [data-act=home]'); await page.click('[data-act=garage]'); await page.waitForTimeout(400); await shot(page, tag + '-3-garage');
      await page.evaluate(() => window.__T.startLevel(19)); await page.waitForTimeout(400); await shot(page, tag + '-4-story-level');
      await page.evaluate(() => window.__T.startLevel(9)); await page.waitForTimeout(400); await shot(page, tag + '-5-words-level');
      const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1 || document.documentElement.scrollHeight > window.innerHeight + 1);
      check(tag + ': page does not scroll', !over);
      const fits = await page.evaluate(() => { const r = document.querySelector('#ped-go').getBoundingClientRect(), w = document.querySelector('#wheel').getBoundingClientRect(); return r.right <= window.innerWidth + 0.5 && r.bottom <= window.innerHeight + 0.5 && w.left >= -0.5 && w.bottom <= window.innerHeight + 0.5 && r.width >= 56 && w.width >= 100; });
      check(tag + ': wheel and pedals are on screen and big enough', fits);
      await ctx.close();
    }
  }

  if (only === 'all' || only === 'f') {
    // ---- F: saved progress in the account (a stand-in for the real store): merge on load, write after a level ----
    const remote = { v: 1, epoch: 0, t: 500, profile: { tag: 'spearcamarus', name: 'Elliot Xyan' }, stars: { 0: 3, 1: 3, 2: 2, 3: 1 }, skills: { 'math.count': [1, 0] }, car: 'pickup', cars: {}, horn: 'toot', plate: 'ELLIOT', opt: { sound: true, voice: true, lefty: false, all: false }, stat: { parks: 4, bumps: 1, wrong: 0, cones: 0 } };
    const local = { v: 1, epoch: 0, t: 100, profile: { tag: 'spearcamarus', name: 'Elliot Xyan' }, stars: { 0: 2, 3: 3, 4: 2 }, skills: {}, car: 'muscle', cars: {}, horn: 'beep', plate: 'ELLIOT', opt: { sound: true, voice: true, lefty: false, all: false }, stat: { parks: 3, bumps: 0, wrong: 0, cones: 0 } };
    const { ctx, page } = await open(browser, IPAD_L, { tag: 'F', save: local, init: 'window.__sets=[];window.__remote=' + JSON.stringify(remote) + ';window.claude={use:function(n){return new Promise(function(res){setTimeout(function(){res(n==="db"?{doc:function(p){window.__path=p;return{get:function(){return Promise.resolve({exists:true,data:function(){return Object.freeze(window.__remote)}})},set:function(d){window.__sets.push(d);return Promise.resolve()}}}}:{id:function(){return Promise.resolve("u_test123")}})},60)})}};' });
    await page.waitForTimeout(1600);
    const f = await page.evaluate(() => ({ chip: document.querySelector('#home-chip').textContent, line: document.querySelector('#home-save').textContent, path: window.__path, sets: window.__sets.length, stars: window.__T.getS().stars, car: window.__T.getS().car }));
    check('account copy and device copy merge, keeping the best stars from each', JSON.stringify(f.stars) === JSON.stringify({ 0: 3, 1: 3, 2: 2, 3: 3, 4: 2 }), JSON.stringify(f.stars) + ' / ' + f.chip);
    check('newer copy wins for the chosen car', f.car === 'pickup', f.car);
    check('private per-person path is used', f.path === 'data/users/u_test123/save', f.path);
    check('home says it is saved to the account', /Claude account/.test(f.line), f.line);
    check('merged result is written back once', f.sets === 1, 'writes: ' + f.sets);
    await page.evaluate(() => window.__T.startLevel(5)); await page.waitForTimeout(700);
    const fc = await coachOpen(page);
    check('with "some help", the Coach explains a kind of question the first time it is met', fc);
    if (fc) await page.click('#modal [data-act=close]');
    await finish(page); await page.waitForTimeout(1600);
    const g = await page.evaluate(() => ({ sets: window.__sets.length, last: window.__sets[window.__sets.length - 1], line: (document.querySelector('#save-line') || {}).textContent }));
    check('finishing a level writes to the account, help gauges included', g.sets === 2 && g.last.stars[5] === 3 && g.last.help && g.last.help.math === 2 && g.last.seen['read.word'] === 1, JSON.stringify({ sets: g.sets, s: g.last.stars, h: g.last.help, line: g.line }));
    await shot(page, 'f1-complete-account');
    await ctx.close();
  }

  if (only === 'all' || only === 'g') {
    // ---- G: pause, steering on the other side, parking assist, erase ----
    const { ctx, page } = await open(browser, IPAD_L, { tag: 'G', save: richSave() });
    await page.click('[data-act=play]'); await page.waitForTimeout(400);
    await page.click('[data-act=pause]'); await page.waitForTimeout(200);
    const p1 = await page.evaluate(() => window.__T.G.paused);
    const t1 = await page.evaluate(() => window.__T.G.t); await page.waitForTimeout(500); const t2 = await page.evaluate(() => window.__T.G.t);
    check('pause stops the game clock', p1 && t1 === t2, t1 + ' -> ' + t2);
    await shot(page, 'g1-pause');
    await page.click('[data-act=resume]'); await page.waitForTimeout(400);
    const t3 = await page.evaluate(() => window.__T.G.t);
    check('resume continues', t3 > t2 && !(await page.evaluate(() => window.__T.G.paused)), String(t3));
    const n0 = await page.evaluate(() => ({ need: window.__T.G.need, tol: window.__T.G.tol }));
    await page.click('[data-act=pause]'); await page.click('#modal [data-act=help]'); await page.waitForTimeout(150);
    await page.click('#modal [data-act=help-set][data-k=drive][data-v="3"]'); await page.waitForTimeout(150);
    await shot(page, 'g1b-help-from-pause');
    await page.click('#modal [data-act=help-done]'); await page.waitForTimeout(300);
    const n1 = await page.evaluate(() => ({ need: window.__T.G.need, tol: window.__T.G.tol, d: window.__T.G.dHelp, paused: window.__T.G.paused, bumpsFree: (window.__T.G.bumps = 9, window.__T.starsNow()) }));
    await page.evaluate(() => { window.__T.G.bumps = 0; });
    check('driving help can be raised from the pause sign and takes effect at once', n1.d === 3 && !n1.paused && n1.need < n0.need && n1.tol > n0.tol && n1.bumpsFree === 3, JSON.stringify(n0) + ' -> ' + JSON.stringify(n1));
    // hold GO all the way into a stall: the assist must slow the car before the kerb
    await page.evaluate(() => window.__T.startLevel(2)); await page.waitForTimeout(300);
    await page.keyboard.down('ArrowUp'); await page.waitForFunction(() => window.__T.G.car.y < 150, null, { timeout: 9000 });
    const v1 = await page.evaluate(() => ({ v: window.__T.G.car.v, y: window.__T.G.car.y, bumps: window.__T.G.bumps }));
    await page.waitForTimeout(2600); await page.keyboard.up('ArrowUp'); await page.waitForTimeout(300);
    const v2 = await page.evaluate(() => ({ y: window.__T.G.car.y, bumps: window.__T.G.bumps, toast: document.querySelector('#toast').textContent }));
    check('parking assist slows the car near a stall', v1.v <= 71 && v1.v > 0, JSON.stringify(v1));
    check('holding GO all the way into the kerb costs exactly one bump', v2.bumps === 1, JSON.stringify(v2));
    await page.evaluate(() => window.__T.startLevel(24)); await page.waitForTimeout(350); await shot(page, 'g2-parallel-words');
    await page.click('[data-act=pause]'); await page.click('#modal [data-act=map]'); await page.click('.screen.on [data-act=home]');
    await page.click('[data-act=settings]'); await page.click('[data-act=toggle][data-v=lefty]'); await page.click('[data-act=close]');
    await page.click('[data-act=play]'); await page.waitForTimeout(400);
    const side = await page.evaluate(() => document.querySelector('#wheel').getBoundingClientRect().left > window.innerWidth / 2 && document.querySelector('#ped-go').getBoundingClientRect().right < window.innerWidth / 2);
    check('steering can move to the right side', side);
    await shot(page, 'g3-wheel-right');
    await page.click('[data-act=pause]'); await page.click('#modal [data-act=map]'); await page.click('.screen.on [data-act=home]');
    await shot(page, 'g4-home');
    await page.click('[data-act=settings]');
    const eb = await page.locator('#modal .hold').boundingBox();
    await page.mouse.move(eb.x + eb.width / 2, eb.y + eb.height / 2); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up();
    await page.waitForTimeout(200);
    check('a short press does not erase', /45 stars/.test(await page.textContent('#home-chip')), await page.textContent('#home-chip'));
    await page.mouse.down(); await page.waitForTimeout(2300); await page.mouse.up(); await page.waitForTimeout(300);
    const after = await page.evaluate(() => ({ chip: document.querySelector('#home-chip').textContent, tag: window.__T.getS().profile.tag, plate: window.__T.getS().plate, epoch: window.__T.getS().epoch > 0, help: window.__T.getS().help, set: window.__T.getS().helpSet }));
    check('a two second hold erases stars but keeps the name and the help gauges', /^0 stars/.test(after.chip) && after.tag === 'spearcamarus' && after.epoch && after.help.drive === 3 && after.set, JSON.stringify(after));
    await ctx.close();
  }

  if (only === 'all' || only === 'h') {
    // ---- H: nothing outside the page may keep it from starting ----
    let o = await open(browser, IPAD_L, { tag: 'H1', hangFonts: true, settle: 300 });
    let st = await o.page.evaluate(() => ({ booted: !!window.__parkBooted, chip: document.querySelector('#home-chip').textContent, next: document.querySelector('#home-next').textContent }));
    check('with the font host never answering, the page still loads and starts at once', o.page.__loadMs < 3000 && st.booted && /Level 1/.test(st.next), 'load ' + o.page.__loadMs + ' ms, ' + JSON.stringify(st));
    await o.page.click('[data-act=play]'); await o.page.waitForTimeout(300); await o.page.click('#modal [data-act=help-done]'); await o.page.waitForTimeout(500);
    await shot(o.page, 'h1-no-fonts-level1');
    check('and a level starts without the typefaces', await o.page.evaluate(() => window.__T.G.on === true));
    await o.ctx.close();

    o = await open(browser, IPAD_L, { tag: 'H2', settle: 1500 });
    st = await o.page.evaluate(() => ({ bungee: document.fonts.check('20px "Bungee"'), andika: document.fonts.check('700 20px "Andika"') }));
    check('with the font host answering, both typefaces arrive after start-up', st.bungee && st.andika, JSON.stringify(st));
    await o.page.evaluate(() => setTimeout(() => { throw new Error('test boom'); }, 0)); await o.page.waitForTimeout(200);
    const oops = await o.page.evaluate(() => (document.querySelector('#oops') || {}).textContent || null);
    check('an unexpected error is shown on screen', /test boom/.test(String(oops)), String(oops));
    await o.ctx.close();

    o = await open(browser, IPAD_L, { tag: 'H3', settle: 400, init: 'window.claude={hot:{ready:function(){},snapshot:function(){}}};' });
    const early = await o.page.evaluate(() => !!window.__parkBooted);
    await o.page.waitForTimeout(1700);
    const late = await o.page.evaluate(() => ({ booted: !!window.__parkBooted, next: document.querySelector('#home-next').textContent, oops: !!document.querySelector('#oops') }));
    check('if the viewer never signals ready, the game starts by itself after 1.5 s', !early && late.booted && !late.oops, 'early ' + early + ', ' + JSON.stringify(late));
    await o.ctx.close();

    o = await open(browser, IPAD_L, { tag: 'H4', settle: 300, init: 'window.claude={hot:{ready:function(f){setTimeout(function(){f({screen:"garage"})},100)},snapshot:function(){}}};' });
    await o.page.waitForTimeout(2000);
    const scr = await o.page.evaluate(() => window.__T.UI.screen);
    check('a snapshot from the viewer is honoured, and the fallback does not start the game twice', scr === 'garage', scr);
    await o.ctx.close();
  }

  if (only === 'all' || only === 'k') {
    const base = h => Object.assign(richSave(), { opt: { sound: true, voice: true, lefty: false, all: true }, help: h, seen: {} });
    // ---- K1: lots of math help ----
    let { ctx, page } = await open(browser, IPAD_L, { tag: 'K1', save: base({ read: 1, math: 3, drive: 2 }) });
    await page.evaluate(() => window.__T.startLevel(16)); await page.waitForTimeout(800);
    let k = await page.evaluate(() => { const G = window.__T.G, m = document.querySelector('#modal.on .card.coach'); return { open: !!m, paused: G.paused, dots: document.querySelectorAll('#modal .m-it').length, sum: G.q.pics.a + G.q.pics.b, idea: (document.querySelector('.coach-idea') || {}).textContent, auto: !!Array.from(document.querySelectorAll('#modal .model .btn')).find(b => /Count for me/.test(b.textContent)), t: G.t }; });
    check('lots of help: the Coach opens by itself before the first question and the game waits', k.open && k.paused && k.dots === k.sum && /putting two groups together/.test(k.idea) && k.auto, JSON.stringify(k));
    const dots = await page.$$('#modal .m-it');
    for (const d of dots) await d.click();
    await page.waitForTimeout(150);
    await shot(page, 'k1-coach-adding-counted');
    k = await page.evaluate(() => ({ out: document.querySelector('#modal .m-out').textContent, ans: String(window.__T.G.q.pics.a + window.__T.G.q.pics.b), last: document.querySelectorAll('#modal .m-it.on').length }));
    check('tapping every dot counts up to the answer', k.out === k.ans && String(k.last) === k.ans, JSON.stringify(k));
    await page.click('#modal [data-act=close]'); await page.waitForTimeout(300);
    k = await page.evaluate(() => ({ paused: window.__T.G.paused, dots: document.querySelectorAll('#sign-body .dot').length, coachBtn: !document.querySelector('#btn-coach').hidden }));
    check('closing the Coach resumes; with lots of math help the sign keeps its counting dots', !k.paused && k.dots > 0 && k.coachBtn, JSON.stringify(k));
    await shot(page, 'k2-level-with-coach-sign');
    await answer(page, 'wrong'); await page.waitForTimeout(1100);
    k = await page.evaluate(() => ({ open: !!document.querySelector('#modal.on .card.coach'), note: (document.querySelector('.coach-note') || {}).textContent, cross: !!document.querySelector('#modal [data-act=coach-cross]'), show: !!document.querySelector('#modal [data-act=coach-show]') }));
    check('after a miss the Coach comes back and says what was wrong with that pick', k.open && /(is not \d+\.|too small|too big)/.test(k.note) && k.cross && k.show, JSON.stringify(k));
    await shot(page, 'k3-coach-after-miss');
    await page.click('#modal [data-act=coach-cross]'); await page.waitForTimeout(400);
    k = await page.evaluate(() => { const G = window.__T.G; return { crossed: G.lv.answers.filter(s => s.crossed).length, okCrossed: G.lv.answers.some(s => s.crossed && s.ok), paused: G.paused }; });
    check('"Cross out one" rules out one wrong stall and never the right one', k.crossed === 1 && !k.okCrossed && !k.paused, JSON.stringify(k));
    await page.evaluate(() => { const G = window.__T.G, s = G.lv.answers.filter(a => a.crossed)[0]; G.car.x = s.x; G.car.y = s.y; G.car.a = s.a; G.car.v = 0; });
    await page.waitForTimeout(1300);
    await shot(page, 'k4-crossed-out-stall');
    k = await page.evaluate(() => ({ wrong: window.__T.G.wrong, toast: document.querySelector('#toast').textContent }));
    check('parking on a crossed-out stall costs nothing', k.wrong === 1 && /crossed out/.test(k.toast), JSON.stringify(k));
    await page.click('#btn-coach'); await page.waitForTimeout(200);
    await page.click('#modal [data-act=coach-show]'); await page.waitForTimeout(300);
    k = await page.evaluate(() => ({ glow: window.__T.G.showTarget, revealed: window.__T.G.revealed }));
    check('"Show me the answer" lights the right stall', k.glow && k.revealed, JSON.stringify(k));
    await shot(page, 'k5-answer-shown');
    await answer(page, 'right');
    await page.waitForFunction(() => window.__T.G.round === 2 && !window.__T.G.between, null, { timeout: 5000 }); await page.waitForTimeout(700);
    check('the Coach does not interrupt question two of the same kind', !(await coachOpen(page)));
    await finish(page);
    k = await page.evaluate(() => ({ stars: document.querySelectorAll('#modal .stars-big .on').length, tips: Array.from(document.querySelectorAll('#modal .tip')).map(t => t.textContent), skills: window.__T.getS().skills['math.add'] }));
    check('a miss and a shown answer still earn 2 stars, and the report counts first tries per question', k.stars === 2 && k.tips.some(t => /first try: 2 of 3/.test(t)) && k.skills[0] === 9 && k.skills[1] === 4, JSON.stringify(k));
    await shot(page, 'k6-complete-first-try');

    // ---- K5: every level's Coach card opens cleanly; pictures of each kind of model ----
    const tiles = [], kinds = {};
    await page.evaluate(() => { window.__T.setHelp('read', 3); window.__T.setHelp('math', 3); });
    for (let i = 2; i < 40; i++) {
      await page.evaluate(n => window.__T.startLevel(n), i);
      await page.waitForTimeout(650);
      const info = await page.evaluate(() => { const G = window.__T.G, c = document.querySelector('#modal.on .card.coach'); return { has: !!G.q.coach, open: !!c, model: G.q.coach ? G.q.coach.model.t : null, built: !!document.querySelector('#modal .model'), over: c ? c.scrollHeight > c.clientHeight + 1 : false, wide: c ? Array.from(c.querySelectorAll('*')).some(e => e.getBoundingClientRect().right > c.getBoundingClientRect().right + 1) : false }; });
      if (!info.open || !info.built || info.wide) check('level ' + (i + 1) + ' Coach card', false, JSON.stringify(info));
      kinds[info.model] = (kinds[info.model] || 0) + 1;
      tiles.push(await sharp(await page.screenshot()).resize(590, 380).png().toBuffer());
    }
    check('all 38 question levels open a Coach card with a model that fits the card', tiles.length === 38 && Object.keys(kinds).length >= 9, JSON.stringify(kinds));
    for (let s = 0; s < 5; s++) {
      const comp = tiles.slice(s * 8, s * 8 + 8).map((input, n) => ({ input, left: (n % 2) * 590, top: Math.floor(n / 2) * 380 }));
      if (comp.length) await sharp({ create: { width: 1180, height: 1520, channels: 3, background: '#000' } }).composite(comp).png().toFile(path.join(OUT, 'coach-sheet' + (s + 1) + '.png'));
    }
    // take away: cross out, then count what is left
    await page.evaluate(() => window.__T.startLevel(26)); await page.waitForTimeout(650);
    let q = await page.evaluate(() => ({ a: window.__T.G.q.pics.a, b: window.__T.G.q.pics.b }));
    let its = await page.$$('#modal .m-it');
    for (let n = 0; n < q.b; n++) await its[its.length - 1 - n].click();
    k = await page.evaluate(() => ({ gone: document.querySelectorAll('#modal .m-it.gone').length, out: document.querySelector('#modal .m-out').textContent }));
    check('take-away model: tapping crosses out exactly the number taken away', k.gone === q.b && /left/.test(k.out), JSON.stringify(k));
    its = await page.$$('#modal .m-it:not(.gone)');
    for (const d of its) await d.click();
    await page.waitForTimeout(100);
    await shot(page, 'k7-coach-takeaway');
    k = await page.evaluate(() => document.querySelector('#modal .m-out').textContent);
    check('then counting what is left gives the answer', k === String(q.a - q.b), k + ' vs ' + (q.a - q.b));
    await page.evaluate(() => window.__T.startLevel(26)); await page.waitForTimeout(650);
    q = await page.evaluate(() => ({ a: window.__T.G.q.pics.a, b: window.__T.G.q.pics.b }));
    await page.evaluate(() => Array.from(document.querySelectorAll('#modal .model .btn')).find(b => /Do it for me/.test(b.textContent)).click());
    await page.waitForFunction(o => document.querySelector('#modal .m-out').textContent === String(o.a - o.b), q, { timeout: 9000 });
    check('"Do it for me" takes away and counts by itself', true);
    // make ten: count the empty boxes
    await page.evaluate(() => window.__T.startLevel(36)); await page.waitForTimeout(650);
    q = await page.evaluate(() => ({ a: window.__T.G.q.pics.a, b: window.__T.G.q.pics.b }));
    for (const d of await page.$$('#modal .m-cell:not(.full)')) await d.click();
    await page.waitForTimeout(100);
    await shot(page, 'k8-coach-ten-frame');
    k = await page.evaluate(() => ({ out: document.querySelector('#modal .m-out').textContent, cells: document.querySelectorAll('#modal .m-cell').length, full: document.querySelectorAll('#modal .m-cell.full').length }));
    check('ten frame: full boxes match the question and the empty ones count to the missing number', k.cells === 10 && k.full === q.a && k.out === String(q.b), JSON.stringify(k) + JSON.stringify(q));
    // sentence scenes: show the cars the sentence is about
    await page.evaluate(() => window.__T.startLevel(22)); await page.waitForTimeout(650);
    await shot(page, 'k9-coach-next-to');
    await page.click('#modal [data-act=coach-spot]'); await page.waitForTimeout(500);
    k = await page.evaluate(() => ({ paused: window.__T.G.paused, ring: window.__T.G.spotUntil > window.__T.G.t, keys: window.__T.G.q.scene.keys.length }));
    check('"Show me on the lot" closes the card and rings the car the sentence names', !k.paused && k.ring && k.keys >= 1, JSON.stringify(k));
    await shot(page, 'k10-ring-on-lot');
    await ctx.close();

    // ---- K2: some help, first meeting only; K3: on my own ----
    ({ ctx, page } = await open(browser, IPAD_L, { tag: 'K2', save: base({ read: 2, math: 2, drive: 2 }) }));
    await page.evaluate(() => window.__T.startLevel(10)); await page.waitForTimeout(700);
    const firstMeet = await coachOpen(page);
    await shot(page, 'k11-coach-counting');
    await page.click('#modal [data-act=close]'); await page.waitForTimeout(200);
    await answer(page, 'wrong'); await page.waitForTimeout(900);
    k = await page.evaluate(() => ({ open: !!document.querySelector('#modal.on'), toast: document.querySelector('#toast').textContent, pulse: document.querySelector('#btn-coach').classList.contains('pulse'), btn: !document.querySelector('#btn-coach').hidden }));
    check('some help: after a miss the game explains in a line and points at the Coach sign, without stopping the drive', firstMeet && !k.open && /Coach sign/.test(k.toast) && k.pulse && k.btn, JSON.stringify(k));
    await shot(page, 'k12-some-help-miss');
    await page.evaluate(() => window.__T.startLevel(10)); await page.waitForTimeout(700);
    check('some help: the same kind of question is not explained twice', !(await coachOpen(page)));
    const lotA = await page.evaluate(() => { window.__T.startLevel(4); return JSON.stringify(window.__T.G.lv.npcs); });
    await page.waitForTimeout(600); if (await coachOpen(page)) await page.click('#modal [data-act=close]');
    await answer(page, 'right');
    await page.waitForFunction(() => window.__T.G.round === 2 && !window.__T.G.between, null, { timeout: 5000 });
    const lotB = await page.evaluate(() => JSON.stringify(window.__T.G.lv.npcs));
    check('parked cars stay where they are from one question to the next', lotA === lotB && lotA.length > 20);
    // pausing while the next question is on its way, then starting over, must not skip ahead
    await page.evaluate(() => window.__T.startLevel(10)); await page.waitForTimeout(400);
    await answer(page, 'right');
    await page.click('[data-act=pause]'); await page.waitForTimeout(2200);
    const held = await page.evaluate(() => ({ round: window.__T.G.round, between: window.__T.G.between }));
    await page.click('#modal [data-act=restart]'); await page.waitForTimeout(2500);
    k = await page.evaluate(() => ({ round: window.__T.G.round, between: window.__T.G.between, first: window.__T.G.firstTry }));
    check('pausing holds the next question back, and starting over begins at question one', held.round === 1 && held.between && k.round === 1 && !k.between && k.first === 0, JSON.stringify(held) + JSON.stringify(k));
    // on my own
    await page.evaluate(() => { window.__T.setHelp('math', 1); window.__T.startLevel(16); }); await page.waitForTimeout(700);
    k = await page.evaluate(() => ({ open: !!document.querySelector('#modal.on'), btn: !document.querySelector('#btn-coach').hidden, dots: document.querySelectorAll('#sign-body .dot').length }));
    await answer(page, 'wrong'); await page.waitForTimeout(600);
    const k2 = await page.evaluate(() => ({ open: !!document.querySelector('#modal.on'), btn: !document.querySelector('#btn-coach').hidden, toast: document.querySelector('#toast').textContent }));
    check('on my own: no Coach and no sign until a miss, then the sign appears', !k.open && !k.btn && !k2.open && k2.btn, JSON.stringify(k) + JSON.stringify(k2));
    // the game offers to change the help level
    await page.evaluate(() => { const T = window.__T, S = T.getS(); T.setHelp('math', 2); S.streak.math = 3; T.startLevel(10); }); await page.waitForTimeout(500);
    await finish(page);
    k = await page.evaluate(() => ({ text: (document.querySelector('#modal .suggest') || {}).textContent, btn: (document.querySelector('#modal [data-act=help-nudge]') || {}).textContent }));
    check('four clean math levels in a row: the game offers less help', /going great/.test(String(k.text)) && k.btn === 'Less help', JSON.stringify(k));
    await shot(page, 'k13-offer-less-help');
    await page.click('#modal [data-act=help-nudge]'); await page.waitForTimeout(150);
    k = await page.evaluate(() => ({ math: window.__T.helpOf('math'), text: document.querySelector('#modal .suggest').textContent, saved: JSON.parse(localStorage.getItem('park-it-save-v1')).help.math }));
    check('accepting it lowers the math gauge and saves it', k.math === 1 && k.saved === 1 && /On my own/.test(k.text), JSON.stringify(k));
    await page.evaluate(() => { const T = window.__T, S = T.getS(); S.miss.math = 1; T.startLevel(10); }); await page.waitForTimeout(500);
    await answer(page, 'wrong'); await page.waitForTimeout(300);
    await page.evaluate(() => { const G = window.__T.G; G.lv.answers.forEach(s => { s.cool = false; }); G.car.y = 505; }); await page.waitForTimeout(200);
    await answer(page, 'wrong'); await page.waitForTimeout(300);
    await finish(page);
    k = await page.evaluate(() => ({ text: (document.querySelector('#modal .suggest') || {}).textContent, btn: (document.querySelector('#modal [data-act=help-nudge]') || {}).textContent, stars: document.querySelectorAll('#modal .stars-big .on').length }));
    check('two hard math levels in a row: the game offers more help', /tricky/.test(String(k.text)) && k.btn === 'More help', JSON.stringify(k));
    await shot(page, 'k14-offer-more-help');
    await ctx.close();

    // ---- K4: reading help with a voice (a stand-in voice that records what it is asked to say) ----
    const VOICE = 'window.__said=[];Object.defineProperty(window,"speechSynthesis",{configurable:true,value:{speak:function(u){window.__said.push(u.text);setTimeout(function(){u.onstart&&u.onstart()},5)},cancel:function(){},speaking:false,pending:false}});window.SpeechSynthesisUtterance=function(t){this.text=t};';
    ({ ctx, page } = await open(browser, IPAD_L, { tag: 'K4', save: base({ read: 3, math: 1, drive: 2 }), init: VOICE }));
    await page.click('[data-act=map]'); await page.waitForTimeout(200);
    await page.click('[data-act=level][data-i="5"]'); await page.waitForTimeout(700);
    k = await page.evaluate(() => ({ open: !!document.querySelector('#modal.on .card.coach'), said: window.__said.length, hear: document.querySelectorAll('#modal .m-wtile.hear').length, say: !!document.querySelector('#modal [data-act=coach-say]') }));
    check('lots of reading help: the Coach opens with words that can be tapped; nothing speaks before a first tap', k.open && k.said === 0 && k.hear >= 3 && k.say, JSON.stringify(k));
    await shot(page, 'k15-coach-reading-lots');
    await page.click('#modal [data-act=coach-say]'); await page.waitForTimeout(100);
    await page.click('#modal .m-wtile.hear'); await page.waitForTimeout(100);
    k = await page.evaluate(() => ({ said: window.__said.slice(), word: document.querySelector('#modal .m-wtile.hear').textContent }));
    check('"Read it to me" reads the idea and the question; tapping a word says that word', k.said.length === 2 && /first sound/.test(k.said[0]) && /Which word matches/.test(k.said[0]) && k.said[1] === k.word, JSON.stringify(k));
    await page.click('#modal [data-act=close]'); await page.waitForTimeout(200);
    await answer(page, 'right');
    await page.waitForFunction(() => window.__T.G.round === 2 && !window.__T.G.between, null, { timeout: 5000 }); await page.waitForTimeout(200);
    k = await page.evaluate(() => window.__said.slice(2));
    check('once the voice has spoken, the answer and the next question are read aloud by themselves', k.length === 2 && /^That word is \w+\.$/.test(k[0]) && /Which word matches/.test(k[1]), JSON.stringify(k));
    await page.evaluate(() => window.__T.startLevel(16)); await page.waitForTimeout(600);
    k = await page.evaluate(() => ({ open: !!document.querySelector('#modal.on'), last: window.__said[window.__said.length - 1] }));
    check('reading help also reads math questions aloud, while math stays "on my own"', !k.open && /What is \d+ plus \d+/.test(k.last), JSON.stringify(k));
    await ctx.close();

    // ---- K6: the cards on small screens ----
    for (const [tag, vp] of [['kp-phone-portrait', PHONE_P], ['kl-phone-landscape', PHONE_L], ['ki-ipad-portrait', IPAD_P]]) {
      ({ ctx, page } = await open(browser, vp, { tag, save: base({ read: 2, math: 3, drive: 2 }) }));
      await page.click('[data-act=help]'); await page.waitForTimeout(250); await shot(page, tag + '-1-help');
      k = await page.evaluate(() => { const c = document.querySelector('#modal .card'), r = c.getBoundingClientRect(); return { wide: Array.from(c.querySelectorAll('*')).some(e => e.getBoundingClientRect().right > r.right + 1), w: Math.round(r.width), vw: window.innerWidth }; });
      check(tag + ': the help gauges fit the card', !k.wide && k.w <= k.vw, JSON.stringify(k));
      await page.click('#modal [data-act=help-done]');
      await page.evaluate(() => window.__T.startLevel(37)); await page.waitForTimeout(700); await shot(page, tag + '-2-coach-big-sum');
      k = await page.evaluate(() => { const c = document.querySelector('#modal .card'), r = c.getBoundingClientRect(); return { open: c.classList.contains('coach'), wide: Array.from(c.querySelectorAll('*')).some(e => e.getBoundingClientRect().right > r.right + 1) }; });
      check(tag + ': a 20-dot Coach card fits the card width', k.open && !k.wide, JSON.stringify(k));
      await page.click('#modal [data-act=close]'); await page.waitForTimeout(300); await shot(page, tag + '-3-level');
      const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1 || document.documentElement.scrollHeight > window.innerHeight + 1);
      check(tag + ': page still does not scroll', !over);
      await ctx.close();
    }
  }

  await browser.close();
  console.log(results.join('\n'));
  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
})().catch(e => { console.error('TEST CRASHED', e); process.exit(1); });
