/**
 * Teacher: one learner's profile (/teacher/learner/:uid). Who they are, every test and assignment set for them
 * with its status, their questions and portfolio, and quick actions (move class, reset PIN).
 */
import { esc } from '../lib/dom';
import { avatarHTML } from '../lib/avatar';
import { confirmDialog, feedbackHTML, toast } from '../lib/ui';
import { fmtDay } from './portfolioView';
import { ageOn, learnerSummary, type AsgRow, type TestRow } from '../lib/learnerSummary';
import { usingFirebase } from '../storage';

const TEST_PILL: Record<TestRow['status'], [string, string]> = {
  released: ['ok', 'Result released'], 'to-mark': ['accent', 'Taken, to mark'], started: ['', 'Started'],
  missed: ['bad', 'Missed'], 'not-taken': ['', 'Not taken yet'], upcoming: ['', 'Opens later'],
};
const ASG_PILL: Record<AsgRow['status'], [string, string]> = {
  marked: ['ok', 'Marked'], 'to-mark': ['accent', 'Handed in, to mark'], missing: ['bad', 'Missing'], 'not-yet': ['', 'Not handed in yet'],
};
const pill = ([cls, text]: [string, string]) => `<span class="pill ${cls === 'bad' ? '' : cls}" ${cls === 'bad' ? 'style="background:var(--bad-soft);color:var(--bad)"' : ''}>${text}</span>`;
const scoreText = (r: { score?: number; max: number }) => (r.score !== undefined ? `<b>${r.score} / ${r.max}</b> <span class="muted small">(${Math.round((r.score / r.max) * 100)}%)</span>` : '-');

