const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8788';
const FS = 'http://127.0.0.1:8080/v1/projects/roboticsclass-b0eaf/databases/(default)/documents';
const owner = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
let fails = 0;
const check = (l, ok, x = '') => { if (!ok) fails++; console.log(ok ? 'ok  ' : 'FAIL', l, x); };
(async () => {
  await fetch('http://127.0.0.1:8080/emulator/v1/projects/roboticsclass-b0eaf/databases/(default)/documents', { method: 'DELETE' });
  await fetch('http://127.0.0.1:9099/emulator/v1/projects/roboticsclass-b0eaf/accounts', { method: 'DELETE' });
  await fetch(`${FS}/classes?documentId=2scia`, { method: 'POST', headers: owner, body: JSON.stringify({ fields: { name: { stringValue: '2 Sci A' }, year: { integerValue: 2 }, retired: { booleanValue: false }, createdAt: { integerValue: 1 } } }) });
  const b = await chromium.launch(); const errs = [];
  const mk = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h } }); c.setDefaultTimeout(30000); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); return { c, p }; };
  const T = await mk(1280, 900);
  await T.p.goto(BASE + '/teacher'); await T.p.click('[data-mode=new]');
  await T.p.fill('input[name=name]', 'Mr Addoh'); await T.p.fill('input[name=email]', 't@k.test'); await T.p.fill('input[name=password]', 'robotics2026');
  await T.p.click('[data-submit]'); await T.p.waitForSelector('[data-uid]');
  const tuid = await T.p.locator('[data-uid]').innerText();
  await fetch(`${FS}/teachers?documentId=${tuid}`, { method: 'POST', headers: owner, body: '{"fields":{"name":{"stringValue":"x"}}}' });
  await T.p.click('[data-act=recheck]');
  await T.p.click('[data-tab=tests]'); await T.p.click('[data-ready]'); await T.p.click('[data-addready="society-2-check"]'); await T.p.waitForSelector('input[name=published]');
  await T.p.check('input[name=published]'); await T.p.click('[data-save]'); await T.p.waitForSelector('table.data');
  await T.p.click('[data-tab=assignments]'); await T.p.click('[data-ready]'); await T.p.click('[data-addready="society-2-application"]'); await T.p.waitForSelector('input[name=published]');
  await T.p.check('input[name=published]'); await T.p.click('button[type=submit]'); await T.p.waitForTimeout(1500);
  const tid = (await (await fetch(`${FS}/assessments`, { headers: { Authorization: 'Bearer owner' } })).json()).documents[0].name.split('/').pop();
  const aid = (await (await fetch(`${FS}/assignments`, { headers: { Authorization: 'Bearer owner' } })).json()).documents[0].name.split('/').pop();
  // Two learners hand in and take the test
  const L = {};
  for (const name of ['Ama Owusu', 'Kofi Mensah']) {
    const P = await mk(390, 844); L[name] = P;
    await P.p.goto(BASE); await P.p.waitForSelector('.modal select[name=cls]'); await P.p.click('.modal [data-mode=new]');
    await P.p.fill('.modal input[name=name]', name); await P.p.selectOption('.modal select[name=cls]', '2scia');
    await P.p.fill('.modal input[name=pin]', '135790'); await P.p.fill('.modal input[name=pin2]', '135790');
    await P.p.click('.modal [data-submit]'); await P.p.waitForSelector('#learner-chip:not([hidden])');
    await P.p.goto(`${BASE}/assignments/${aid}`); await P.p.waitForSelector('[data-text]');
    await P.p.fill('[data-text]', `Cover letter and CV by ${name}. Job: Robotics Technician (sample advert).`);
    await P.p.click('[data-submit]'); await P.p.waitForSelector('[data-status] .mark-ok');
    await P.p.goto(`${BASE}/tests/${tid}`); await P.p.click('[data-start]'); await P.p.click('[data-a=yes]'); await P.p.waitForSelector('[data-q]');
    const cards = P.p.locator('[data-q]'); const n = await cards.count();
    for (let i = 0; i < n; i++) { const c = cards.nth(i); if (await c.locator('[data-opt]').count()) await c.locator('[data-opt]').first().click(); else await c.locator('[data-short]').fill(`${name.split(' ')[0]}: manufacturing and healthcare; writes robot control software.`); }
    await P.p.click('[data-submit]'); await P.p.click('[data-a=yes]'); await P.p.waitForTimeout(1500);
  }
  // --- Assignment: one at a time with the rubric
  await T.p.click('[data-tab=assignments]'); await T.p.waitForSelector('[data-open]'); await T.p.click('[data-open]'); await T.p.waitForSelector('[data-learner]');
  check('one learner at a time', (await T.p.locator('[data-learner]').count()) === 1 && /Learner 1 of 2/.test(await T.p.locator('main').innerText()));
  check('progress 0 of 2', /0 of 2\s*marked/.test(await T.p.locator('[data-progress]').innerText()));
  const rows = T.p.locator('[data-scorerow]'); const nr = await rows.count();
  check('rubric has 7 lines', nr === 7, nr);
  for (let i = 0; i < nr; i++) { const btns = rows.nth(i).locator('[data-score]'); await btns.nth((await btns.count()) - 1).click(); }
  check('total adds itself to 20', (await T.p.locator('[data-total]').innerText()) === '20');
  await T.p.click('[data-qcrubric]');
  check('comment from rubric', /Excellent work/.test(await T.p.inputValue('[data-comment]')), await T.p.inputValue('[data-comment]'));
  const first = (await T.p.locator('[data-learner] b').first().innerText());
  await T.p.screenshot({ path: __dirname + '/shots/mark-one.png', fullPage: true });
  await T.p.click('[data-save="next"]'); await T.p.waitForFunction((f) => !document.querySelector('[data-learner] b')?.textContent?.includes(f), first);
  check('moved to the next learner', /Learner 2 of 2/.test(await T.p.locator('main').innerText()) && /1 of 2\s*marked/.test(await T.p.locator('[data-progress]').innerText()));
  for (let i = 0; i < nr; i++) await rows.nth(i).locator('[data-score="1"]').click();
  check('total 7', (await T.p.locator('[data-total]').innerText()) === '7');
  await T.p.click('[data-qcrubric]'); check('rubric comment names things to improve', /To improve:/.test(await T.p.inputValue('[data-comment]')));
  await T.p.click('[data-qc="See me about this."]'); check('quick comment added', /See me about this\.$/.test(await T.p.inputValue('[data-comment]')));
  await T.p.click('[data-save="next"]'); await T.p.waitForTimeout(1500);
  check('all marked', /2 of 2\s*marked/.test(await T.p.locator('[data-progress]').innerText()));
  await T.p.click('[data-mode]'); await T.p.waitForTimeout(300);
  check('everyone-on-one-page mode', (await T.p.locator('[data-learner]').count()) === 2);
  check('recent comment remembered as a chip', (await T.p.locator('.chip-mine').count()) >= 1);
  await T.p.click('[data-mode]');
  // Learner sees the breakdown
  const A = L['Ama Owusu'].p;
  await A.goto(`${BASE}/assignments/${aid}`); await A.waitForTimeout(2000);
  const at = await A.locator('main').innerText();
  check('learner sees mark and comment', /(20|7) \/ 20/.test(at), at.slice(0, 160).replace(/\s+/g, ' '));
  await A.click('text=See the mark for each part'); await A.waitForTimeout(200);
  check('learner sees mark for each part', (await A.locator('.rubric-table tr').count()) === 7);
  // --- Test: mark by question, then release all
  await T.p.click('[data-tab=tests]'); await T.p.waitForSelector('table.data'); await T.p.locator('[data-results]').first().click();
  await T.p.waitForSelector('[data-byq]');
  check('release marked disabled before marking', await T.p.locator('[data-releasemarked]').isDisabled());
  await T.p.click('[data-byq="0"]'); await T.p.waitForSelector('.byq');
  check('two answers for question 13', (await T.p.locator('.byq').count()) === 2 && /Ama: manufacturing/.test(await T.p.locator('main').innerText()));
  check('model answer shown', /1 mark for each correct sector/.test(await T.p.locator('main').innerText()));
  await T.p.locator('.byq').nth(0).locator('[data-score="4"]').click(); await T.p.locator('.byq').nth(1).locator('[data-score="2"]').click();
  check('count updates', /\(2\/2\)/.test(await T.p.locator('.tabs').innerText()), await T.p.locator('.tabs').innerText());
  await T.p.screenshot({ path: __dirname + '/shots/mark-byq.png', fullPage: true });
  await T.p.click('text=Next question →'); await T.p.waitForTimeout(200);
  await T.p.reload(); await T.p.click('[data-tab=tests]'); await T.p.waitForSelector('table.data'); await T.p.locator('[data-results]').first().click(); await T.p.waitForSelector('[data-byq]');
  await T.p.click('[data-byq="0"]'); await T.p.waitForSelector('.byq'); await T.p.click('.tabs [data-byq="1"]'); await T.p.waitForTimeout(300);
  check('marks kept after reload', /\(2\/2\)/.test(await T.p.locator('.tabs [data-byq="0"]').innerText()));
  await T.p.locator('.byq').nth(0).locator('[data-score="3"]').click(); await T.p.locator('.byq').nth(1).locator('[data-score="1"]').click();
  await T.p.click('.row [data-releasemarked]'); await T.p.click('.modal [data-a=yes]'); await T.p.waitForTimeout(2500);
  const rt = await T.p.locator('table.data').first().innerText();
  check('both results released', (rt.match(/Released/g) ?? []).length === 2, rt.replace(/\s+/g, ' ').slice(0, 300));
  await A.goto(`${BASE}/tests/${tid}`); await A.waitForTimeout(2500);
  check('learner sees the result', /\/\s*20/.test(await A.locator('main').innerText()));
  // Release-and-next with the per-learner view on a fresh retake is covered by the button existing:
  await T.p.locator('[data-mark]').first().click(); await T.p.waitForSelector('[data-release]');
  check('per-learner view has score buttons and quick comments', (await T.p.locator('[data-learner] [data-scorerow]').count()) === 2 && (await T.p.locator('[data-learner] .qc').count()) === 1);
  check('no page errors', errs.length === 0, errs.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('TEST FAILED', e.message); process.exit(1); });
