/**
 * Teacher: printable PIN slips for a class (/teacher/slips/:classId): one slip per learner whose account was
 * made from a class list, with their name, class, first PIN and how to sign in. Cut along the dashed lines.
 */
import { esc } from '../lib/dom';
import { usingFirebase } from '../storage';

export async function teacherSlipsPage(el: HTMLElement, params: Record<string, string>) {
  if (!usingFirebase) { el.innerHTML = '<h1>PIN slips</h1><p class="muted">Not available in this version.</p>'; return; }
  el.innerHTML = '<p class="muted">Loading the slips...</p>';
  const { isTeacher } = await import('../firebase/account');
  if (!(await isTeacher().catch(() => false))) { el.innerHTML = '<h1>PIN slips</h1><p class="muted">Only teachers can see PIN slips.</p>'; return; }
  const [{ pinSlips }, { listClasses }] = await Promise.all([import('../firebase/bulkLearners'), import('../firebase/classes')]);
  const [slips, classes] = await Promise.all([pinSlips(params.classId).catch(() => null), listClasses().catch(() => [])]);
  if (!slips) { el.innerHTML = '<p class="mark-bad">Could not load the slips. Check your connection, and that the latest security rules are published.</p>'; return; }
  const cls = classes.find((c) => c.id === params.classId);
  const list = Object.values(slips).sort((a, b) => a.name.localeCompare(b.name));
  const site = location.host;
  el.innerHTML = `
    <div class="no-print">
      <a class="crumb" href="/teacher#classes">← Classes</a>
      <div class="page-head"><h1>PIN slips: ${esc(cls?.name ?? params.classId)}</h1><button class="btn btn-primary" type="button" data-print>Print</button></div>
      <p class="muted">${list.length} slip${list.length === 1 ? '' : 's'}: learners whose accounts you made from a class list, with their first PIN. If a learner has changed their PIN since, the slip shows the old one. Cut along the dashed lines.</p>
    </div>
    ${list.length ? `<div class="slips">${list.map((s) => `<div class="slip">
        <div class="slip-head">Robotics Practice <span>${esc(site)}</span></div>
        <div class="slip-row"><span>Class</span><b>${esc(cls?.name ?? '')}</b></div>
        <div class="slip-row"><span>Name (type it exactly)</span><b>${esc(s.name)}</b></div>
        <div class="slip-row"><span>PIN</span><b class="slip-pin">${esc(s.pin)}</b></div>
        <ol class="slip-steps"><li>Open <b>${esc(site)}</b></li><li>Choose your class, type your name and PIN</li><li>Change your PIN in My profile. Keep it secret.</li></ol>
      </div>`).join('')}</div>` : '<div class="card"><p style="margin:0">No slips for this class yet. Add learners from a class list first.</p></div>'}`;
  el.querySelector('[data-print]')?.addEventListener('click', () => window.print());
}
