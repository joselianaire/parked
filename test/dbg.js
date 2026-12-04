const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 760 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto('file://' + path.join(__dirname, '../dist/test.html'));
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__T.startLevel(2));
  await page.waitForTimeout(300);
  await page.keyboard.down('ArrowUp');
  for (let i = 0; i < 16; i++) {
    await page.waitForTimeout(300);
    console.log(JSON.stringify(await page.evaluate(() => { const G = window.__T.G; return { t: +G.t.toFixed(2), y: +G.car.y.toFixed(1), v: +G.car.v.toFixed(1), bumps: G.bumps, done: G.done, inSpot: !!G.inSpot, toast: document.querySelector('#toast').textContent }; })));
  }
  await page.keyboard.up('ArrowUp');
  await browser.close();
})();
