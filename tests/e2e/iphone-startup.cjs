const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ ...devices['iPhone 13'] }); const p = await c.newPage(); const seen = [];
  p.on('request', (r) => { const u = r.url(); if (/apis\.google|firebaseapp\.com|__\/auth\/iframe/.test(u)) seen.push(u); });
  const t0 = Date.now(); await p.goto('http://127.0.0.1:8788/');
  const skel = await p.locator('#app .skel').count().catch(() => 0);
  await p.waitForSelector('.modal select[name=cls]');
  await p.fill('.modal input[name=name]', 'Ama Owusu'); await p.selectOption('.modal select[name=cls]', '2scia'); await p.fill('.modal input[name=pin]', '135790'); await p.click('.modal [data-submit]'); await p.waitForSelector('#learner-chip:not([hidden])');
  const t1 = Date.now(); await p.reload(); await p.waitForSelector('#learner-chip:not([hidden])'); await p.waitForSelector('#app .titleblock, #app h1');
  console.log('placeholders shown at once:', skel > 0, '| google helper requests:', seen.length, '| signed in again after reload in', Date.now() - t1, 'ms');
  await b.close();
})();
