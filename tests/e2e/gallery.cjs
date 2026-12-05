// Group work end to end: teacher makes groups and a group assignment; a group plans, writes, talks and hands in
// together; another group cannot read or change it; the teacher marks the group once and adjusts one learner.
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
  for (const [id, name] of [['2scia', '2 Sci A'], ['2scib', '2 Sci B']]) await fetch(`${FS}/classes?documentId=${id}`, { method: 'POST', headers: owner, body: JSON.stringify({ fields: { name: { stringValue: name }, year: { integerValue: 2 }, retired: { booleanValue: false }, createdAt: { integerValue: 1 } } }) });
  const b = await chromium.launch(); const errs = [];
  const mk = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h } }); c.setDefaultTimeout(30000); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); return { c, p }; };
  // Four learners
  const L = {};
  for (const name of ['Ama Owusu', 'Kofi Mensah', 'Esi Boateng', 'Yaw Asante', 'Zara Ofori']) {
    const P = await mk(390, 844); L[name] = P;
    await P.p.goto(BASE); await P.p.waitForSelector('.modal select[name=cls]'); await P.p.click('.modal [data-mode=new]');
    await P.p.fill('.modal input[name=name]', name); await P.p.selectOption('.modal select[name=cls]', name === 'Zara Ofori' ? '2scib' : '2scia');
    await P.p.fill('.modal input[name=pin]', '135790'); await P.p.fill('.modal input[name=pin2]', '135790');
    await P.p.click('.modal [data-submit]'); await P.p.waitForSelector('#learner-chip:not([hidden])');
    P.id = await tokenOf(P.p);
  }
  // Teacher: groups
  const T = await mk(1280, 900);
  await T.p.goto(BASE + '/teacher'); await T.p.click('[data-mode=new]');
  await T.p.fill('input[name=name]', 'Mr Addoh'); await T.p.fill('input[name=email]', 't@k.test'); await T.p.fill('input[name=password]', 'robotics2026');
  await T.p.click('[data-submit]'); await T.p.waitForSelector('[data-uid]');
  const tuid = await T.p.locator('[data-uid]').innerText();
  await fetch(`${FS}/teachers?documentId=${tuid}`, { method: 'POST', headers: owner, body: '{"fields":{"name":{"stringValue":"x"}}}' });
  await T.p.click('[data-act=recheck]');
  await T.p.click('[data-tab=groups]'); await T.p.waitForSelector('form[data-new]');
  await T.p.fill('form[data-new] input[name=size]', '2'); await T.p.fill('form[data-new] input[name=name]', 'Project groups');
  await T.p.click('form[data-new] button[type=submit]'); await T.p.waitForSelector('[data-edit-form]');
  check('random groups of 2 made', (await T.p.locator('[data-gid]').count()) === 2);
  // Put Ama and Kofi together, Esi and Yaw together
  const sel = (n) => T.p.locator(`select[data-member="${L[n].id.uid}"]`);
  await sel('Ama Owusu').selectOption('g1'); await sel('Kofi Mensah').selectOption('g1'); await sel('Esi Boateng').selectOption('g2'); await sel('Yaw Asante').selectOption('g2');
  await T.p.fill('[data-gid="g1"]', 'Team Kente'); await T.p.fill('[data-gid="g2"]', 'Team Adinkra');
  await T.p.click('[data-edit-form] button[type=submit]'); await T.p.waitForSelector('[data-set]');
  check('groups saved and listed', /Team Kente/.test(await T.p.locator('main').innerText()) && /Team Adinkra/.test(await T.p.locator('main').innerText()));
  // Group assignment
  await T.p.click('[data-tab=assignments]'); await T.p.click('[data-new]'); await T.p.waitForSelector('input[name=title]');
  await T.p.fill('input[name=title]', 'Design a line follower'); await T.p.fill('textarea[name=instructions]', 'Plan it together.\nMarking (10 marks)\n- Clear plan (4)\n- Working design (6)');
  await T.p.fill('input[name=marks]', '10');
  const opts = await T.p.locator('select[name=groupset] option').allInnerTexts();
  check('group set offered on the form', opts.some((o) => /Project groups/.test(o)), opts.join(' | '));
  await T.p.selectOption('select[name=groupset]', { index: 1 }); await T.p.check('input[name=published]');
  await T.p.click('button[type=submit]'); await T.p.waitForTimeout(1500);
  check('listed as group work', /Group work/.test(await T.p.locator('tr', { hasText: 'Design a line follower' }).innerText()));
  const aid = (await (await fetch(`${FS}/assignments`, { headers: owner })).json()).documents[0].name.split('/').pop();
  // Ama: group space
  const A = L['Ama Owusu'].p, K = L['Kofi Mensah'].p, E = L['Esi Boateng'].p;
  A.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
  await A.goto(`${BASE}/assignments/${aid}`); await A.waitForSelector('.group-head').catch(async () => { console.log('PAGE:', (await A.locator('main').innerText()).slice(0, 400)); });
  const head = await A.locator('.group-head').innerText();
  check('Ama sees her group and Kofi', /Team Kente/.test(head) && /Kofi Mensah/.test(head) && !/Esi/.test(head), head.replace(/\s+/g, ' '));
  await A.fill('[data-addtask] input[name=text]', 'Draw the circuit'); await A.selectOption('[data-addtask] select[name=role]', 'Builder');
  await A.selectOption('[data-addtask] select[name=assignee]', L['Kofi Mensah'].id.uid); await A.click('[data-addtask] button[type=submit]');
  await A.waitForSelector('[data-task]');
  await A.fill('[data-notes-text]', 'Two IR sensors, L293D driver.'); await A.click('[data-savenotes]'); await A.waitForTimeout(800);
  await A.fill('[data-msgform] input', 'Kofi, can you draw the circuit?'); await A.click('[data-msgform] button'); await A.waitForSelector('.msg');
  // Kofi sees it all, live
  await K.goto(`${BASE}/assignments/${aid}`); await K.waitForSelector('[data-task]'); await K.waitForSelector('.msg', { timeout: 10000 }).catch(() => {});
  const kt = await K.locator('main').innerText();
  await K.screenshot({ path: __dirname + '/shots/group-learner.png', fullPage: true });
  check('Kofi sees the task with his role', /Draw the circuit/.test(kt) && /Builder/.test(kt));
  check('Kofi sees the notes', (await K.inputValue('[data-notes-text]')) === 'Two IR sensors, L293D driver.');
  check('Kofi sees the message', /can you draw the circuit/.test(kt));
  await K.fill('[data-msgform] input', 'Yes, on it.'); await K.click('[data-msgform] button');
  await A.waitForFunction(() => /Yes, on it/.test(document.querySelector('[data-msgs]').innerText), null, { timeout: 10000 }).catch(() => {});
  check('Ama gets Kofi\'s reply live', /Yes, on it/.test(await A.locator('[data-msgs]').innerText()));
  await K.locator('[data-task] [data-done]').check(); await A.waitForTimeout(1500);
  check('task ticked off shows for Ama', await A.locator('[data-task].done').count() === 1);
  // Ama hands in for the group, with a file
  await A.fill('[data-text]', 'Our design: two IR sensors and an L293D.');
  await A.setInputFiles('[data-pick]', [__dirname + '/notes.pdf']); await A.waitForFunction(() => document.querySelectorAll('[data-remove]').length === 1, null, { timeout: 30000 });
  await A.click('[data-submit]'); await A.waitForTimeout(2500);
  await K.reload(); await K.waitForSelector('[data-status]');
  check('Kofi sees the group hand-in, by Ama', /Submitted by Ama/.test(await K.locator('[data-status]').innerText()) && (await K.inputValue('[data-text]')) === 'Our design: two IR sensors and an L293D.');
  // Kofi can open Ama's file (group-mate)
  const keyRes = await K.evaluate(async (aidv) => { const kf = Array.from(document.querySelectorAll('[data-open]')).length; return kf; }, aid);
  check('Kofi sees the attached file', keyRes === 1);
  const sub = await (await fetch(`${FS}/learners/${L['Kofi Mensah'].id.uid}/submissions/${aid}`, { headers: owner })).json();
  const fkey = sub.fields.files.arrayValue.values[0].mapValue.fields.key.stringValue;
  const wid = `${aid}__g1`;
  const ok = await fetch(`${BASE}/api/file?key=${encodeURIComponent(fkey)}&group=${wid}`, { headers: { Authorization: `Bearer ${L['Kofi Mensah'].id.token}` } });
  check('group-mate can download the file', ok.status === 200, ok.status);
  const no = await fetch(`${BASE}/api/file?key=${encodeURIComponent(fkey)}&group=${wid}`, { headers: { Authorization: `Bearer ${L['Esi Boateng'].id.token}` } });
  check('another group cannot download it', no.status === 403, no.status);
  // Rules: Esi (other group) cannot read Team Kente's space, messages, or write Ama's hand-in
  const et = L['Esi Boateng'].id.token;
  check('other group cannot read the group space', (await fetch(`${FS}/groupWork/${wid}`, { headers: { Authorization: `Bearer ${et}` } })).status === 403);
  check('other group cannot read its messages', (await fetch(`${FS}/groupWork/${wid}/messages`, { headers: { Authorization: `Bearer ${et}` } })).status === 403);
  const forged = await fetch(`${FS}/learners/${L['Ama Owusu'].id.uid}/submissions/${aid}`, { method: 'PATCH', headers: { Authorization: `Bearer ${et}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { assignmentId: { stringValue: aid }, learnerId: { stringValue: L['Ama Owusu'].id.uid }, groupId: { stringValue: 'g1' }, text: { stringValue: 'hacked' } } }) });
  check('other group cannot change Ama\'s hand-in', forged.status === 403, forged.status);
  const sneak = await fetch(`${FS}/groupWork/${wid}?updateMask.fieldPaths=members`, { method: 'PATCH', headers: { Authorization: `Bearer ${L['Kofi Mensah'].id.token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { members: { arrayValue: { values: [{ stringValue: L['Kofi Mensah'].id.uid }] } } } }) });
  check('a member cannot change who is in the group', sneak.status === 403, sneak.status);
  // Esi sees her own group only
  await E.goto(`${BASE}/assignments/${aid}`); await E.waitForSelector('.group-head');
  check('Esi sees Team Adinkra, empty', /Team Adinkra/.test(await E.locator('.group-head').innerText()) && !(await E.locator('[data-status]').innerText()).includes('Submitted'));
  // Class gallery: Ama asks to share; the teacher approves; nobody else sees it until it is marked (no due date)
  await A.reload(); await A.waitForSelector('[data-share="on"]');
  await A.click('[data-share="on"]'); await A.waitForSelector('[data-share="off"]');
  check('Ama sees "waiting for your teacher"', /Waiting for your teacher to approve/.test(await A.locator('.share-box').innerText()));
  await K.waitForFunction(() => /Waiting for your teacher/.test(document.querySelector('.share-box')?.innerText ?? ''), null, { timeout: 10000 }).catch(() => {});
  check('Kofi sees the request live', /asked by Ama/.test(await K.locator('.share-box').innerText()));
  const gal = `${FS}/gallery/${wid}`;
  const fakeApprove = await fetch(`${FS}/groupWork/${wid}?updateMask.fieldPaths=share`, { method: 'PATCH', headers: { Authorization: `Bearer ${L['Ama Owusu'].id.token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { share: { mapValue: { fields: { status: { stringValue: 'approved' }, by: { stringValue: 'x' }, at: { integerValue: 1 } } } } } }) });
  check('a learner cannot approve their own share', fakeApprove.status === 403, fakeApprove.status);
  const fakeGallery = await fetch(`${FS}/gallery?documentId=${wid}x`, { method: 'POST', headers: { Authorization: `Bearer ${L['Ama Owusu'].id.token}`, 'Content-Type': 'application/json' }, body: '{"fields":{"text":{"stringValue":"x"}}}' });
  check('a learner cannot write the gallery', fakeGallery.status === 403, fakeGallery.status);
  // Teacher marks the group; Kofi gets +1
  await T.p.click('[data-tab=assignments]'); await T.p.locator('tr', { hasText: 'Design a line follower' }).locator('[data-open]').click(); await T.p.waitForSelector('[data-group]');
  const gc = await T.p.locator('[data-group]').innerText();
  check('marking shows the group, who handed in, members', /Team Kente/.test(gc) && /Handed in by Ama/.test(gc) && /Kofi Mensah/.test(gc), gc.slice(0, 200).replace(/\s+/g, ' '));
  await T.p.click('.group-space-wrap summary'); await T.p.waitForSelector('[data-gspace] [data-task]'); await T.p.waitForSelector('[data-gspace] .msg', { timeout: 10000 }).catch(() => {});
  check('teacher reads the notes, tasks and messages', /Draw the circuit/.test(await T.p.locator('[data-gspace]').innerText()) && /Yes, on it/.test(await T.p.locator('[data-gspace]').innerText()));
  check('teacher sees the share request', /asked to share this with the class/.test(await T.p.locator('[data-group]').innerText()));
  await T.p.click('[data-approve]'); await T.p.waitForSelector('.share-row .pill.ok');
  check('approved: waiting for the mark', /once you mark it/.test(await T.p.locator('.share-row').innerText()));
  check('before marking: Esi cannot read it', (await fetch(gal, { headers: { Authorization: `Bearer ${L['Esi Boateng'].id.token}` } })).status === 403);
  check('the group itself can read it', (await fetch(gal, { headers: { Authorization: `Bearer ${L['Kofi Mensah'].id.token}` } })).status === 200);
  await T.p.click('.group-space-wrap summary');
  await T.p.locator('[data-scorerow="c0"] [data-score="3"]').click(); await T.p.locator('[data-scorerow="c1"] [data-score="5"]').click();
  await T.p.screenshot({ path: __dirname + '/shots/group-marking.png', fullPage: true });
  check('group total adds itself', (await T.p.locator('[data-total]').innerText()) === '8');
  await T.p.click('details:has-text("Adjust a learner") summary');
  await T.p.fill(`[data-member="${L['Kofi Mensah'].id.uid}"] [data-adjust]`, '1'); await T.p.fill(`[data-member="${L['Kofi Mensah'].id.uid}"] [data-adjnote]`, 'You built the whole circuit.');
  await T.p.fill('[data-group] [data-comment]', 'Clear plan, design nearly works.');
  await T.p.click('[data-gsave="stay"]'); await T.p.waitForTimeout(2000);
  await A.reload(); await A.waitForSelector('.group-head');
  const am = await A.locator('main').innerText();
  check('Ama: 8 / 10, group mark, comment', /marked this: 8 \/ 10/.test(am) && /Clear plan/.test(am) && !/You built/.test(am), am.slice(0, 220).replace(/\s+/g, ' '));
  await K.reload(); await K.waitForSelector('.group-head');
  const km = await K.locator('main').innerText();
  check('Kofi: 9 / 10 with his own note', /9 \/ 10 \(group mark 8, \+1 for you\)/.test(km) && /You built the whole circuit/.test(km), km.slice(0, 260).replace(/\s+/g, ' '));
  check('after marking the hand-in is locked', (await K.locator('[data-submit]').count()) === 0);
  await A.waitForTimeout(1500);
  check('after marking: Esi (same class) can read it', (await fetch(gal, { headers: { Authorization: `Bearer ${L['Esi Boateng'].id.token}` } })).status === 200);
  check('Zara (another class) cannot', (await fetch(gal, { headers: { Authorization: `Bearer ${L['Zara Ofori'].id.token}` } })).status === 403);
  await E.reload(); await E.waitForSelector('[data-gallery] .gallery-item', { timeout: 15000 }).catch(() => {});
  const eg = await E.locator('[data-gallery]').innerText();
  check('Esi sees Team Kente in the class gallery', /Team Kente/.test(eg) && /two IR sensors/.test(eg), eg.slice(0, 200).replace(/\s+/g, ' '));
  const gfile = await fetch(`${BASE}/api/file?key=${encodeURIComponent(fkey)}&gallery=${wid}`, { headers: { Authorization: `Bearer ${L['Esi Boateng'].id.token}` } });
  check('Esi can open the gallery file', gfile.status === 200, gfile.status);
  const zfile = await fetch(`${BASE}/api/file?key=${encodeURIComponent(fkey)}&gallery=${wid}`, { headers: { Authorization: `Bearer ${L['Zara Ofori'].id.token}` } });
  check('Zara cannot open it', zfile.status === 403, zfile.status);
  await K.reload(); await K.waitForSelector('.share-box');
  check('Kofi sees it is in the gallery', /in the class gallery/.test(await K.locator('.share-box').innerText()));
  await E.screenshot({ path: __dirname + '/shots/gallery.png', fullPage: true });
  check('no page errors', errs.length === 0, errs.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('TEST FAILED', e.message); process.exit(1); });
