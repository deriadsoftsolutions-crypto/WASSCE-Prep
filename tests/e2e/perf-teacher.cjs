// Teacher start-up timing with a realistic school: 36 learners, ~500 practice answers, hand-ins, all ready lessons.
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8788';
const FS = 'http://127.0.0.1:8080/v1/projects/roboticsclass-b0eaf/databases/(default)/documents';
const owner = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
const SETUP = process.argv[2] !== 'nosetup';
const v = (x) => typeof x === 'number' ? (Number.isInteger(x) ? { integerValue: x } : { doubleValue: x }) : typeof x === 'boolean' ? { booleanValue: x } : { stringValue: String(x) };
const fields = (o) => ({ fields: Object.fromEntries(Object.entries(o).map(([k, x]) => [k, v(x)])) });
async function batch(writes) { for (let i = 0; i < writes.length; i += 400) await fetch(`${FS.replace('/documents', '/documents:commit')}`, { method: 'POST', headers: owner, body: JSON.stringify({ writes: writes.slice(i, i + 400) }) }); }
const ready = async (p) => p.waitForFunction(() => { const m = document.querySelector('#app'); return m && m.innerText.length > 60 && !m.querySelector('.skel') && !/Loading|Checking/.test(m.innerText); }, null, { timeout: 120000 });
(async () => {
  const b = await chromium.launch();
  if (SETUP) {
    await fetch('http://127.0.0.1:8080/emulator/v1/projects/roboticsclass-b0eaf/databases/(default)/documents', { method: 'DELETE' });
    await fetch('http://127.0.0.1:9099/emulator/v1/projects/roboticsclass-b0eaf/accounts', { method: 'DELETE' });
    const T = await b.newContext({ viewport: { width: 1280, height: 900 } }); const tp = await T.newPage(); tp.setDefaultTimeout(60000);
    for (const [id, name, y] of [['2scia', '2 Sci A', 2], ['3scia', '3 Sci A', 3], ['3scib', '3 Sci B', 3]]) await fetch(`${FS}/classes?documentId=${id}`, { method: 'POST', headers: owner, body: JSON.stringify(fields({ name, year: y, retired: false, createdAt: 1 })) });
    await tp.goto(BASE + '/teacher'); await tp.click('[data-mode=new]');
    await tp.fill('input[name=name]', 'Mr Addoh'); await tp.fill('input[name=email]', 't@k.test'); await tp.fill('input[name=password]', 'robotics2026');
    await tp.click('[data-submit]'); await tp.waitForSelector('[data-uid]');
    const tuid = await tp.locator('[data-uid]').innerText();
    await fetch(`${FS}/teachers?documentId=${tuid}`, { method: 'POST', headers: owner, body: '{"fields":{"name":{"stringValue":"x"}}}' });
    await tp.click('[data-act=recheck]');
    await tp.click('[data-tab=curriculum]'); await tp.click('[data-seed]'); await tp.waitForSelector('table.data');
    for (const y of ['2', '3']) { await tp.click(`[data-year="${y}"]`); await tp.click('[data-publishall]'); await tp.click('.modal [data-a=yes]'); await tp.waitForTimeout(1500); }
    const add = async (tab, k, btn) => { await tp.click(`[data-tab=${tab}]`); await tp.click('[data-ready]'); const y = k.startsWith('python') || k.startsWith('fa1') ? '3' : '2'; if (await tp.locator(`[data-ryear="${y}"]`).count()) await tp.click(`[data-ryear="${y}"]`); await tp.click(`[data-addready="${k}"]`); await tp.waitForSelector('input[name=published]'); await tp.check('input[name=published]'); await tp.click(btn); await tp.waitForTimeout(1200); };
    for (const k of ['python-1', 'python-2', 'python-3', 'python-4', 'society-1', 'society-2']) await add('lessons', k, '[data-save]');
    for (const k of ['python-1-check', 'python-3-check', 'society-1-check', 'society-2-check']) await add('tests', k, '[data-save]');
    for (const k of ['python-3-decisions', 'society-1-edubot', 'society-2-application']) await add('assignments', k, 'button[type=submit]');
    const asg = (await (await fetch(`${FS}/assignments`, { headers: owner })).json()).documents.map((d) => d.name.split('/').pop());
    // 36 learners, ~14 practice answers each, 2 hand-ins each
    const W = []; const now = Date.now();
    for (let i = 0; i < 36; i++) {
      const id = `L${String(i).padStart(3, '0')}xx`; const cls = i < 12 ? ['2scia', '2 Sci A', 2] : i < 24 ? ['3scia', '3 Sci A', 3] : ['3scib', '3 Sci B', 3];
      const base = `projects/roboticsclass-b0eaf/databases/(default)/documents/learners/${id}`;
      W.push({ update: { name: base, ...fields({ name: `Learner ${i}`, className: cls[1], classId: cls[0], loginKey: cls[0], year: cls[2], createdAt: now - 9e8, role: 'learner' }) } });
      for (let j = 0; j < 14; j++) W.push({ update: { name: `${base}/attempts/a${j}`, ...fields({ learnerId: id, learnerName: `Learner ${i}`, className: cls[1], kind: 'quiz', itemId: `quiz:${(j % 10) + 1}`, topicId: (j % 10) + 1, score: j % 4, max: 4, timestamp: now - j * 3.6e6 }) } });
      for (const a of asg.slice(0, 2)) W.push({ update: { name: `${base}/submissions/${a}`, ...fields({ assignmentId: a, learnerId: id, learnerName: `Learner ${i}`, className: cls[1], text: 'My answer '.repeat(40), submittedAt: now - 3e6, late: false }) } });
    }
    await batch(W);
    await T.close();
  }
  // Measure: the teacher opens the site (Home), then the Teacher page, on a slow phone with a weak connection.
  const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage(); p.setDefaultTimeout(120000);
  await p.goto(BASE + '/teacher'); await p.fill('input[name=email]', 't@k.test'); await p.fill('input[name=password]', 'robotics2026'); await p.click('[data-submit]');
  await p.waitForSelector('[data-tab=assignments]'); await p.waitForTimeout(8000);
  const cdp = await c.newCDPSession(p);
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: Number(process.env.LAT || 450), downloadThroughput: Number(process.env.DOWN || 700000) / 8, uploadThroughput: 300000 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU || 6) });
  for (let run = 1; run <= 2; run++) {
    let t0 = Date.now(); await p.goto(BASE + '/'); await ready(p); const home = Date.now() - t0;
    await p.evaluate(() => { try { sessionStorage.removeItem('wassce.teacher.tab'); } catch {} });
    t0 = Date.now(); await p.click('a[data-nav=teacher]'); await p.waitForSelector('[data-tab=overview]'); if ((await p.locator('[data-tab=overview]').getAttribute('aria-current')) !== 'page') await p.click('[data-tab=overview]'); await p.waitForSelector('.t-summary', { timeout: 120000 }); await p.waitForFunction(() => /Overview/.test(document.querySelector('#app').innerText) && !/Loading/.test(document.querySelector('#app .t-body, #app').innerText.slice(0, 200)), null, { timeout: 120000 }); const teach = Date.now() - t0;
    if (run === 2) await p.evaluate(() => { window.__mark = true; });
    t0 = Date.now(); await p.click('[data-tab=assignments]'); await p.waitForSelector('[data-open]', { timeout: 120000 }); const asgTab = Date.now() - t0;
    if (run === 2) { const tm = await p.evaluate(() => (window.__fsTiming || []).slice()); const base = tm.length ? Math.min(...tm.map((x) => x.at)) : 0; console.log(tm.map((x) => `   +${x.at - base} ms  ${x.ms} ms  ${x.n} docs  ${x.path}`).join('\n')); }
    console.log(`open ${run}: Home ${home} ms | Teacher Overview ${teach} ms | Assignments tab ${asgTab} ms`);
  }
  await b.close();
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
