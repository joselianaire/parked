// Opens the PUBLIC link the way a signed-out visitor would, and reports what loads and what fails.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
const URL_ = process.argv[2] || 'https://claude.ai/artifact/Gk3eJBFV4apvt2PTPdz8hv';
const UA = process.argv[3] === 'desktop' ? undefined : 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--proxy-server=http://127.0.0.1:33851'] });
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: !!UA, userAgent: UA });
  const page = await ctx.newPage();
  const log = [];
  const t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') log.push(at() + ' console.' + m.type() + ': ' + m.text().slice(0, 300)); });
  page.on('pageerror', e => log.push(at() + ' pageerror: ' + String(e.message).slice(0, 300)));
  page.on('requestfailed', r => log.push(at() + ' FAILED ' + r.url().slice(0, 140) + '  ' + (r.failure() ? r.failure().errorText : '')));
  page.on('response', r => { if (r.status() >= 400) log.push(at() + ' HTTP ' + r.status() + ' ' + r.url().slice(0, 140)); });
  page.on('framenavigated', f => { if (f !== page.mainFrame()) log.push(at() + ' frame -> ' + f.url().slice(0, 140)); });
  let nav = 'ok';
  try { await page.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 45000 }); } catch (e) { nav = 'NAV ERROR ' + e.message.split('\n')[0]; }
  console.log('navigation:', nav, at());
  for (const wait of [4000, 8000, 14000]) {
    await page.waitForTimeout(wait);
    const frames = page.frames().map(f => f.url().slice(0, 110));
    let game = null;
    for (const f of page.frames()) {
      try {
        const r = await f.evaluate(() => { const h = document.querySelector('#home-chip'); return h ? { tag: document.title, chip: h.textContent, save: (document.querySelector('#home-save') || {}).textContent, next: (document.querySelector('#home-next') || {}).textContent, claude: typeof window.claude, hot: !!(window.claude && window.claude.hot), fonts: document.fonts ? document.fonts.size : -1 } : null; });
        if (r) game = r;
      } catch (e) {}
    }
    console.log('--- at', at(), '\nframes:', JSON.stringify(frames), '\ngame page state:', JSON.stringify(game));
    await page.screenshot({ path: path.join(__dirname, 'shots', 'live-' + at().replace('.', '_') + '.png') });
  }
  const text = (await page.evaluate(() => document.body.innerText).catch(() => '')).replace(/\s+/g, ' ').slice(0, 400);
  console.log('visible text on the outer page:', text);
  console.log('LOG (' + log.length + ' lines):\n' + log.slice(0, 60).join('\n'));
  await browser.close();
})().catch(e => { console.error('CRASH', e.message); process.exit(1); });
