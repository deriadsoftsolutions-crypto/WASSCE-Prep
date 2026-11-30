// End-to-end check (needs wrangler on :8788 on an emulator build, and the Firebase emulators).
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8788';
const FS = 'http://127.0.0.1:8080/v1/projects/roboticsclass-b0eaf/databases/(default)/documents';
const owner = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
let fails = 0;
const check = (l, ok, x = '') => { if (!ok) fails++; console.log(ok ? 'ok  ' : 'FAIL', l, x); };
const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const todayDob = `2010-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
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
  const patch = (tk, path, fields) => fetch(`${FS}/${path}?${Object.keys(fields).map((k) => `updateMask.fieldPaths=${encodeURIComponent(String.fromCharCode(96) + k + String.fromCharCode(96))}`).join('&')}`, { method: 'PATCH', headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k.split('.')[0], v])) }) });
  const A = await mk(390, 844); await signUp(A.p, 'Ama Boateng', '2scia');
  const K = await mk(390, 844); await signUp(K.p, 'Kofi Mensah', '2scia');
  const E = await mk(390, 844); await signUp(E.p, 'Esi Owusu', '2scib');
  const ama = await token(A.p); const kofi = await token(K.p); const esi = await token(E.p);
  // Ama: profile
  await A.p.goto(BASE + '/profile'); await A.p.waitForSelector('[data-nameform]');
  check('My details shows the name and the sign-in name', /Your classmates and teacher see: Ama Boateng/.test(await A.p.locator('[data-details]').innerText()) && /To sign in, always type:\s*Ama Boateng/.test(await A.p.locator('[data-details]').innerText()));
  await A.p.fill('[data-nameform] input', 'Ama'); await A.p.click('[data-nameform] button'); await A.p.waitForSelector('[data-detailmsg]');
  check('a one-word name is refused', /first name and surname/.test(await A.p.locator('[data-detailmsg]').innerText()));
  await A.p.fill('[data-nameform] input', 'Ama Serwaa Boateng'); await A.p.click('[data-nameform] button'); await A.p.waitForSelector('[data-cancelname]');
  check('request waits for the teacher', /Waiting for your teacher to approve your new name: Ama Serwaa Boateng/.test(await A.p.locator('[data-details]').innerText()));
  await A.p.fill('[data-dobform] input[name=dob]', '2024-01-01'); await A.p.click('[data-dobform] button[type=submit]'); await A.p.waitForSelector('[data-detailmsg]');
  check('an impossible birth year is refused', /Check the year/.test(await A.p.locator('[data-detailmsg]').innerText()));
  await A.p.fill('[data-dobform] input[name=dob]', todayDob); await A.p.check('[data-dobform] input[name=share]'); await A.p.click('[data-dobform] button[type=submit]');
  await A.p.waitForFunction(() => /Saved/.test(document.querySelector('[data-detailmsg]')?.textContent ?? ''));
  check('birthday saved and shared', /Your class will see a birthday notice/.test(await A.p.locator('[data-detailmsg]').innerText()));
  await A.p.screenshot({ path: require('os').tmpdir() + '/details.png', fullPage: true });
  // Kofi: date of birth today, NOT shared. Esi (other class): shared.
  await K.p.goto(BASE + '/profile'); await K.p.waitForSelector('[data-dobform]');
  await K.p.fill('[data-dobform] input[name=dob]', todayDob); await K.p.click('[data-dobform] button[type=submit]'); await K.p.waitForFunction(() => /Saved/.test(document.querySelector('[data-detailmsg]')?.textContent ?? ''));
  await E.p.goto(BASE + '/profile'); await E.p.waitForSelector('[data-dobform]');
  await E.p.fill('[data-dobform] input[name=dob]', todayDob); await E.p.check('[data-dobform] input[name=share]'); await E.p.click('[data-dobform] button[type=submit]'); await E.p.waitForFunction(() => /Saved/.test(document.querySelector('[data-detailmsg]')?.textContent ?? ''));
  // What is stored
  const listA = (await (await fetch(`${FS}/birthdays/2scia`, { headers: owner })).json()).fields ?? {};
  check('class list: only Ama (Kofi did not share), day and month only', Object.keys(listA).length === 1 && listA[ama.uid].mapValue.fields.md.stringValue === todayDob.slice(5) && !JSON.stringify(listA).includes('2010'));
  // Rules
  check('learner cannot set the name others see', (await patch(ama.t, `learners/${ama.uid}`, { name: { stringValue: 'Teacher' } })).status === 403);
  check('learner cannot save a badly formed date', (await patch(ama.t, `learners/${ama.uid}`, { dob: { stringValue: 'yesterday' } })).status === 403);
  check('another class cannot read our birthdays', (await fetch(`${FS}/birthdays/2scia`, { headers: { Authorization: `Bearer ${esi.t}` } })).status === 403);
  check('a classmate cannot change Ama\'s entry', (await patch(kofi.t, 'birthdays/2scia', { [ama.uid]: { mapValue: { fields: { name: { stringValue: 'Ama' }, md: { stringValue: '01-01' } } } } })).status === 403);
  { const r = await patch(kofi.t, 'birthdays/2scia', { [kofi.uid]: { mapValue: { fields: { name: { stringValue: 'Not Kofi' }, md: { stringValue: '01-01' } } } } }); check('cannot share under a fake name', r.status === 403, r.status + ' ' + (await r.text()).slice(0, 300)); }
  { const r = await patch(kofi.t, 'birthdays/2scib', { [kofi.uid]: { mapValue: { fields: { name: { stringValue: 'Kofi Mensah' }, md: { stringValue: '01-01' } } } } }); check('cannot add to another class list', r.status === 403, r.status + ' ' + (await r.text()).slice(0, 300)); }
  // Notifications
  await K.p.goto(BASE + '/notifications'); await K.p.waitForSelector('.note-row');
  const kn = await K.p.locator('main').innerText();
  check('Kofi sees Ama\'s birthday', /It is Ama Boateng's birthday today/.test(kn) && /Wish Ama a happy birthday!/.test(kn));
  check('Kofi does not see Esi (other class) or himself (not shared)', !/Esi/.test(kn) && !/Happy birthday, Kofi/.test(kn));
  check('no year or age in the notice', !/2010|\b1[0-9] years/.test(kn));
  await K.p.screenshot({ path: require('os').tmpdir() + '/bday-note.png' });
  await A.p.goto(BASE + '/notifications'); await A.p.waitForSelector('.note-row');
  check('Ama gets her own birthday wish', /Happy birthday, Ama!/.test(await A.p.locator('main').innerText()));
  // Teacher
  const T = await mk(1280, 900);
  await T.p.goto(BASE + '/teacher'); await T.p.click('[data-mode=new]');
  await T.p.fill('input[name=name]', 'Mr Addoh'); await T.p.fill('input[name=email]', 't@k.test'); await T.p.fill('input[name=password]', 'robotics2026');
  await T.p.click('[data-submit]'); await T.p.waitForSelector('[data-uid]');
  const tuid = await T.p.locator('[data-uid]').innerText();
  await fetch(`${FS}/teachers?documentId=${tuid}`, { method: 'POST', headers: owner, body: '{"fields":{"name":{"stringValue":"x"}}}' });
  await T.p.click('[data-act=recheck]'); await T.p.waitForSelector('[data-tab=photos]');
  await T.p.goto(BASE + '/notifications'); await T.p.waitForSelector('main .due-list, main .card');
  const tn = await T.p.locator('main').innerText();
  check('teacher: birthdays today across classes (shared only)', /Birthdays today/.test(tn) && /Ama Boateng \(2 Sci A\)/.test(tn) && /Esi Owusu \(2 Sci B\)/.test(tn) && !/Kofi/.test(tn), tn.replace(/\s+/g, ' ').slice(0, 300));
  check('teacher: name change to approve', /Photos and names to approve[\s\S]*?1/.test(tn));
  await T.p.goto(BASE + '/teacher#photos'); await T.p.waitForSelector('[data-names]');
  check('Photos & names lists the request', /Ama Boateng wants to be shown as Ama Serwaa Boateng/.test(await T.p.locator('[data-names]').innerText()));
  await T.p.screenshot({ path: require('os').tmpdir() + '/names-teacher.png', fullPage: true });
  await T.p.click('[data-napprove]'); await T.p.waitForFunction(() => /No name changes waiting/.test(document.querySelector('[data-names]')?.textContent ?? ''));
  const doc = (await (await fetch(`${FS}/learners/${ama.uid}`, { headers: owner })).json()).fields;
  check('approved: new name, sign-in name kept', doc.name.stringValue === 'Ama Serwaa Boateng' && doc.signInName.stringValue === 'Ama Boateng' && !doc.pendingName);
  check('birthday list shows the new name', (await (await fetch(`${FS}/birthdays/2scia`, { headers: owner })).json()).fields[ama.uid].mapValue.fields.name.stringValue === 'Ama Serwaa Boateng');
  // Ama signs in again with her sign-in name and sees her new name
  await A.p.goto(BASE + '/profile'); await A.p.waitForSelector('main [data-act=signout]'); await A.p.click('main [data-act=signout]'); await A.p.click('.modal [data-a=yes]');
  await A.p.waitForSelector('.modal select[name=cls]'); await A.p.fill('.modal input[name=name]', 'Ama Boateng'); await A.p.selectOption('.modal select[name=cls]', '2scia'); await A.p.fill('.modal input[name=pin]', '135790'); await A.p.click('.modal [data-submit]');
  await A.p.waitForSelector('#learner-chip:not([hidden])');
  check('signs in with the old name, shown with the new one', /Ama Serwaa Boateng/.test(await A.p.locator('#learner-chip').innerText()));
  await A.p.goto(BASE + '/profile'); await A.p.waitForSelector('[data-nameform]');
  check('profile: new name, sign in with the old', /see: Ama Serwaa Boateng/.test(await A.p.locator('[data-details]').innerText()) && /always type:\s*Ama Boateng/.test(await A.p.locator('[data-details]').innerText()));
  // Rejected request
  await K.p.goto(BASE + '/profile'); await K.p.waitForSelector('[data-nameform]');
  await K.p.fill('[data-nameform] input', 'Kofi Kingpin'); await K.p.click('[data-nameform] button'); await K.p.waitForSelector('[data-cancelname]');
  await T.p.reload(); await T.p.waitForSelector('[data-nreject]'); await T.p.click('[data-nreject]'); await T.p.fill('[data-nreason]', 'Please use your real name.'); await T.p.click('[data-nsend]');
  await T.p.waitForFunction(() => /No name changes waiting/.test(document.querySelector('[data-names]')?.textContent ?? ''));
  await K.p.reload(); await K.p.waitForSelector('[data-nameform]');
  check('rejected: the learner sees why', /did not approve your last name change: Please use your real name\./.test(await K.p.locator('[data-details]').innerText()));
  // Moving Ama to 2 Sci B moves her birthday
  await T.p.goto(BASE + '/teacher#classes'); await T.p.waitForSelector('[data-cid="2scia"]');
  await T.p.locator('[data-cid="2scia"] summary').click();
  const row = T.p.locator('[data-cid="2scia"] tr', { hasText: 'Ama Serwaa Boateng' });
  await row.locator('select').selectOption('2scib'); await row.locator('[data-place]').click(); await T.p.waitForTimeout(2500);
  const a2 = (await (await fetch(`${FS}/birthdays/2scia`, { headers: owner })).json()).fields ?? {};
  const b2 = (await (await fetch(`${FS}/birthdays/2scib`, { headers: owner })).json()).fields ?? {};
  check('moving class moves the birthday', !a2[ama.uid] && !!b2[ama.uid]);
  check('no page errors', errs.length === 0, errs.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('TEST FAILED', e.message); process.exit(1); });