export async function teacherLearnerPage(el: HTMLElement, params: Record<string, string>) {
  if (!usingFirebase) { el.innerHTML = '<h1>Learner</h1><p class="muted">Not available in this version.</p>'; return; }
  el.innerHTML = '<div class="skel"><span class="tall"></span><span></span><span></span></div>';
  const { isTeacher } = await import('../firebase/account');
  if (!(await isTeacher().catch(() => false))) { el.innerHTML = '<h1>Learner</h1><p class="muted">Only teachers can see learner profiles.</p>'; return; }
  const [{ learnerRecord, resetPin }, { getCatalog }, cls] = await Promise.all([import('../firebase/learnerRecord'), import('../firebase/catalog'), import('../firebase/classes')]);
  const [rec, cat, classes] = await Promise.all([learnerRecord(params.uid).catch(() => undefined), getCatalog().catch(() => null), cls.listClasses().catch(() => [])]);
  if (rec === undefined) { el.innerHTML = feedbackHTML('bad', 'Could not load this learner.', '<p>Check your internet connection, and that the latest security rules are published in Firebase.</p>'); return; }
  if (rec === null) { el.innerHTML = '<a class="crumb" href="/teacher#classes">← Classes</a><h1>Learner not found</h1><p class="muted">This account may have been deleted.</p>'; return; }

  const p = rec.profile;
  const draw = () => {
    const sum = learnerSummary(cat?.tests ?? [], cat?.assignments ?? [], { classId: p.classId, className: p.className, year: p.year }, rec.work);
    const age = p.dob ? ageOn(p.dob) : null;
    const open = rec.questions.filter((q) => q.status === 'open').length;
    const year = p.year ?? 1;
    el.innerHTML = `
      <a class="crumb" href="/teacher#classes">← Classes</a>
      <div class="card learner-head">
        <div class="row" style="flex-wrap:nowrap;align-items:center;gap:16px">${avatarHTML(p.name, rec.photo.approved, 72)}
          <div style="min-width:0"><h1 style="margin:0">${esc(p.name)}</h1>
            <div class="row" style="gap:8px;margin-top:4px"><span class="pill">${esc(p.className || 'No class')}</span>${p.year ? `<span class="muted">STEM ${p.year}</span>` : ''}
              ${p.createdAt ? `<span class="muted small">Joined ${fmtDay(p.createdAt)}</span>` : ''}</div></div></div>
        <dl class="facts">
          <div><dt>Signs in as</dt><dd>${esc(p.signInName || p.name)}${p.signInName && p.signInName !== p.name ? ' <span class="muted small">(their sign-in name stays the same when you approve a new name)</span>' : ''}</dd></div>
          ${p.pendingName ? `<div><dt>Name change waiting</dt><dd><b>${esc(p.pendingName)}</b> <a class="btn btn-sm" href="/teacher#photos">Approve or reject</a></dd></div>` : ''}
          <div><dt>Date of birth</dt><dd>${p.dob ? `${fmtDay(new Date(`${p.dob}T12:00:00`).getTime())}${age !== null ? ` (age ${age})` : ''} <span class="muted small">${p.shareBirthday ? 'Shares their birthday with the class' : 'Keeps their birthday private'}</span>` : '<span class="muted">Not given</span>'}</dd></div>
          <div><dt>Profile photo</dt><dd>${rec.photo.pending ? 'A new photo is waiting <a class="btn btn-sm" href="/teacher#photos">Review</a>' : rec.photo.approved ? 'Approved' : '<span class="muted">None</span>'}</dd></div>
        </dl>
      </div>

      <div class="stats" style="margin:12px 0">
        <div class="stat">Test average<b>${sum.testAvg !== null ? `${sum.testAvg}%` : '-'}</b><span class="small muted">${sum.testsDone} of ${sum.testsSet} taken</span></div>
        <div class="stat">Assignment average<b>${sum.asgAvg !== null ? `${sum.asgAvg}%` : '-'}</b><span class="small muted">${sum.handedIn} of ${sum.asgSet} handed in</span></div>
        <div class="stat">Missing<b style="${sum.missing ? 'color:var(--bad)' : ''}">${sum.missing}</b><span class="small muted">${sum.late} handed in late</span></div>
        <div class="stat">To mark<b>${sum.toMark}</b><span class="small muted">${open} question${open === 1 ? '' : 's'} waiting</span></div>
      </div>

      <div class="card"><h2>Tests</h2>
        ${sum.tests.length ? `<div class="table-wrap"><table class="data"><thead><tr><th class="left">Test</th><th>Status</th><th>Score</th><th>Date</th></tr></thead><tbody>
          ${sum.tests.map((t) => `<tr><td class="left">${esc(t.title)}${t.outside ? ' <span class="pill">Other class</span>' : ''}</td><td>${pill(TEST_PILL[t.status])}</td><td>${scoreText(t)}</td><td class="small">${t.at ? fmtDay(t.at) : '-'}</td></tr>`).join('')}
          </tbody></table></div>` : '<p class="muted" style="margin:0">No tests set for this class yet.</p>'}
        <p style="margin:10px 0 0"><a class="btn btn-sm" href="/teacher#tests">Open Tests</a></p></div>

      <div class="card"><h2>Assignments</h2>
        ${sum.assignments.length ? `<div class="table-wrap"><table class="data"><thead><tr><th class="left">Assignment</th><th>Status</th><th>Mark</th><th>Handed in</th></tr></thead><tbody>
          ${sum.assignments.map((a) => `<tr><td class="left">${esc(a.title)}${a.outside ? ' <span class="pill">Other class</span>' : ''}${a.comment ? `<div class="muted small">"${esc(a.comment.length > 110 ? `${a.comment.slice(0, 108)}...` : a.comment)}"</div>` : ''}</td>
            <td>${pill(ASG_PILL[a.status])}${a.late ? ' <span class="pill" style="background:var(--bad-soft);color:var(--bad)">Late</span>' : ''}</td><td>${scoreText(a)}</td>
            <td class="small">${a.at ? fmtDay(a.at) : a.dueAt ? `Due ${fmtDay(a.dueAt)}` : '-'}</td></tr>`).join('')}
          </tbody></table></div>` : '<p class="muted" style="margin:0">No assignments set for this class yet.</p>'}
        <p style="margin:10px 0 0"><a class="btn btn-sm" href="/teacher#assignments">Open Assignments</a></p></div>

      <div class="grid-2">
        <div class="card"><h2>Questions to you</h2>
          ${rec.questions.length ? `<ul class="plain-list">${rec.questions.slice(0, 8).map((q) => `<li><span class="pill ${q.status === 'open' ? 'accent' : 'ok'}">${q.status === 'open' ? 'Waiting' : 'Answered'}</span> ${esc(q.text.length > 90 ? `${q.text.slice(0, 88)}...` : q.text)}
            <div class="muted small">${q.lessonTitle ? esc(q.lessonTitle) : 'General question'} · ${fmtDay(q.createdAt)}</div></li>`).join('')}</ul>` : '<p class="muted" style="margin:0">No questions yet.</p>'}
          <p style="margin:10px 0 0"><a class="btn btn-sm" href="/teacher#questions">Open Questions</a></p></div>
        <div class="card"><h2>Portfolio</h2><p class="muted" style="margin-top:0">Their STEM ${year} portfolio: tests, assignments, projects and your reviews.</p>
          <div class="row"><a class="btn btn-primary" href="/portfolio/print/${encodeURIComponent(p.id)}?y=${year}">Open portfolio</a>
            ${p.prevYear ? `<a class="btn" href="/portfolio/print/${encodeURIComponent(p.id)}?y=${p.prevYear}">STEM ${p.prevYear} portfolio</a>` : ''}</div></div>
      </div>

      <div class="card"><h2>Account</h2>
        <div class="grid-2" style="align-items:end">
          <form class="stack" data-move><label class="field" style="margin:0"><span>Move to another class</span><select name="cls">
            ${classes.filter((c) => !c.retired).map((c) => `<option value="${esc(c.id)}" ${c.id === p.classId ? 'selected' : ''}>${esc(c.name)} (STEM ${c.year})</option>`).join('')}</select></label>
            <button class="btn" type="submit">Move</button></form>
          <div><p style="margin:0 0 8px"><b>Forgotten PIN?</b> Give them a new one. They can change it later in their Profile.</p>
            <button class="btn" data-pin type="button">Reset PIN</button><div data-pinout style="margin-top:8px"></div></div>
        </div></div>`;
  };
  draw();

  el.onsubmit = async (e) => {
    e.preventDefault();
    const id = String(new FormData(e.target as HTMLFormElement).get('cls') ?? '');
    const c = classes.find((x) => x.id === id);
    if (!c || c.id === p.classId) return;
    if (!(await confirmDialog(`Move ${p.name} to ${c.name}? They will see ${c.name}'s work, and sign in by choosing ${c.name}.`, 'Move'))) return;
    try {
      await cls.moveLearner({ id: p.id, name: p.name, className: p.className, year: p.year, classId: p.classId, loginKey: p.loginKey }, c);
      if (p.year && p.year !== c.year) p.prevYear = p.year;
      Object.assign(p, { classId: c.id, className: c.name, year: c.year });
      toast(`${p.name} moved to ${c.name}.`); draw();
    } catch { toast('Could not move them. Check your connection.'); }
  };
  el.onclick = async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-pin]');
    if (!b) return;
    if (!(await confirmDialog(`Give ${p.name} a new PIN? Their old PIN will stop working at once.`, 'Reset PIN', true))) return;
    const out = el.querySelector('[data-pinout]') as HTMLElement;
    b.disabled = true;
    try {
      const pin = await resetPin(p.id);
      out.innerHTML = `<div class="pin-box"><span class="muted small">New PIN for ${esc(p.name)}</span><b>${pin}</b><span class="small">Tell them privately. They sign in with their name, class and this PIN, then can change it in Profile.</span></div>`;
    } catch (ex) {
      const msg = (ex as Error).message;
      out.innerHTML = msg === 'not-set-up'
        ? `<div class="small">${feedbackHTML('info', 'PIN reset is not switched on for this site yet.', `<p style="margin:4px 0">One-time setup (about 5 minutes):</p><ol style="margin:0;padding-left:20px">
            <li>Firebase console: <b>Project settings</b>, <b>Service accounts</b>, <b>Generate new private key</b>. A .json file downloads.</li>
            <li>Cloudflare dashboard: <b>Workers &amp; Pages</b>, this site, <b>Settings</b>, <b>Variables and secrets</b>, <b>Add</b>. Type <b>Secret</b>, name <b>FIREBASE_SERVICE_ACCOUNT</b>, and paste the whole contents of the .json file as the value. Save.</li>
            <li>Redeploy the site (or wait for the next update), then press Reset PIN again.</li></ol>
            <p style="margin:6px 0 0">Keep that .json file private and delete it from your computer afterwards: it gives full control of your Firebase project.</p>`)}</div>`
        : `<p class="mark-bad">${esc(msg)}</p>`;
    } finally { b.disabled = false; }
  };
}
