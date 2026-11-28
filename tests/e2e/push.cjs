// End-to-end check of phone alerts. Needs wrangler started with --d1 PUSH_DB, PUSH_ALLOW_LOCAL=1 in .dev.vars, and the Firebase emulators.
// Phone alerts end to end, with a stand-in push service on 127.0.0.1:9333 that decrypts every alert
// exactly as a phone would. Needs: wrangler pages dev ... --d1 PUSH_DB, and PUSH_ALLOW_LOCAL=1 in .dev.vars.
const { chromium } = require('playwright');
const http = require('http');
const { webcrypto: wc } = require('crypto');
const BASE = 'http://127.0.0.1:8788';
const FS = 'http://127.0.0.1:8080/v1/projects/roboticsclass-b0eaf/databases/(default)/documents';
const owner = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
let fails = 0;
const check = (l, ok, x = '') => { if (!ok) fails++; console.log(ok ? 'ok  ' : 'FAIL', l, x); };
const b64u = (b) => Buffer.from(b).toString('base64url');
const te = new TextEncoder();
async function hkdf(salt, ikm, info, n) { const k = await wc.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']); return new Uint8Array(await wc.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, n * 8)); }
const cat = (...p) => Buffer.concat(p.map((x) => Buffer.from(x)));
// A pretend phone: its keys, and a mailbox of decrypted alerts
async function phone(name) {
  const kp = await wc.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const pub = new Uint8Array(await wc.subtle.exportKey('raw', kp.publicKey));
  const auth = wc.getRandomValues(new Uint8Array(16));
  return { name, kp, pub, auth, inbox: [], status: 201, sub: { endpoint: `http://127.0.0.1:9333/push/${name}`, keys: { p256dh: b64u(pub), auth: b64u(auth) } } };
}
async function decrypt(p, body) {
  const salt = body.subarray(0, 16); const idlen = body[20]; const asPub = body.subarray(21, 21 + idlen); const c = body.subarray(21 + idlen);
  const asKey = await wc.subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await wc.subtle.deriveBits({ name: 'ECDH', public: asKey }, p.kp.privateKey, 256));
  const ikm = await hkdf(p.auth, ecdh, cat(te.encode('WebPush: info\0'), p.pub, asPub), 32);
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const aes = await wc.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
  const plain = new Uint8Array(await wc.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, aes, c));
  return JSON.parse(new TextDecoder().decode(plain.subarray(0, -1)));
}
(async () => {
  const phones = { ama: await phone('ama'), kofi: await phone('kofi'), gone: await phone('gone') };
  phones.gone.status = 410;
  const vapidSeen = [];
  const server = http.createServer((req, res) => {
    const chunks = []; req.on('data', (c) => chunks.push(c)); req.on('end', async () => {
      const p = phones[req.url.split('/').pop()];
      vapidSeen.push(req.headers.authorization || '');
      if (!p) { res.writeHead(404); return res.end(); }
      try { p.inbox.push(await decrypt(p, Buffer.concat(chunks))); } catch (e) { p.inbox.push({ error: e.message }); }
      res.writeHead(p.status); res.end();
    });
  }).listen(9333, '127.0.0.1');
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
  const subscribe = (tk, sub) => fetch(BASE + '/api/push/subscribe', { method: 'POST', headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription: sub }) });
  const A = await mk(390, 844); await signUp(A.p, 'Ama Boateng', '2scia');
  const K = await mk(390, 844); await signUp(K.p, 'Kofi Mensah', '2scib');
  const ama = await token(A.p); const kofi = await token(K.p);
  // The card on the Notifications page
  await A.c.grantPermissions(['notifications'], { origin: BASE });
  await A.p.goto(BASE + '/notifications'); await A.p.waitForSelector('.push-card');
  // (The test browser cannot show notifications at all, so the card explains that instead of offering the button.)
  check('learners see the Phone alerts card', /Phone alerts/.test(await A.p.locator('.push-card').innerText()) && /Turn on phone alerts|blocked|cannot show/.test(await A.p.locator('.push-card').innerText()));
  await A.p.screenshot({ path: require('os').tmpdir() + '/push-card.png' });
  // (Turning on needs Google's push service, which this test machine cannot reach: the learner gets a clear message.)
  if (await A.p.locator('[data-push=on]').count()) {
    await A.p.click('[data-push=on]'); await A.p.waitForSelector('.push-card .mark-bad, .push-card .mark-ok', { timeout: 30000 });
    check('turning on without the push service: a clear message', /alert service|switched on|Done/.test(await A.p.locator('.push-card').innerText()));
  }
  // Subscriptions (as the browser would send them after the phone says yes)
  check('subscribe: Ama', (await subscribe(ama.t, phones.ama.sub)).ok);
  check('subscribe: Kofi', (await subscribe(kofi.t, phones.kofi.sub)).ok);
  check('subscribe: a phone that has gone away', (await subscribe(ama.t, phones.gone.sub)).ok);
  check('subscribe: unknown address refused', (await subscribe(ama.t, { endpoint: 'https://evil.example/x', keys: phones.ama.sub.keys })).status === 400);
  check('subscribe: needs sign-in', (await subscribe('nope', phones.ama.sub)).status === 401);
  const sendAs = (tk) => fetch(BASE + '/api/push/send', { method: 'POST', headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ to: { audience: [] }, message: { title: 'x', body: 'y', url: '/' } }) });
  check('learners cannot send alerts', (await sendAs(ama.t)).status === 403);
  // Teacher
  const T = await mk(1280, 900);
  await T.p.goto(BASE + '/teacher'); await T.p.click('[data-mode=new]');
  await T.p.fill('input[name=name]', 'Mr Addoh'); await T.p.fill('input[name=email]', 't@k.test'); await T.p.fill('input[name=password]', 'robotics2026');
  await T.p.click('[data-submit]'); await T.p.waitForSelector('[data-uid]');
  const tuid = await T.p.locator('[data-uid]').innerText();
  await fetch(`${FS}/teachers?documentId=${tuid}`, { method: 'POST', headers: owner, body: '{"fields":{"name":{"stringValue":"x"}}}' });
  await T.p.click('[data-act=recheck]'); await T.p.waitForSelector('[data-tab=notices]');
  const wait = async (cond, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (cond()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
  // 1. A notice for 2 Sci A
  await T.p.click('[data-tab=notices]'); await T.p.waitForSelector('[data-notice]');
  check('Notices page says phone alerts are on', /also get it on their phone/.test(await T.p.locator('[data-pushinfo]').innerText()));
  await T.p.fill('[data-notice] input[name=title]', 'Bring your robot kits on Thursday'); await T.p.fill('[data-notice] textarea[name=body]', 'We build the line follower.');
  await T.p.check('[data-aud] input[value="2scia"]'); await T.p.click('[data-notice] button[type=submit]'); await T.p.waitForSelector('[data-nid]');
  check('Ama\'s phone gets the notice', await wait(() => phones.ama.inbox.some((m) => m.title === 'Bring your robot kits on Thursday')), JSON.stringify(phones.ama.inbox));
  const n = phones.ama.inbox.find((m) => m.title === 'Bring your robot kits on Thursday');
  check('alert carries the message and opens Notifications', n && n.body === 'We build the line follower.' && n.url === '/notifications');
  await new Promise((r) => setTimeout(r, 1500));
  check('Kofi (2 Sci B) does not', !phones.kofi.inbox.some((m) => m.title === 'Bring your robot kits on Thursday'));
  check('signed with the site key (VAPID)', vapidSeen.every((h) => /^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]+$/.test(h)));
  // 2. Publishing a test for all of STEM 2 reaches both
  await T.p.click('[data-tab=tests]'); await T.p.click('[data-ready]'); await T.p.click('[data-ryear="2"]'); await T.p.click('[data-addready="society-1-check"]'); await T.p.waitForSelector('input[name=published]');
  await new Promise((r) => setTimeout(r, 1500));
  check('a draft sends nothing', !phones.ama.inbox.some((m) => /^New test/.test(m.title)));
  await T.p.check('input[name=published]'); await T.p.click('[data-save]'); await T.p.waitForSelector('table.data');
  check('publishing: Ama and Kofi get "New test"', await wait(() => [phones.ama, phones.kofi].every((p) => p.inbox.some((m) => m.title === 'New test: Robots and society 1 check: impacts and coexistence'))));
  const nt = phones.kofi.inbox.find((m) => /^New test/.test(m.title));
  check('the alert opens the test', nt && /^\/tests\//.test(nt.url) && /12 questions, 20 marks/.test(nt.body), JSON.stringify(nt));
  const count = phones.ama.inbox.filter((m) => /^New test/.test(m.title)).length;
  await T.p.click('[data-edit]'); await T.p.waitForSelector('[data-save]'); await T.p.click('[data-save]'); await T.p.waitForSelector('table.data'); await new Promise((r) => setTimeout(r, 2000));
  check('editing a published test does not alert again', phones.ama.inbox.filter((m) => /^New test/.test(m.title)).length === count);
  // 3. A phone that has gone away is forgotten
  const before = phones.gone.inbox.length;
  check('the gone phone was tried', before >= 1);
  const r2 = await (await fetch(BASE + '/api/push/send', { method: 'POST', headers: { Authorization: `Bearer ${(await token(T.p)).t}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ to: { uids: [ama.uid] }, message: { title: 'Ping', body: '', url: '/' } }) })).json();
  check('gone phones are removed (410)', r2.total === 1 && r2.sent === 1, JSON.stringify(r2));
  // 4. Ama hands in, teacher marks: her phone gets the mark
  await A.p.goto(BASE + '/assignments'); // (assignment needed: use the test path instead: teacher releases a result)
  await T.p.click('[data-tab=assignments]'); await T.p.click('[data-ready]'); await T.p.click('[data-ryear="2"]'); await T.p.click('[data-addready="society-1-edubot"]'); await T.p.waitForSelector('input[name=published]');
  await T.p.check('input[name=published]'); await T.p.click('button[type=submit]'); await T.p.waitForSelector('table.data');
  check('new assignment alert', await wait(() => phones.ama.inbox.some((m) => /^New assignment: Robots and society 1: EduBot/.test(m.title))));
  const aid = (await (await fetch(`${FS}/assignments`, { headers: owner })).json()).documents[0].name.split('/').pop();
  await A.p.goto(BASE + `/assignments/${aid}`); await A.p.waitForSelector('[data-text]'); await A.p.fill('[data-text]', 'My answers.'); await A.p.click('[data-submit]'); await A.p.waitForTimeout(1500);
  await T.p.reload(); await T.p.click('[data-tab=assignments]'); await T.p.waitForSelector('[data-open]'); await T.p.locator('[data-open]').first().click();
  await T.p.waitForSelector('[data-learner] [data-mark]'); await T.p.fill('[data-learner] [data-mark]', '18'); await T.p.fill('[data-learner] [data-comment]', 'Well argued.'); await T.p.click('[data-learner] [data-save]'); await T.p.waitForSelector('[data-saved] .mark-ok');
  check('her phone gets the mark', await wait(() => phones.ama.inbox.some((m) => m.title === 'Marked: Robots and society 1: EduBot scenario questions' && /18 \/ 20\. Well argued\./.test(m.body))));
  check('Kofi does not get Ama\'s mark', !phones.kofi.inbox.some((m) => /^Marked/.test(m.title)));
  // 5. Unsubscribe
  const un = await fetch(BASE + '/api/push/unsubscribe', { method: 'POST', headers: { Authorization: `Bearer ${kofi.t}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: phones.kofi.sub.endpoint }) });
  const r3 = await (await fetch(BASE + '/api/push/send', { method: 'POST', headers: { Authorization: `Bearer ${(await token(T.p)).t}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ to: { uids: [kofi.uid] }, message: { title: 'Ping', body: '', url: '/' } }) })).json();
  check('after turning off, nothing is sent', un.ok && r3.total === 0, JSON.stringify(r3));
  check('no page errors', errs.length === 0, errs.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); server.close(); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('TEST FAILED', e.message); process.exit(1); });
