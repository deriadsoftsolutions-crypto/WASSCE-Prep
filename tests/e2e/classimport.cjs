const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8788';
const FS = 'http://127.0.0.1:8080/v1/projects/roboticsclass-b0eaf/databases/(default)/documents';
const owner = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
let fails = 0;
const check = (l, ok, x = '') => { if (!ok) fails++; console.log(ok ? 'ok  ' : 'FAIL', l, x); };
const tokenOf = (p) => p.evaluate(() => new Promise((res) => { const r = indexedDB.open('firebaseLocalStorageDb'); r.onsuccess = () => { const g = r.result.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll(); g.onsuccess = () => { const v = g.result.find((x) => x.value && x.value.stsTokenManager).value; res({ uid: v.uid, token: v.stsTokenManager.accessToken }); }; }; }));
(async () => {
  await fetch('http://127.0.0.1:8080/emulator/v1/projects/roboticsclass-b0eaf/databases/(default)/documents', { method: 'DELETE' });
  await fetch('http://127.0.0.1:9099/emulator/v1/projects/roboticsclass-b0eaf/accounts', { method: 'DELETE' });
  await fetch(`${FS}/classes?documentId=2scia`, { method: 'POST', headers: owner, body: JSON.stringify({ fields: { name: { stringValue: '2 Sci A' }, year: { integerValue: 2 }, retired: { booleanValue: false }, createdAt: { integerValue: 1 } } }) });
  const b = await chromium.launch(); const errs = [];
  const mk = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h } }); c.setDefaultTimeout(30000); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); return { c, p }; };
  // Ama is already on the site
  const A = await mk(390, 844);
  await A.p.goto(BASE); await A.p.waitForSelector('.modal select[name=cls]'); await A.p.click('.modal [data-mode=new]');
  await A.p.fill('.modal input[name=name]', 'Ama Owusu'); await A.p.selectOption('.modal select[name=cls]', '2scia');
  await A.p.fill('.modal input[name=pin]', '135790'); await A.p.fill('.modal input[name=pin2]', '135790');
  await A.p.click('.modal [data-submit]'); await A.p.waitForSelector('#learner-chip:not([hidden])');
  const ama = await tokenOf(A.p);
  // Teacher
  const T = await mk(1280, 900);
  await T.p.goto(BASE + '/teacher'); await T.p.click('[data-mode=new]');
  await T.p.fill('input[name=name]', 'Mr Addoh'); await T.p.fill('input[name=email]', 't@k.test'); await T.p.fill('input[name=password]', 'robotics2026');
  await T.p.click('[data-submit]'); await T.p.waitForSelector('[data-uid]');
  const tuid = await T.p.locator('[data-uid]').innerText();
  await fetch(`${FS}/teachers?documentId=${tuid}`, { method: 'POST', headers: owner, body: '{"fields":{"name":{"stringValue":"x"}}}' });
  await T.p.click('[data-act=recheck]');
  await T.p.click('[data-tab=classes]'); await T.p.waitForSelector('[data-import]');
  await T.p.click('[data-cid="2scia"] [data-import]'); await T.p.waitForSelector('[data-imp-file]', { state: 'attached' });
  await T.p.setInputFiles('[data-imp-file]', __dirname + '/classlist.pdf'); await T.p.waitForSelector('[data-imp-names]');
  let names = (await T.p.inputValue('[data-imp-names]')).split('\n');
  check('8 names read from the PDF', names.length === 8, names.join(' | '));
  check('headings, numbers and genders dropped', !names.some((n) => /KOASE|CLASS|Total|\d| F$| M$/.test(n)));
  await T.p.click('[data-imp-swap]');
  names = (await T.p.inputValue('[data-imp-names]')).split('\n');
  check('surname moved to the end', names[0] === 'Ama Owusu' && names.includes('Esi Adwoa Boateng') && names.includes('Yaw Asante-Mensah') && names.includes("Kojo O'Neil"), names.join(' | '));
  const txt = await T.p.locator('main').innerText();
  check('Ama flagged as already on the site', /1 already on the site/.test(txt) && /Make 7 accounts/.test(txt));
  await T.p.screenshot({ path: __dirname + '/shots/import-review.png', fullPage: true });
  await T.p.click('[data-imp-make]'); await T.p.waitForSelector('a[href^="/teacher/slips/"]', { timeout: 120000 });
  check('7 accounts made', /7 accounts made for 2 Sci A/.test(await T.p.locator('main').innerText()));
  await T.p.click('a[href^="/teacher/slips/"]'); await T.p.waitForSelector('.slip');
  check('7 slips', (await T.p.locator('.slip').count()) === 7);
  const kofi = T.p.locator('.slip', { hasText: 'Kofi Mensah' });
  const pin = (await kofi.locator('.slip-pin').innerText()).trim();
  check('slip has a 6-digit PIN', /^\d{6}$/.test(pin), pin);
  await T.p.screenshot({ path: __dirname + '/shots/slips.png', fullPage: true });
  // Teacher still signed in as the teacher
  await T.p.goto(BASE + '/teacher'); await T.p.waitForSelector('[data-tab=classes]');
  await T.p.click('[data-tab=classes]'); await T.p.waitForSelector('[data-cid="2scia"]');
  check('teacher still signed in; class has 8 learners', /8 learners/.test(await T.p.locator('[data-cid="2scia"]').innerText()), await T.p.locator('[data-cid="2scia"]').innerText());
  // Kofi signs in with his slip
  const K = await mk(390, 844);
  await K.p.goto(BASE); await K.p.waitForSelector('.modal select[name=cls]');
  await K.p.fill('.modal input[name=name]', 'Kofi Mensah'); await K.p.selectOption('.modal select[name=cls]', '2scia'); await K.p.fill('.modal input[name=pin]', pin);
  await K.p.click('.modal [data-submit]'); await K.p.waitForSelector('#learner-chip:not([hidden])', { timeout: 15000 }).catch(() => {});
  check('Kofi signs in with the slip', /Kofi Mensah/.test(await K.p.locator('#learner-chip').innerText().catch(() => '')));
  // Privacy: learners cannot read the slips
  check('a learner cannot read the PIN slips', (await fetch(`${FS}/pinSlips/2scia`, { headers: { Authorization: `Bearer ${ama.token}` } })).status === 403);
  await A.p.goto(BASE + '/teacher/slips/2scia'); await A.p.waitForTimeout(1500);
  check('the slips page is closed to learners', /Only teachers/.test(await A.p.locator('main').innerText()));
  // Running the same list again makes nobody twice
  await T.p.click('[data-cid="2scia"] [data-import]'); await T.p.setInputFiles('[data-imp-file]', __dirname + '/classlist.pdf'); await T.p.waitForSelector('[data-imp-names]');
  await T.p.click('[data-imp-swap]');
  check('second run: all 8 already on the site', /8 already on the site/.test(await T.p.locator('main').innerText()) && /Make 0 accounts/.test(await T.p.locator('main').innerText()));
  check('no page errors', errs.length === 0, errs.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('TEST FAILED', e.message); process.exit(1); });
