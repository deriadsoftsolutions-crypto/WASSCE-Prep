/**
 * Teacher page, Questions: learners' questions (about a lesson, or general), waiting ones first.
 * Answer privately, or share the answer (without the learner's name) with their class or STEM year.
 */
import { esc, fmtDate } from '../lib/dom';
import { confirmDialog, toast } from '../lib/ui';
import { icon } from '../lib/icons';
import { avatarHTML } from '../lib/avatar';
import { allQuestions, answerQuestion, deleteQuestion, type LearnerQuestion } from '../firebase/questions';
import { listClasses } from '../firebase/classes';
import { audienceLabel, type ClassInfo } from '../lib/audience';
import { richText } from './assignments';

export async function mountTeacherQuestions(host: HTMLElement, onChange?: () => void) {
  host.innerHTML = '<p class="muted">Loading questions...</p>';
  let list: LearnerQuestion[] = [];
  let classes: ClassInfo[] = [];
  let view: 'open' | 'answered' = 'open';
  let editing = '';
  const load = async () => { [list, classes] = await Promise.all([allQuestions(), listClasses().catch(() => [])]); };
  try { await load(); } catch { host.innerHTML = '<p class="mark-bad">Could not load questions. Check your internet connection and that the latest rules are published.</p>'; return; }

  const shareSelect = (q: LearnerQuestion) => {
    const cur = q.shared ? (q.shareWith ?? []).join(',') : '';
    const opts: [string, string][] = [['', `Only ${q.learnerName.split(' ')[0]} sees the answer`]];
    if (q.classId) opts.push([q.classId, `Share with ${audienceLabel([q.classId], classes)} (without the name)`]);
    if (q.year) opts.push([`year:${q.year}`, `Share with all of STEM ${q.year} (without the name)`]);
    return `<select name="share">${opts.map(([v, t]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  };

  const card = (q: LearnerQuestion) => {
    const form = q.status === 'open' || editing === q.id;
    return `<div class="card qa ${q.status}" data-qid="${esc(q.id)}">
      <div class="row" style="flex-wrap:nowrap;align-items:flex-start">${avatarHTML(q.learnerName, null, 36)}
        <div style="flex:1;min-width:0">
          <div class="row" style="justify-content:space-between"><b><a class="learner-link" href="/teacher/learner/${encodeURIComponent(q.uid)}">${esc(q.learnerName)}</a> <span class="muted small">${esc(q.className)}</span></b>
            <span class="muted small">${q.lessonTitle ? `Lesson: ${esc(q.lessonTitle)}` : 'General question'} · ${esc(fmtDate(q.createdAt))}</span></div>
          <p class="qa-q">${esc(q.text)}</p>
          ${form ? `<form class="stack" data-answer>
              <label class="field" style="margin:0"><span>Your answer</span><textarea name="answer" rows="4" required>${esc(q.answer ?? '')}</textarea></label>
              <div class="row" style="align-items:end"><label class="field" style="margin:0;flex:1 1 240px"><span>Who sees it</span>${shareSelect(q)}</label>
                <button class="btn btn-primary" type="submit">${q.status === 'open' ? 'Send answer' : 'Save answer'}</button>
                ${editing === q.id ? '<button class="btn" type="button" data-cancel>Cancel</button>' : ''}</div>
            </form>`
          : `<div class="faq-answer">${icon('teacher', 18)}<div>${richText(q.answer ?? '')}
              <p class="muted small" style="margin:6px 0 0">${q.shared ? `Shared with ${esc(audienceLabel(q.shareWith ?? [], classes))}, without the name` : `Only ${esc(q.learnerName.split(' ')[0])} sees it`} · answered ${esc(fmtDate(q.answeredAt ?? q.updatedAt))}</p></div></div>
            <div class="row" style="margin-top:8px"><button class="btn btn-sm" type="button" data-edit>Change the answer</button><button class="btn btn-sm btn-danger" type="button" data-del>Delete</button></div>`}
        </div></div></div>`;
  };

  const render = () => {
    const open = list.filter((q) => q.status === 'open').sort((a, b) => a.createdAt - b.createdAt);
    const done = list.filter((q) => q.status === 'answered');
    const shown = view === 'open' ? open : done;
    host.innerHTML = `
      <div class="page-head"><h2 style="margin:0">Questions</h2><span class="muted">${open.length} waiting</span></div>
      <p class="muted" style="margin-top:-6px">Learners ask from any lesson or from Ask the teacher. They see your answer under the bell and on their phone if alerts are on. A shared answer appears for the whole class on that lesson and on Ask the teacher, without the learner's name.</p>
      <div class="tabs" role="tablist" style="margin-bottom:12px">
        <button type="button" class="tab" role="tab" data-view="open" aria-selected="${view === 'open'}">Waiting (${open.length})</button>
        <button type="button" class="tab" role="tab" data-view="answered" aria-selected="${view === 'answered'}">Answered (${done.length})</button>
      </div>
      ${shown.length ? shown.map(card).join('') : `<div class="card"><p class="muted" style="margin:0">${view === 'open' ? 'No questions waiting. Well done!' : 'No answered questions yet.'}</p></div>`}`;
  };
  render();

  host.onclick = async (e) => {
    const t = e.target as HTMLElement;
    const v = t.closest<HTMLElement>('[data-view]')?.dataset.view as typeof view | undefined;
    if (v) { view = v; editing = ''; render(); return; }
    const q = list.find((x) => x.id === t.closest<HTMLElement>('[data-qid]')?.dataset.qid);
    if (!q) return;
    if (t.closest('[data-edit]')) { editing = q.id; render(); return; }
    if (t.closest('[data-cancel]')) { editing = ''; render(); return; }
    if (t.closest('[data-del]')) {
      if (!(await confirmDialog(`Delete ${q.learnerName}'s question and your answer?${q.shared ? ' The shared answer disappears for the class too.' : ''}`, 'Delete', true))) return;
      await deleteQuestion(q); await load(); render(); onChange?.();
    }
  };
  host.onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target as HTMLFormElement;
    const q = list.find((x) => x.id === f.closest<HTMLElement>('[data-qid]')?.dataset.qid)!;
    const fd = new FormData(f);
    const answer = String(fd.get('answer') ?? '').trim();
    if (!answer) { toast('Type your answer first.'); return; }
    const share = String(fd.get('share') ?? '');
    (f.querySelector('button[type=submit]') as HTMLButtonElement).disabled = true;
    try {
      const firstAnswer = q.status === 'open';
      await answerQuestion(q, answer, share ? [share] : null);
      // Phone alert for the learner (if they turned alerts on).
      if (firstAnswer) void import('../firebase/push').then((p) => p.sendAlert({ uids: [q.uid] }, { title: 'Your teacher answered your question', body: answer.slice(0, 140), url: '/questions', tag: `answer-${q.id}` }));
      toast(firstAnswer ? 'Answer sent.' : 'Answer saved.');
      editing = ''; await load(); render(); onChange?.();
    } catch (ex) { console.error(ex); toast('Could not save. Check your internet connection.'); (f.querySelector('button[type=submit]') as HTMLButtonElement).disabled = false; }
  };
}
