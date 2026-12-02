const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8788';
const FS = 'http://127.0.0.1:8080/v1/projects/roboticsclass-b0eaf/databases/(default)/documents';
const owner = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
let fails = 0;
const check = (l, ok, x = '') => { if (!ok) fails++; console.log(ok ? 'ok  ' : 'FAIL', l, x); };
(async () => {
  await fetch('http://127.0.0.1:8080/emulator/v1/projects/roboticsclass-b0eaf/databases/(default)/documents', { method: 'DELETE' });
  await fetch('http://127.0.0.1:9099/emulator/v1/projects/roboticsclass-b0eaf/accounts', { method: 'DELETE' });
  for (const [id, name] of [['2scia', '2 Sci A'], ['2scib', '2 Sci B']]) await fetch(`${FS}/classes?documentId=${id}`, { method: 'POST', headers: owner, body: JSON.stringify({ fields: { name: { stringValue: name }, year: { integerValue: 2 }, retired: { booleanValue: false }, createdAt: { integerValue: 1 } } }) });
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
  for (const [k, due] of [['society-2-application', ''], ['society-2-trends', '2026-01-10T10:00']]) {
    await T.p.click('[data-tab=assignments]'); await T.p.click('[data-ready]'); await T.p.click(`[data-addready="${k}"]`); await T.p.waitForSelector('input[name=published]');
    if (due) await T.p.fill('input[name=due]', due);
    await T.p.check('input[name=published]'); await T.p.click('button[type=submit]'); await T.p.waitForTimeout(1500);
  }
  const docs = (await (await fetch(`${FS}/assignments`, { headers: { Authorization: 'Bearer owner' } })).json()).documents;
  const aid = docs.find((d) => /cover letter/.test(d.fields.title.stringValue)).name.split('/').pop();
  const tid = (await (await fetch(`${FS}/assessments`, { headers: { Authorization: 'Bearer owner' } })).json()).documents[0].name.split('/').pop();
  // Learner
  const L = await mk(390, 844);
  await L.p.goto(BASE); await L.p.waitForSelector('.modal select[name=cls]'); await L.p.click('.modal [data-mode=new]');
  await L.p.fill('.modal input[name=name]', 'Ama Owusu'); await L.p.selectOption('.modal select[name=cls]', '2scia');
  await L.p.fill('.modal input[name=pin]', '135790'); await L.p.fill('.modal input[name=pin2]', '135790');
  await L.p.click('.modal [data-submit]'); await L.p.waitForSelector('#learner-chip:not([hidden])');
  const luid = await L.p.evaluate(() => JSON.parse(localStorage.getItem('wassce.learner') || 'null')?.id ?? Object.keys(localStorage).find((k) => k.startsWith('wassce.mywork.v1.'))?.slice(17));
  await L.p.goto(`${BASE}/assignments/${aid}`); await L.p.waitForSelector('[data-text]');
  await L.p.fill('[data-text]', 'My cover letter and CV.'); await L.p.click('[data-submit]'); await L.p.waitForSelector('[data-status] .mark-ok');
  await L.p.goto(`${BASE}/tests/${tid}`); await L.p.click('[data-start]'); await L.p.click('[data-a=yes]'); await L.p.waitForSelector('[data-q]');
  const cards = L.p.locator('[data-q]'); const n = await cards.count();
  for (let i = 0; i < n; i++) { const c = cards.nth(i); if (await c.locator('[data-opt]').count()) await c.locator('[data-opt]').first().click(); else await c.locator('[data-short]').fill('Manufacturing and healthcare.'); }
  await L.p.click('[data-submit]'); await L.p.click('[data-a=yes]'); await L.p.waitForTimeout(1500);
  await L.p.goto(`${BASE}/questions`); await L.p.waitForSelector('[data-ask] textarea');
  await L.p.fill('[data-ask] textarea', 'Can I bring my own robot kit to school?'); await L.p.click('[data-ask] button[type=submit]'); await L.p.waitForTimeout(1500);
  // Date of birth (as the learner would set it in Profile)
  const lid = (await (await fetch(`${FS}/learners`, { headers: { Authorization: 'Bearer owner' } })).json()).documents[0].name.split('/').pop();
  await fetch(`${FS}/learners/${lid}?updateMask.fieldPaths=dob&updateMask.fieldPaths=shareBirthday`, { method: 'PATCH', headers: owner, body: JSON.stringify({ fields: { dob: { stringValue: '2010-03-15' }, shareBirthday: { booleanValue: false } } }) });
  // Teacher: Classes -> the learner's name
  await T.p.click('[data-tab=classes]'); await T.p.waitForSelector('details'); await T.p.locator('summary', { hasText: 'Learners in 2 Sci A' }).click();
  await T.p.click('a.learner-link:has-text("Ama Owusu")'); await T.p.waitForSelector('.learner-head');
  check('profile page url', T.p.url().endsWith(`/teacher/learner/${lid}`), T.p.url());
  const txt = await T.p.locator('main').innerText();
  check('name, class, year', /Ama Owusu/.test(txt) && /2 Sci A/.test(txt) && /STEM 2/.test(txt));
  check('date of birth and age, privacy shown', /15 Mar 2010|Mar 15, 2010/.test(txt) && /age 16/.test(txt) && /Keeps their birthday private/.test(txt), txt.slice(0, 400).replace(/\s+/g, ' '));
  check('test taken, to mark', /Robots and society 2 check/.test(txt) && /Taken, to mark/.test(txt));
  check('assignment handed in, to mark', /Handed in, to mark/.test(txt));
  check('missed assignment flagged', /Missing/.test(txt) && /robotics trends and future jobs/i.test(txt));
  check('question listed', /bring my own robot kit/.test(txt) && /Waiting/.test(txt));
  check('stats', /1 of 1 taken/.test(txt) && /1 of 2 handed in/.test(txt), txt.match(/of \d+ (taken|handed in)/g));
  await T.p.screenshot({ path: __dirname + '/shots/learner-profile.png', fullPage: true });
  // Mark the assignment, come back: average shows
  await T.p.goto(`${BASE}/teacher#assignments`); await T.p.waitForSelector('[data-open]');
  await T.p.locator('tr', { hasText: 'cover letter' }).locator('[data-open]').click(); await T.p.waitForSelector('[data-scorerow]');
  const rows = T.p.locator('[data-scorerow]'); for (let i = 0; i < await rows.count(); i++) await rows.nth(i).locator('[data-score="1"]').click();
  await T.p.click('[data-save="stay"]'); await T.p.waitForSelector('[data-saved] .mark-ok');
  await T.p.click('a.learner-link:has-text("Ama Owusu")'); await T.p.waitForSelector('.learner-head');
  const t2 = await T.p.locator('main').innerText();
  check('marked with average', /7 \/ 20/.test(t2) && /35%/.test(t2));
  // Move class
  await T.p.selectOption('[data-move] select', '2scib'); await T.p.click('[data-move] button'); await T.p.click('.modal [data-a=yes]'); await T.p.waitForTimeout(1500);
  check('moved to 2 Sci B', /2 Sci B/.test(await T.p.locator('.learner-head').innerText()));
  // Reset PIN
  await T.p.click('[data-pin]'); await T.p.click('.modal [data-a=yes]'); await T.p.waitForSelector('[data-pinout] .pin-box, [data-pinout] .mark-bad');
  const pin = (await T.p.locator('.pin-box b').innerText().catch(() => '')).trim();
  check('new PIN shown', /^\d{6}$/.test(pin), await T.p.locator('[data-pinout]').innerText());
  // Learner signs in with the new PIN (on another phone)
  const L2 = await mk(390, 844);
  await L2.p.goto(BASE); await L2.p.waitForSelector('.modal select[name=cls]');
  await L2.p.fill('.modal input[name=name]', 'Ama Owusu'); await L2.p.selectOption('.modal select[name=cls]', '2scib');
  await L2.p.fill('.modal input[name=pin]', pin); await L2.p.click('.modal [data-submit]');
  await L2.p.waitForSelector('#learner-chip:not([hidden])', { timeout: 15000 }).catch(() => null);
  check('learner signs in with the new PIN', await L2.p.locator('#learner-chip:not([hidden])').count() === 1, await L2.p.locator('.modal').innerText().catch(() => ''));
  // A learner cannot open the teacher's profile page
  await L2.p.goto(`${BASE}/teacher/learner/${lid}`); await L2.p.waitForTimeout(2000);
  check('learners are kept out', /Only teachers/.test(await L2.p.locator('main').innerText()));
  // Nobody signed in cannot call the PIN reset
  const r = await fetch(`${BASE}/api/learner-pin`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: lid }) });
  check('PIN reset needs a teacher sign-in', r.status === 401, r.status);
  check('no page errors', errs.length === 0, errs.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('TEST FAILED', e.message); process.exit(1); });
