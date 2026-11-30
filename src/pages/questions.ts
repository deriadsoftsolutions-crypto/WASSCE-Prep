/**
 * Ask the teacher (/questions, /questions?lesson=<id>): learners ask about a lesson or ask anything,
 * see their own questions and the teacher's answers, and answers the teacher shared with their class.
 * Read cost: the learner's questions come with the rest of their work (firebase/mywork.ts); shared
 * answers come in the catalog. Sending a question is one write.
 */
import { esc, fmtDate } from '../lib/dom';
import { icon } from '../lib/icons';
import { learner } from '../lib/session';
import { usingFirebase } from '../storage';
import { isForMe } from '../lib/audience';
import { richText } from './assignments';
import type { LearnerQuestion } from '../firebase/questions';
import type { Faq } from '../lib/catalogBuild';

const faqHTML = (list: Faq[], showLesson = true) => list.map((f) => `<details class="card faq">
    <summary><b>${esc(f.question)}</b>${showLesson && f.lessonTitle ? `<span class="muted small"> · ${esc(f.lessonTitle)}</span>` : ''}</summary>
    <div class="faq-answer">${icon('teacher', 18)}<div>${richText(f.answer)}</div></div></details>`).join('');

/** Shared answers for one lesson, for the lesson page and the lesson player (from the catalog: no reads). */
export async function lessonFaqHTML(lessonId: string, lessonTitle: string): Promise<string> {
  const l = learner();
  if (!usingFirebase || !l) return '';
  const { getCatalog } = await import('../firebase/catalog');
  const faq = ((await getCatalog().catch(() => null))?.faq ?? []).filter((f) => f.lessonId === lessonId && isForMe(f, l));
  return `<section class="lesson-ask">
    <div class="row" style="justify-content:space-between;align-items:center">
      <h2 style="margin:0">Questions about this lesson</h2>
      <a class="btn" href="/questions?lesson=${encodeURIComponent(lessonId)}&title=${encodeURIComponent(lessonTitle)}">${icon('hint', 18)} Ask the teacher</a>
    </div>
    ${faq.length ? `<p class="muted small" style="margin:6px 0">Answers your teacher shared with your class.</p>${faqHTML(faq, false)}` : '<p class="muted small" style="margin:6px 0 0">Stuck on something? Ask your teacher. Only your teacher sees your question.</p>'}
  </section>`;
}

