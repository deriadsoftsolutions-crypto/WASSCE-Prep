// End-to-end check (needs wrangler on :8788 on an emulator build, and the Firebase emulators).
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
  const signUp = async (P, name, cls) => {
    await P.goto(BASE); await P.waitForSelector('.modal select[name=cls]'); await P.click('.modal [data-mode=new]');
    await P.fill('.modal input[name=name]', name); await P.selectOption('.modal select[name=cls]', cls);
    await P.fill('.modal input[name=pin]', '135790'); await P.fill('.modal input[name=pin2]', '135790'); await P.click('.modal [data-submit]'); await P.waitForSelector('#learner-chip:not([hidden])');
  };
  const token = (P) => P.evaluate(() => new Promise((res) => { const r = indexedDB.open('firebaseLocalStorageDb'); r.onsuccess = () => { const g = r.result.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll(); g.onsuccess = () => { const v = g.result.find((x) => x.value && x.value.stsTokenManager).value; res({ uid: v.uid, t: v.stsTokenManager.accessToken }); }; }; }));
  // Teacher publishes a STEM 2 lesson
  const T = await mk(1280, 900);
  await T.p.goto(BASE + '/teacher'); await T.p.click('[data-mode=new]');
  await T.p.fill('input[name=name]', 'Mr Addoh'); await T.p.fill('input[name=email]', 't@k.test'); await T.p.fill('input[name=password]', 'robotics2026');
  await T.p.click('[data-submit]'); await T.p.waitForSelector('[data-uid]');
  const tuid = await T.p.locator('[data-uid]').innerText();
  await fetch(`${FS}/teachers?documentId=${tuid}`, { method: 'POST', headers: owner, body: '{"fields":{"name":{"stringValue":"x"}}}' });
  await T.p.click('[data-act=recheck]'); await T.p.waitForSelector('[data-tab=questions]');
  await T.p.click('[data-tab=lessons]'); await T.p.click('[data-ready]'); await T.p.click('[data-ryear="2"]'); await T.p.click('[data-addready="society-1"]'); await T.p.waitForSelector('input[name=title]');
  await T.p.check('input[name=published]'); await T.p.click('[data-save]'); await T.p.waitForSelector('table.data');
  const lid = (await (await fetch(`${FS}/lessons`, { headers: owner })).json()).documents[0].name.split('/').pop();
  const A = await mk(390, 844); await signUp(A.p, 'Ama Boateng', '2scia');
  const K = await mk(390, 844); await signUp(K.p, 'Kofi Mensah', '2scia');
  const E = await mk(390, 844); await signUp(E.p, 'Esi Owusu', '2scib');
  const ama = await token(A.p); const kofi = await token(K.p);
  // Ama asks from the lesson
  await A.p.goto(BASE + `/lessons/${lid}`); await A.p.waitForSelector('.lesson-ask');
  check('lesson page has Questions about this lesson', /Questions about this lesson/.test(await A.p.locator('.lesson-ask').innerText()));
  await A.p.click('.lesson-ask a:has-text("Ask the teacher")'); await A.p.waitForSelector('[data-ask]');
  check('the lesson is chosen already', (await A.p.inputValue('[data-ask] select[name=lesson]')) === lid);
  await A.p.fill('[data-ask] textarea', 'Who is responsible if EduBot gives a wrong grade?'); await A.p.click('[data-ask] button[type=submit]');
  await A.p.waitForSelector('.qa.open');
  check('the question waits for an answer', /Waiting for an answer/.test(await A.p.locator('.qa').first().innerText()) && /Lesson: Robots and society 1/.test(await A.p.locator('.qa').first().innerText()));
  // A general question, taken back
  await A.p.selectOption('[data-ask] select[name=lesson]', ''); await A.p.fill('[data-ask] textarea', 'Can we bring robot kits home?'); await A.p.click('[data-ask] button[type=submit]');
  await A.p.waitForFunction(() => document.querySelectorAll('.qa').length === 2);
  await A.p.locator('.qa', { hasText: 'robot kits home' }).locator('[data-withdraw]').click(); await A.p.waitForFunction(() => document.querySelectorAll('.qa').length === 1);
  await A.p.reload(); await A.p.waitForSelector('.qa');
  check('a question taken back stays gone', (await A.p.locator('.qa').count()) === 1);
  await A.p.screenshot({ path: require('os').tmpdir() + '/ask.png', fullPage: true });
  // Rules
  const qid = (await (await fetch(`${FS}/learners/${ama.uid}/questions`, { headers: owner })).json()).documents[0].name.split('/').pop();
  const patch = (tk, path, fields) => fetch(`${FS}/${path}?${Object.keys(fields).map((k) => `updateMask.fieldPaths=${k}`).join('&')}`, { method: 'PATCH', headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) });
  check('a learner cannot answer her own question', (await patch(ama.t, `learners/${ama.uid}/questions/${qid}`, { status: { stringValue: 'answered' }, answer: { stringValue: 'Me' } })).status === 403);
  check('a classmate cannot read it', (await fetch(`${FS}/learners/${ama.uid}/questions/${qid}`, { headers: { Authorization: `Bearer ${kofi.t}` } })).status === 403);
  // Teacher answers and shares with 2 Sci A
  await T.p.reload(); await T.p.waitForFunction(() => /1 waiting/.test(document.querySelector('[data-count="questions"]')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => {});
  check('menu: 1 waiting', /1 waiting/.test(await T.p.locator('[data-count="questions"]').innerText()));
  await T.p.click('[data-tab=questions]'); await T.p.waitForSelector('[data-answer]');
  check('teacher sees who asked and about which lesson', /Ama Boateng/.test(await T.p.locator('.qa').innerText()) && /Lesson: Robots and society 1/.test(await T.p.locator('.qa').innerText()));
  await T.p.fill('[data-answer] textarea', 'The people who designed and use it. A robot cannot be responsible; humans check its work.');
  await T.p.selectOption('[data-answer] select[name=share]', '2scia'); await T.p.click('[data-answer] button[type=submit]');
  await T.p.waitForFunction(() => /No questions waiting/.test(document.querySelector('main')?.textContent ?? ''));
  await T.p.screenshot({ path: require('os').tmpdir() + '/questions-teacher.png', fullPage: true });
  // Ama: bell and page
  await A.p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('wassce.mywork')).forEach((k) => { const v = JSON.parse(localStorage.getItem(k)); v.at = 0; localStorage.setItem(k, JSON.stringify(v)); }));
  await A.p.goto(BASE + '/notifications'); await A.p.waitForSelector('.note-row');
  check('Ama: "Your teacher answered" under the bell', /Your teacher answered: Who is responsible if EduBot gives a wrong grade\?/.test(await A.p.locator('main').innerText()));
  await A.p.goto(BASE + '/questions'); await A.p.waitForSelector('.qa.answered');
  const aq = await A.p.locator('.qa').innerText();
  check('Ama sees the answer, and that it was shared without her name', /humans check its work/.test(aq) && /shared this answer with the class, without your name/.test(aq));
  // Kofi (same class) sees it on the lesson, without Ama's name; Esi (other class) does not
  await K.p.goto(BASE + `/lessons/${lid}`); await K.p.waitForSelector('.lesson-ask');
  const kl = await K.p.locator('.lesson-ask').textContent();
  check('classmate sees the shared answer on the lesson', /Who is responsible if EduBot gives a wrong grade\?/.test(kl) && /humans check its work/.test(kl));
  check('without the name of who asked', !/Ama/.test(kl));
  await K.p.goto(BASE + '/questions'); await K.p.waitForSelector('[data-ask]');
  check('and under Answered for your class', /Answered for your class/.test(await K.p.locator('main').innerText()));
  await E.p.goto(BASE + `/lessons/${lid}`); await E.p.waitForSelector('.lesson-ask');
  check('another class does not see it', !/wrong grade/.test(await E.p.locator('.lesson-ask').textContent()));
  // Change the answer, then stop sharing
  await T.p.click('[data-view=answered]'); await T.p.click('[data-edit]'); await T.p.fill('[data-answer] textarea', 'The designers and the users. Robots cannot be responsible.'); await T.p.click('[data-answer] button[type=submit]');
  await T.p.waitForSelector('[data-edit]');
  await K.p.goto(BASE + `/lessons/${lid}`); await K.p.waitForSelector('.lesson-ask'); await K.p.waitForTimeout(1500);
  check('a changed answer shows for the class', /Robots cannot be responsible/.test(await K.p.locator('.lesson-ask').textContent()));
  await T.p.click('[data-edit]'); await T.p.selectOption('[data-answer] select[name=share]', ''); await T.p.click('[data-answer] button[type=submit]'); await T.p.waitForSelector('[data-edit]');
  await K.p.goto(BASE + `/lessons/${lid}`); await K.p.waitForSelector('.lesson-ask'); await K.p.waitForTimeout(1500);
  check('unshared: gone for the class', !/wrong grade/.test(await K.p.locator('.lesson-ask').textContent()));
  // Read cost of the Ask page
  const r0 = await A.p.evaluate(() => globalThis.__fsReads.total);
  await A.p.click('[data-nav=assignments]'); await A.p.waitForSelector('#cw-todo'); await A.p.click('a:has-text("Ask the teacher")'); await A.p.waitForSelector('[data-ask]');
  const reads = (await A.p.evaluate(() => globalThis.__fsReads.total)) - r0;
  check('Ask the teacher page costs few reads', reads <= 8, `${reads} reads`);
  check('no page errors', errs.length === 0, errs.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('TEST FAILED', e.message); process.exit(1); });
