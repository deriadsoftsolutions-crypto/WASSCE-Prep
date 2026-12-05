// Pages draw from the device's copy at once, and redraw when the server has something newer.
const RUN = Date.now() % 100000;
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8788';
let fails = 0; const check = (l, ok, x = '') => { if (!ok) fails++; console.log(ok ? 'ok  ' : 'FAIL', l, x); };
(async () => {
  // Uses the accounts made by perf-local.cjs (run it first): teacher t@k.test, learner Ama Owusu / 2 Sci A.
  const b = await chromium.launch(); const errs = [];
  const L = await b.newContext({ viewport: { width: 390, height: 844 } }); const lp = await L.newPage(); lp.on('pageerror', (e) => errs.push(e.message)); lp.setDefaultTimeout(30000);
  await lp.goto(BASE); await lp.waitForSelector('.modal select[name=cls]');
  await lp.fill('.modal input[name=name]', 'Ama Owusu'); await lp.selectOption('.modal select[name=cls]', '2scia'); await lp.fill('.modal input[name=pin]', '135790'); await lp.click('.modal [data-submit]'); await lp.waitForSelector('#learner-chip:not([hidden])');
  await lp.goto(BASE + '/assignments'); await lp.waitForSelector('#cw-todo'); await lp.waitForTimeout(1500);
  check('before: the new title is not there', !new RegExp(`Swift${RUN} test`).test(await lp.locator('main').innerText()));
  await lp.goto(BASE + '/'); await lp.waitForSelector('#due'); await lp.waitForTimeout(1000);
  const before = Number((await lp.locator('#due').innerText()).match(/\((\d+)\)/)[1]);
  // The learner closes the site; the teacher publishes a new assignment.
  await lp.goto('about:blank');
  const T = await b.newContext({ viewport: { width: 1280, height: 900 } }); const tp = await T.newPage(); tp.setDefaultTimeout(30000);
  await tp.goto(BASE + '/teacher'); await tp.fill('input[name=email]', 't@k.test'); await tp.fill('input[name=password]', 'robotics2026'); await tp.click('[data-submit]');
  await tp.waitForSelector('[data-tab=assignments]'); await tp.click('[data-tab=assignments]'); await tp.click('[data-new]'); await tp.waitForSelector('input[name=title]');
  await tp.fill('input[name=title]', `Swift${RUN} test assignment`); await tp.check('input[name=published]'); await tp.click('button[type=submit]'); await tp.waitForTimeout(2500);
  // The learner opens Home and then Classwork again: drawn at once from the old copy, then the new work appears by itself.
  const t0 = Date.now(); await lp.goto(BASE + '/'); await lp.waitForSelector('#app .card, #app h1'); const drawn = Date.now() - t0;
  await lp.waitForFunction((n) => { const m = document.querySelector('#due')?.textContent.match(/\((\d+)\)/); return m && Number(m[1]) === n + 1; }, before, { timeout: 15000 }).catch(() => {});
  const after = Number((await lp.locator('#due').innerText()).match(/\((\d+)\)/)[1]);
  check('home redraws by itself with the new work (To do count goes up)', after === before + 1, `drawn in ${drawn} ms, ${before} -> ${after}`);
  await lp.click('a[data-nav=assignments]'); await lp.waitForSelector('#cw-todo');
  check('classwork lists it', new RegExp(`Swift${RUN} test`).test(await lp.locator('main').innerText()));
  check('no page errors', !errs.length, errs.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('TEST FAILED', e.message); process.exit(1); });