export async function questionsPage(el: HTMLElement) {
  const l = learner();
  if (!usingFirebase || !l) { el.innerHTML = '<h1>Ask the teacher</h1><p class="muted">Sign in to ask your teacher a question.</p>'; return; }
  el.innerHTML = '<h1>Ask the teacher</h1><p class="muted">Loading...</p>';
  const [{ myWork }, { getCatalog }, { lessonsFor }, qs] = await Promise.all([
    import('../firebase/mywork'), import('../firebase/catalog'), import('../firebase/lessons'), import('../firebase/questions'),
  ]);
  const [work, cat, lessons] = await Promise.all([myWork({ fresh: true }).catch(() => null), getCatalog().catch(() => null), lessonsFor(l).catch(() => [])]);
  const params = new URLSearchParams(location.search);
  const want = params.get('lesson') ?? '';
  let mine: LearnerQuestion[] = Object.values(work?.questions ?? {}).sort((a, b) => b.createdAt - a.createdAt);
  const faq = (cat?.faq ?? []).filter((f) => isForMe(f, l)).sort((a, b) => b.answeredAt - a.answeredAt);
  // The lesson asked about may not be in this learner's list (another year): keep it as an option.
  const lessonOptions = [...lessons.map((x) => ({ id: x.id, title: x.title, unitId: x.unitId ?? '' }))];
  if (want && !lessonOptions.some((x) => x.id === want)) lessonOptions.unshift({ id: want, title: params.get('title') ?? 'This lesson', unitId: '' });

  const draw = (msg = '') => {
    const open = mine.filter((q) => q.status === 'open').length;
    el.innerHTML = `
      <div class="page-head"><h1>Ask the teacher</h1><span class="muted small">Only your teacher sees your questions</span></div>
      <form class="card stack" data-ask novalidate>
        <label class="field"><span>What is it about?</span><select name="lesson">
          <option value="">A general question</option>
          ${lessonOptions.map((x) => `<option value="${esc(x.id)}" ${x.id === want ? 'selected' : ''}>Lesson: ${esc(x.title)}</option>`).join('')}
        </select></label>
        <label class="field"><span>Your question</span><textarea name="text" rows="4" maxlength="1000" placeholder="For example: Why does my if statement give a SyntaxError?"></textarea></label>
        ${msg ? `<div>${msg}</div>` : ''}
        <div class="row"><button class="btn btn-primary" type="submit" ${open >= qs.MAX_OPEN ? 'disabled' : ''}>${icon('hint', 18)} Send to my teacher</button>
          ${open >= qs.MAX_OPEN ? `<span class="muted small">You have ${open} questions waiting. Wait for answers, or take one back.</span>` : ''}</div>
      </form>

      <section aria-labelledby="mine"><h2 id="mine">My questions</h2>
        ${mine.length ? mine.map((q) => `<div class="card qa ${q.status}" data-qid="${esc(q.id)}">
          <div class="row" style="justify-content:space-between"><span class="muted small">${q.lessonTitle ? `Lesson: ${esc(q.lessonTitle)}` : 'General question'} · ${esc(fmtDate(q.createdAt))}</span>
            ${q.status === 'answered' ? '<span class="pill ok">Answered</span>' : '<span class="pill accent">Waiting for an answer</span>'}</div>
          <p class="qa-q">${esc(q.text)}</p>
          ${q.status === 'answered'
            ? `<div class="faq-answer">${icon('teacher', 18)}<div>${richText(q.answer ?? '')}${q.shared ? '<p class="muted small" style="margin:6px 0 0">Your teacher also shared this answer with the class, without your name.</p>' : ''}</div></div>`
            : '<button class="btn btn-sm" type="button" data-withdraw>Take it back</button>'}
        </div>`).join('') : '<div class="card"><p class="muted" style="margin:0">You have not asked anything yet.</p></div>'}
      </section>

      ${faq.length ? `<section aria-labelledby="shared"><h2 id="shared">Answered for your class</h2>
        <p class="muted small" style="margin-top:-6px">Questions classmates asked, answered by your teacher (names are not shown).</p>${faqHTML(faq)}</section>` : ''}`;
  };
  draw();
  el.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target as HTMLFormElement;
    const fd = new FormData(f);
    const lessonId = String(fd.get('lesson') ?? '');
    const lesson = lessonOptions.find((x) => x.id === lessonId);
    (f.querySelector('button[type=submit]') as HTMLButtonElement).disabled = true;
    try {
      const q = await qs.askQuestion({ text: String(fd.get('text') ?? ''), lessonId, lessonTitle: lesson?.title, unitId: lesson?.unitId }, l);
      mine = [q, ...mine];
      const { refreshDue } = await import('../lib/due'); refreshDue();
      draw('<p class="mark-ok" style="margin:0">Sent. You will see the answer here and under the bell.</p>');
    } catch (ex) { draw(`<p class="mark-bad" style="margin:0">${esc((ex as Error).message || 'Could not send. Check your internet connection.')}</p>`); }
  });
  el.addEventListener('click', async (e) => {
    const t = e.target as HTMLElement;
    if (!t.closest('[data-withdraw]')) return;
    const id = t.closest<HTMLElement>('[data-qid]')!.dataset.qid!;
    try { await qs.withdrawQuestion(id); mine = mine.filter((q) => q.id !== id); const { refreshDue } = await import('../lib/due'); refreshDue(); draw(); }
    catch { draw('<p class="mark-bad" style="margin:0">Could not take it back (it may have been answered). Reload the page.</p>'); }
  });
}
