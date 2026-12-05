// Time each page for a signed-in learner (and the teacher), on a simulated phone on 4G.
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8788';
const FS = 'http://127.0.0.1:8080/v1/projects/roboticsclass-b0eaf/databases/(default)/documents';
const owner = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
const SETUP = process.argv[2] !== 'nosetup';
const ready = async (p) => p.waitForFunction(() => {
  const m = document.querySelector('#app'); if (!m) return false;
  const t = m.innerText;
  return t.length > 40 && !m.querySelector('.skel') && !/Loading|Checking/.test(t);
}, null, { timeout: 60000 });
(async () => {
  const b = await chromium.launch();
  const mk = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h } }); c.setDefaultTimeout(60000); const p = await c.newPage(); return { c, p }; };
  if (SETUP) {
    await fetch('http://127.0.0.1:8080/emulator/v1/projects/roboticsclass-b0eaf/databases/(default)/documents', { method: 'DELETE' });
    await fetch('http://127.0.0.1:9099/emulator/v1/projects/roboticsclass-b0eaf/accounts', { method: 'DELETE' });
    await fetch(`${FS}/classes?documentId=2scia`, { method: 'POST', headers: owner, body: JSON.stringify({ fields: { name: { stringValue: '2 Sci A' }, year: { integerValue: 2 }, retired: { booleanValue: false }, createdAt: { integerValue: 1 } } }) });
    const T = await mk(1280, 900);
    await T.p.goto(BASE + '/teacher'); await T.p.click('[data-mode=new]');
    await T.p.fill('input[name=name]', 'Mr Addoh'); await T.p.fill('input[name=email]', 't@k.test'); await T.p.fill('input[name=password]', 'robotics2026');
    await T.p.click('[data-submit]'); await T.p.waitForSelector('[data-uid]');
    const tuid = await T.p.locator('[data-uid]').innerText();
    await fetch(`${FS}/teachers?documentId=${tuid}`, { method: 'POST', headers: owner, body: '{"fields":{"name":{"stringValue":"x"}}}' });
    await T.p.click('[data-act=recheck]');
    await T.p.click('[data-tab=curriculum]'); await T.p.click('[data-seed]'); await T.p.waitForSelector('table.data');
    await T.p.click('[data-year="2"]'); await T.p.click('[data-publishall]'); await T.p.click('.modal [data-a=yes]'); await T.p.waitForTimeout(1500);
    for (const k of ['society-1', 'society-2']) { await T.p.click('[data-tab=lessons]'); await T.p.click('[data-ready]'); await T.p.click(`[data-addready="${k}"]`); await T.p.waitForSelector('input[name=title]'); await T.p.check('input[name=published]'); await T.p.click('[data-save]'); await T.p.waitForSelector('table.data'); }
    for (const k of ['society-1-check', 'society-2-check']) { await T.p.click('[data-tab=tests]'); await T.p.click('[data-ready]'); await T.p.click(`[data-addready="${k}"]`); await T.p.waitForSelector('input[name=published]'); await T.p.check('input[name=published]'); await T.p.click('[data-save]'); await T.p.waitForSelector('table.data'); }
    for (const k of ['society-2-application', 'society-2-trends', 'society-1-edubot']) { await T.p.click('[data-tab=assignments]'); await T.p.click('[data-ready]'); await T.p.click(`[data-addready="${k}"]`); await T.p.waitForSelector('input[name=published]'); await T.p.check('input[name=published]'); await T.p.click('button[type=submit]'); await T.p.waitForTimeout(1200); }
    await T.c.close();
  }
  const L = await mk(390, 844);
  if (SETUP) {
    await L.p.goto(BASE); await L.p.waitForSelector('.modal select[name=cls]'); await L.p.click('.modal [data-mode=new]');
    await L.p.fill('.modal input[name=name]', 'Ama Owusu'); await L.p.selectOption('.modal select[name=cls]', '2scia');
    await L.p.fill('.modal input[name=pin]', '135790'); await L.p.fill('.modal input[name=pin2]', '135790');
    await L.p.click('.modal [data-submit]'); await L.p.waitForSelector('#learner-chip:not([hidden])');
    await L.c.storageState({ path: __dirname + '/learner-state.json' });
  }
  await L.c.close();
  // Measure, on a fresh tab with the signed-in learner (IndexedDB is not in storageState, so sign-in is via a fresh login)
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); ctx.setDefaultTimeout(60000);
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await p.goto(BASE); await p.waitForSelector('.modal select[name=cls]');
  await p.fill('.modal input[name=name]', 'Ama Owusu'); await p.selectOption('.modal select[name=cls]', '2scia'); await p.fill('.modal input[name=pin]', '135790'); await p.click('.modal [data-submit]'); await p.waitForSelector('#learner-chip:not([hidden])');
  await p.waitForTimeout(1500);
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: Number(process.env.LAT || 150), downloadThroughput: Number(process.env.DOWN || 1.6e6) / 8, uploadThroughput: 750e3 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU || 4) });
  const pages = ['/', '/learn', '/learn/u2-1-1', '/assignments', '/progress', '/notifications', '/wassce', '/profile', '/portfolio'];
  const lessonHref = null;
  console.log('Full page load (open the site at this address), phone on 4G:');
  for (const url of pages) { const t0 = Date.now(); await p.goto(BASE + url); await ready(p); console.log(`  ${url.padEnd(16)} ${Date.now() - t0} ms`); }
  console.log('Moving between pages inside the site:');
  await p.goto(BASE + '/'); await ready(p); await p.waitForTimeout(500);
  for (const url of [...pages.slice(1), '/']) {
    const t0 = Date.now(); await p.evaluate((u) => { const a = document.createElement('a'); a.href = u; document.body.appendChild(a); a.click(); a.remove(); }, url); await p.waitForTimeout(50); await ready(p);
    console.log(`  ${url.padEnd(16)} ${Date.now() - t0} ms`);
  }
  // A lesson page
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('wassce.lesson.')) localStorage.removeItem(k); });
  await p.goto(BASE + '/learn/u2-1-1'); await ready(p); await p.waitForTimeout(3000);
  const href = await p.locator('a[href^="/lessons/"]').first().getAttribute('href');
  let t0 = Date.now(); await p.click(`a[href="${href}"]`); await p.waitForSelector('.lesson'); console.log(`  lesson, first time (full load) ${Date.now() - t0} ms`);
  t0 = Date.now(); await p.goto(BASE + href); await p.waitForSelector('.lesson'); console.log(`  lesson, again (full load) ${Date.now() - t0} ms`);
  t0 = Date.now(); await p.goto(BASE + '/'); await ready(p); console.log(`  home again ${Date.now() - t0} ms`);
  await b.close();
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
