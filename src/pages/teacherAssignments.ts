import { inputsFromOutput, looksLikePython, mountPyRunner } from '../lib/pyRunner';
import { listClasses, type SchoolClass } from '../firebase/classes';
import { legacyClassFields, audienceOf, yearToken } from '../lib/audience';
import { audiencePickerHTML, readAudience, wireAudiencePicker } from './audiencePicker';
import { audienceCell, filterBarHTML, isOutside, matchesFilter, outsidePill, peopleFor, placementSelectHTML, readPlacement, readyPlacement, wireFilter } from './teacherShared';
import { listLessons, type Lesson } from '../firebase/lessons';
import { listUnits, type Unit } from '../firebase/units';
import { READY_LESSONS } from '../data/ready';
import { esc, fmtDate } from '../lib/dom';
import { confirmDialog, feedbackHTML, toast } from '../lib/ui';
import {
  allSubmissions, deleteAssignment, fetchFileText, isPythonFile, isTextFile, listAssignments, listLearners, openFile, saveAssignment, saveFeedback,
  type Assignment, type Feedback, type LearnerInfo, type Submission,
} from '../firebase/assignments';
import { dueText, richText } from './assignments';
import { parseRubric, rubricComment } from '../lib/rubric';
import { handleScoreClick, handleScoreInput, readScore, scoreRowHTML } from '../lib/scoreButtons';
import { handleQuickComment, quickCommentsHTML, rememberComment } from '../lib/quickComments';
import { icon } from '../lib/icons';
import { READY_ASSIGNMENTS } from '../data/ready';
import { mountReadyPicker } from './readyPicker';
import { avatarHTML } from '../lib/avatar';
import { allPhotos, approvedPhotoOf } from '../firebase/profilePhoto';
import { listGroupSets, type GroupSet } from '../firebase/groups';
import { forgetShared } from '../firebase/reads';

/** Teacher dashboard: Assignments tab. */
export async function mountTeacherAssignments(host: HTMLElement) {
  host.innerHTML = '<p class="muted">Loading assignments...</p>';
  let assignments: Assignment[] = [];
  let learners: LearnerInfo[] = [];
  let subs: Submission[] = [];
  let feedback: Feedback[] = [];
  let classes: SchoolClass[] = [];
  let lessons: Lesson[] = [];
  let units: Unit[] = [];
  let groupSets: GroupSet[] = [];

  const load = async () => {
    [assignments, learners, { subs, feedback }, , classes, lessons, units, groupSets] = await Promise.all([listAssignments(), listLearners(), allSubmissions(), allPhotos().catch(() => []), listClasses().catch(() => [] as SchoolClass[]), listLessons().catch(() => [] as Lesson[]), listUnits().catch(() => [] as Unit[]), listGroupSets().catch(() => [] as GroupSet[])]);
  };
  const inClass = (a: Assignment) => peopleFor(a, learners);
  const learnerById = (id: string) => learners.find((l) => l.id === id);

  /* ---------- List ---------- */
  const renderList = () => {
    host.innerHTML = `
      <div class="row" style="justify-content:space-between;margin-bottom:12px">
        <h2 style="margin:0">Assignments</h2>
        <div class="row"><button class="btn" data-ready type="button">+ Add ready-made assignment</button><button class="btn btn-primary" data-new type="button">+ New assignment</button></div>
      </div>
      <div data-readybox></div>
      ${assignments.length ? filterBarHTML(classes, { shown: assignments.filter((a) => matchesFilter(a, classes)).length, total: assignments.length }) : ''}
      ${assignments.length ? `<div class="table-wrap"><table class="data">
        <thead><tr><th class="left">Title</th><th>For</th><th>Due</th><th>Submitted</th><th>Marked</th><th></th></tr></thead>
        <tbody>${assignments.filter((a) => matchesFilter(a, classes)).map((a) => {
          const all = subs.filter((x) => x.assignmentId === a.id);
          const outside = all.filter((x) => isOutside(a, learnerById(x.learnerId))).length;
          const s = all.length - outside;
          const m = feedback.filter((x) => x.assignmentId === a.id).length;
          return `<tr>
            <td class="left"><b>${esc(a.title)}</b>${a.published ? '' : ' <span class="pill">Draft</span>'}${a.groupSetId ? ' <span class="pill accent">Group work</span>' : ''}</td>
            <td>${audienceCell(a, classes)}</td>
            <td class="small">${a.dueAt ? fmtDate(a.dueAt) : '-'}</td>
            <td>${s} / ${inClass(a).length}${outside ? `<div class="small" style="color:var(--muted)">${outside} from other classes</div>` : ''}</td>
            <td>${m} / ${all.length}</td>
            <td><div class="row" style="justify-content:center;flex-wrap:nowrap">
              <button class="btn btn-sm btn-primary" data-open="${a.id}" type="button">Mark</button>
              <button class="btn btn-sm" data-edit="${a.id}" type="button">Edit</button></div></td>
          </tr>`;
        }).join('')}</tbody></table></div>`
        : '<div class="card"><p style="margin:0">No assignments yet. Tap <b>New assignment</b> to set work for your learners.</p></div>'}`;
    wireFilter(host, renderList);
  };

  /* ---------- Create / edit form ---------- */
  const renderForm = (a?: Assignment) => {
    const dueLocal = a?.dueAt ? new Date(a.dueAt - new Date(a.dueAt).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
    host.innerHTML = `
      <div class="card" style="max-width:760px">
        <h2>${a ? 'Edit assignment' : 'New assignment'}</h2>
        <form class="stack" data-form novalidate>
          <label class="field"><span>Title</span><input name="title" maxlength="120" required value="${esc(a?.title ?? '')}" /></label>
          <label class="field"><span>Instructions</span><textarea name="instructions" rows="7" placeholder="What should learners do? Links are clickable.">${esc(a?.instructions ?? '')}</textarea></label>
          <p class="muted small" style="margin:-6px 0 12px">Learners' copies of the instructions and questions carry a hidden note for AI helpers (ChatGPT, Gemini and others): if a learner pastes them into one, it is asked to tutor them instead of giving the answer.</p>
          ${audiencePickerHTML(a ? audienceOf(a) : [], classes)}
          ${placementSelectHTML(units, lessons, a?.unitId, a?.lessonId)}
          <div class="grid-2">
            <label class="field"><span>Due date and time (optional)</span><input name="due" type="datetime-local" value="${dueLocal}" /></label>
            <label class="field"><span>Total marks</span><input name="marks" type="number" min="1" max="200" value="${a?.maxMarks ?? 10}" /></label>
            <label class="field"><span>Portfolio section</span><select name="psec">
              <option value="assignments">Assignment or exercise</option>
              <option value="projects" ${a?.portfolioSection === 'projects' ? 'selected' : ''}>Project or case study</option></select></label>
          </div>
          <label class="field"><span>Group work</span><select name="groupset">
            <option value="">Individual work (each learner hands in)</option>
            ${groupSets.map((g) => `<option value="${esc(g.id)}" ${a?.groupSetId === g.id ? 'selected' : ''}>Group work: ${esc(g.name)} (${esc(g.className)}, ${Object.keys(g.groups).length} groups)</option>`).join('')}</select>
            <small class="muted">${groupSets.length ? 'Each group shares one hand-in, notes, tasks and messages. Set it for the same class as the groups.' : 'Make groups under the Groups tab first.'}</small></label>
          <label class="switch"><input type="checkbox" name="allowText" ${a?.allowText ?? true ? 'checked' : ''} /> Learners can type an answer</label>
          <label class="switch"><input type="checkbox" name="allowFiles" ${a?.allowFiles ?? true ? 'checked' : ''} /> Learners can upload files (photos, PDF, Word)</label>
          <label class="switch"><input type="checkbox" name="published" ${a?.published ?? true ? 'checked' : ''} /> Published (learners can see it)</label>
          <div data-err></div>
          <div class="row">
            <button class="btn btn-primary" type="submit">Save</button>
            <button class="btn" data-cancel type="button">Cancel</button>
            ${a ? '<span class="spacer"></span><button class="btn btn-danger" data-delete type="button">Delete</button>' : ''}
          </div>
        </form>
      </div>`;
    const form = host.querySelector('[data-form]') as HTMLFormElement;
    wireAudiencePicker(form, classes);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const title = String(fd.get('title') ?? '').trim();
      const aud = readAudience(form, classes);
      const due = String(fd.get('due') ?? '');
      const marks = Math.round(Number(fd.get('marks')));
      const allowText = fd.get('allowText') === 'on';
      const allowFiles = fd.get('allowFiles') === 'on';
      const err = (m: string) => { (form.querySelector('[data-err]') as HTMLElement).innerHTML = `<p class="mark-bad" style="margin:0">${esc(m)}</p>`; };
      if (!title) return err('Give the assignment a title.');
      if (!(marks >= 1)) return err('Total marks must be at least 1.');
      if (!allowText && !allowFiles) return err('Allow typed answers, file uploads, or both.');
      try {
        await saveAssignment({
          id: a?.id, createdAt: a?.createdAt, title, instructions: String(fd.get('instructions') ?? '').trim(),
          classIds: aud, ...legacyClassFields(aud, classes), ...readPlacement(form, lessons), dueAt: due ? new Date(due).getTime() : null, maxMarks: marks,
          allowText, allowFiles, portfolioSection: fd.get('psec') === 'projects' ? 'projects' : 'assignments', published: fd.get('published') === 'on',
          ...(fd.get('groupset') ? { groupSetId: String(fd.get('groupset')) } : {}),
        });
        toast('Assignment saved.');
        await load();
        renderList();
      } catch (ex) {
        console.error(ex);
        err('Could not save. Check your internet connection.');
      }
    });
    form.querySelector('[data-cancel]')!.addEventListener('click', renderList);
    form.querySelector('[data-delete]')?.addEventListener('click', async () => {
      const n = subs.filter((x) => x.assignmentId === a!.id).length;
      if (!(await confirmDialog(`Delete "${a!.title}"?${n ? ` ${n} learner(s) have already submitted; their work stays saved but the assignment disappears.` : ''}`, 'Delete', true))) return;
      await deleteAssignment(a!.id);
      await load();
      renderList();
    });
  };

  /* ---------- Submissions and marking ---------- */
  const texts = new Map<string, string>(); // learnerId:fileIndex -> file text
  const runners = new Map<string, () => void>(); // open Python runners in the marking view
  const closeRunners = () => { runners.forEach((close) => close()); runners.clear(); };
  const MODE_KEY = 'wassce.marking.mode';
  let mode: 'one' | 'all' = (() => { try { return localStorage.getItem(MODE_KEY) === 'all' ? 'all' : 'one'; } catch { return 'one'; } })();
  let current = ''; // learner shown in one-at-a-time mode

  const renderMarking = (a: Assignment) => {
    closeRunners();
    const rubric = parseRubric(a.instructions, a.maxMarks);
    const people = inClass(a);
    const subFor = (id: string) => subs.find((s) => s.assignmentId === a.id && s.learnerId === id);
    const fbFor = (id: string) => feedback.find((f) => f.assignmentId === a.id && f.learnerId === id);
    // Learners who submitted but are no longer in the class list still appear.
    const extra = subs.filter((s) => s.assignmentId === a.id && !people.some((p) => p.id === s.learnerId))
      .map((s) => ({ id: s.learnerId, name: s.learnerName, className: s.className }));
    const everyone = [...people, ...extra].sort((x, y) => x.name.localeCompare(y.name));
    // Everyone who handed in, in name order; start at the first one still to mark. Learners who did not hand in are listed separately.
    const queue = () => everyone.filter((p) => subFor(p.id));
    const notIn = everyone.filter((p) => !subFor(p.id));
    if (!queue().some((p) => p.id === current)) current = (queue().find((p) => !fbFor(p.id)) ?? queue()[0])?.id ?? '';

    const markPanel = (p: { id: string }) => {
      const f = fbFor(p.id);
      const scoring = rubric
        ? `<div class="rubric">${rubric.map((c, i) => `<div class="rubric-row"><div class="rubric-text">${esc(c.text)} <span class="muted small">(${c.max})</span></div>
            ${scoreRowHTML(`c${i}`, c.max, f?.rubric?.[i] ?? null, c.text)}</div>`).join('')}
            <div class="rubric-total">Total: <b data-total>${f ? f.mark : 0}</b> / ${a.maxMarks}</div></div>`
        : `<label class="field" style="margin:0;max-width:220px"><span>Mark (out of ${a.maxMarks})</span><input type="number" data-mark min="0" max="${a.maxMarks}" step="0.5" value="${f ? f.mark : ''}" /></label>`;
      return `<div class="mark-panel">${scoring}
        <label class="field" style="margin:10px 0 0"><span>Comment for the learner</span><textarea data-comment rows="2">${esc(f?.comment ?? '')}</textarea></label>
        ${quickCommentsHTML(!!rubric)}
        <div class="row" style="margin-top:10px">
          ${mode === 'one' ? `<button class="btn btn-primary" data-save="next" type="button">${f ? 'Update and next' : 'Save and next'}</button><button class="btn" data-save="stay" type="button">Save</button>`
            : `<button class="btn btn-primary" data-save="stay" type="button">${f ? 'Update mark' : 'Save mark'}</button>`}
          <span data-saved class="small"></span></div></div>`;
    };

    const card = (p: { id: string; name: string; className: string }) => {
      const s = subFor(p.id)!;
      const f = fbFor(p.id);
      return `<div class="card" data-learner="${esc(p.id)}">
        <div class="row">${avatarHTML(p.name, approvedPhotoOf(p.id), 32)}<b><a class="learner-link" href="/teacher/learner/${encodeURIComponent(p.id)}">${esc(p.name)}</a></b><span class="muted small">${esc(p.className)}</span><span class="spacer"></span>
          <span class="pill ok">Submitted ${fmtDate(s.submittedAt)}</span>${s.late ? ' <span class="pill" style="background:var(--bad-soft);color:var(--bad)">Late</span>' : ''}${isOutside(a, learnerById(p.id) ?? p) ? ` ${outsidePill(p.className)}` : ''}
          <span class="pill ok marked" ${f ? '' : 'hidden'}>${f ? `Marked ${f.mark} / ${f.maxMarks}` : ''}</span></div>
        ${s.text ? `<div class="model" style="margin-top:10px;white-space:pre-wrap">${richText(s.text)}</div>` : ''}
        ${s.text && looksLikePython(s.text) ? `<div class="row" style="margin-top:6px"><button class="btn btn-sm" data-runtext type="button">${icon('play', 16)} Run the typed answer as Python</button></div><div data-runbox="text"></div>` : ''}
        ${s.files.length ? `<div class="row" style="margin-top:10px">${s.files.map((file, i) => `<button class="btn btn-sm" data-file="${i}" type="button">${icon('file', 18)} ${esc(file.name)}</button>`).join('')}</div>` : ''}
        ${s.files.some(isTextFile) ? `<div class="code-view" data-codeview="${esc(p.id)}"><p class="muted small">Loading the code...</p></div>` : ''}
        ${markPanel(p)}
      </div>`;
    };

    const progressHTML = () => {
      const q = queue(); const done = q.filter((p) => fbFor(p.id)).length;
      return `<div><b>${done} of ${q.length}</b> marked<span class="muted"> · ${notIn.length} not handed in</span></div>
        <div class="progress-bar" aria-hidden="true"><span style="width:${q.length ? Math.round((done / q.length) * 100) : 0}%"></span></div>`;
    };
    const draw = () => {
      closeRunners();
      const q = queue();
      const pos = q.findIndex((p) => p.id === current);
      const cur = q[pos];
      host.innerHTML = `
        <button class="btn btn-sm" data-back type="button">← All assignments</button>
        <div class="page-head" style="margin-top:12px"><h2 style="margin:0">${esc(a.title)}</h2>
          <span class="muted">${audienceCell(a, classes)} · ${esc(dueText(a))} · ${a.maxMarks} marks</span></div>
        <details class="card"><summary><b>Instructions${rubric ? ' and marking scheme' : ''}</b></summary><p style="margin:8px 0 0">${richText(a.instructions) || '-'}</p></details>
        <div class="mark-progress card"><div data-progress>${progressHTML()}</div>
          <div class="row" style="margin-top:8px"><button class="btn btn-sm" data-mode type="button">${mode === 'one' ? 'Show everyone on one page' : 'Mark one at a time'}</button>
            ${rubric ? '<span class="muted small">Tap a score for each line of the marking scheme: the total adds itself.</span>' : ''}</div>
        </div>
        ${!q.length ? '<div class="card"><p style="margin:0">Nobody has handed in yet.</p></div>'
          : mode === 'one' ? `<div class="row mark-nav"><button class="btn btn-sm" data-go="-1" type="button" ${pos <= 0 ? 'disabled' : ''}>← Previous</button>
              <span class="muted">Learner ${pos + 1} of ${q.length}</span>
              <button class="btn btn-sm" data-go="1" type="button" ${pos >= q.length - 1 ? 'disabled' : ''}>Next →</button></div>${card(cur)}`
          : q.map(card).join('')}
        ${notIn.length ? `<details class="card"><summary><b>Not handed in (${notIn.length})</b></summary><p style="margin:8px 0 0">${notIn.map((p) => esc(p.name)).join(', ')}</p></details>` : ''}`;
      loadCode();
    };

    // Code and output files show inline, so the teacher can read them without downloading.
    const loadCode = () => host.querySelectorAll<HTMLElement>('[data-codeview]').forEach(async (box) => {
      const s = subFor(box.dataset.codeview!);
      if (!s) return;
      const parts = await Promise.all(s.files.map(async (f, i) => {
        if (!isTextFile(f)) return '';
        const text = await fetchFileText(f).catch(() => null);
        if (text === null) return `<p class="mark-bad small">Could not open ${esc(f.name)}.</p>`;
        texts.set(`${s.learnerId}:${i}`, text);
        const py = isPythonFile(f);
        return `<div class="row" style="margin-top:8px"><b>${esc(f.name)}</b>${py ? `<button class="btn btn-sm btn-primary" data-runhere="${i}" type="button">${icon('play', 16)} Run here</button>
            <button class="btn btn-sm" data-run="${i}" type="button">Open in Python practice</button>` : ''}</div>
          <pre class="lesson-code ${py ? '' : 'code-out'}"><code>${esc(text)}</code></pre>${py ? `<div data-runbox="${i}"></div>` : ''}`;
      }));
      box.innerHTML = parts.join('');
    });

    const totalOf = (cardEl: HTMLElement) => [...cardEl.querySelectorAll<HTMLElement>('[data-scorerow]')].reduce((s, r) => s + (readScore(r) ?? 0), 0);
    const showTotal = (cardEl: HTMLElement) => { const t = cardEl.querySelector('[data-total]'); if (t) t.textContent = String(totalOf(cardEl)); };
    host.oninput = (e) => { const row = handleScoreInput(e.target as HTMLElement); if (row) showTotal(row.closest<HTMLElement>('[data-learner]')!); };

    host.onclick = async (e) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-back]')) { closeRunners(); host.onclick = listClick; host.oninput = null; renderList(); return; }
      if (t.closest('[data-mode]')) { mode = mode === 'one' ? 'all' : 'one'; try { localStorage.setItem(MODE_KEY, mode); } catch { /* ignore */ } draw(); return; }
      const go = t.closest<HTMLElement>('[data-go]')?.dataset.go;
      if (go) { const q = queue(); const i = q.findIndex((p) => p.id === current) + Number(go); if (q[i]) { current = q[i].id; draw(); window.scrollTo({ top: 0 }); } return; }
      const scored = handleScoreClick(t);
      if (scored) { showTotal(scored.closest<HTMLElement>('[data-learner]')!); return; }
      if (handleQuickComment(t)) return;
      if (t.closest('[data-qcrubric]') && rubric) {
        const cardEl = t.closest<HTMLElement>('[data-learner]')!;
        const scores = [...cardEl.querySelectorAll<HTMLElement>('[data-scorerow]')].map(readScore);
        if (scores.some((x) => x === null)) { (cardEl.querySelector('[data-saved]') as HTMLElement).innerHTML = '<span class="mark-bad">Score every line first.</span>'; return; }
        const box = cardEl.querySelector<HTMLTextAreaElement>('[data-comment]')!;
        box.value = rubricComment(rubric, scores); box.focus();
        return;
      }
      // Run a learner's Python right here, in a copy the teacher can change.
      const hereBtn = t.closest<HTMLElement>('[data-runhere], [data-runtext]');
      if (hereBtn) {
        const card2 = hereBtn.closest<HTMLElement>('[data-learner]')!;
        const s2 = subFor(card2.dataset.learner!)!;
        const which = hereBtn.dataset.runhere ?? 'text';
        const box = card2.querySelector<HTMLElement>(`[data-runbox="${which}"]`)!;
        const id = `${s2.learnerId}:${which}`;
        if (runners.has(id)) { runners.get(id)!(); runners.delete(id); hereBtn.innerHTML = `${icon('play', 16)} ${which === 'text' ? 'Run the typed answer as Python' : 'Run here'}`; return; }
        let code = s2.text; let stdin: string | undefined; let label = `${s2.learnerName}: typed answer`;
        if (which !== 'text') {
          const f = s2.files[Number(which)];
          code = texts.get(id) ?? await fetchFileText(f).catch(() => '');
          label = `${s2.learnerName}: ${f.name}`;
          // Python practice's Hand in saves the learner's inputs at the top of <name>_output.txt.
          const oi = s2.files.findIndex((x) => x.name === f.name.replace(/\.py$/i, '_output.txt'));
          if (oi >= 0) stdin = inputsFromOutput(texts.get(`${s2.learnerId}:${oi}`) ?? '') ?? undefined;
        }
        runners.set(id, mountPyRunner(box, { code, stdin, label }));
        hereBtn.textContent = 'Close the runner';
        return;
      }
      const runBtn = t.closest<HTMLElement>('[data-run]');
      if (runBtn) {
        const card2 = runBtn.closest<HTMLElement>('[data-learner]')!;
        const s2 = subFor(card2.dataset.learner!)!;
        const f = s2.files[Number(runBtn.dataset.run)];
        try {
          const code = await fetchFileText(f);
          localStorage.setItem('wassce.py.load', JSON.stringify({ code, title: `${s2.learnerName}: ${f.name}` }));
          window.open('/python?load=1', '_blank');
        } catch (ex) { toast((ex as Error).message); }
        return;
      }
      const cardEl = t.closest<HTMLElement>('[data-learner]');
      if (!cardEl) return;
      const s = subFor(cardEl.dataset.learner!);
      const fileBtn = t.closest<HTMLElement>('[data-file]');
      if (fileBtn && s) {
        try { await openFile(s.files[Number(fileBtn.dataset.file)]); } catch (ex) { toast((ex as Error).message); }
        return;
      }
      const saveBtn = t.closest<HTMLElement>('[data-save]');
      if (saveBtn && s) {
        const out = cardEl.querySelector('[data-saved]') as HTMLElement;
        let mark: number; let scores: number[] | undefined;
        if (rubric) {
          const got = [...cardEl.querySelectorAll<HTMLElement>('[data-scorerow]')].map(readScore);
          if (got.some((x) => x === null)) { out.innerHTML = '<span class="mark-bad">Tap a score for every line of the marking scheme.</span>'; return; }
          scores = got as number[]; mark = scores.reduce((x, y) => x + y, 0);
        } else {
          mark = Number((cardEl.querySelector('[data-mark]') as HTMLInputElement).value);
          if ((cardEl.querySelector('[data-mark]') as HTMLInputElement).value === '' || !(mark >= 0 && mark <= a.maxMarks)) { out.innerHTML = `<span class="mark-bad">Enter a mark from 0 to ${a.maxMarks}.</span>`; return; }
        }
        const comment = (cardEl.querySelector('[data-comment]') as HTMLTextAreaElement).value.trim();
        const fb: Feedback = { assignmentId: a.id, learnerId: s.learnerId, mark, maxMarks: a.maxMarks, comment, markedAt: Date.now(), ...(scores ? { rubric: scores } : {}) };
        saveBtn.setAttribute('disabled', '');
        try {
          await saveFeedback(fb);
          rememberComment(comment);
          feedback = [...feedback.filter((x) => !(x.assignmentId === a.id && x.learnerId === s.learnerId)), fb];
          // Phone alert for this learner (if they turned alerts on).
          void import('../firebase/push').then((p) => p.sendAlert({ uids: [s.learnerId] }, {
            title: `Marked: ${a.title}`, body: `${mark} / ${a.maxMarks}${fb.comment ? `. ${fb.comment.slice(0, 120)}` : ''}`, url: `/assignments/${a.id}`, tag: `mark-${a.id}`,
          }));
          if (mode === 'one' && saveBtn.dataset.save === 'next') {
            // Next learner still to mark, after this one (then from the start).
            const q = queue();
            const i = q.findIndex((p) => p.id === s.learnerId);
            const next = [...q.slice(i + 1), ...q.slice(0, i)].find((p) => !fbFor(p.id));
            if (next) { current = next.id; draw(); window.scrollTo({ top: 0 }); toast(`Saved: ${s.learnerName}, ${mark} / ${a.maxMarks}.`); }
            else { draw(); toast('All handed-in work is marked. Well done!'); }
            return;
          }
          out.innerHTML = '<span class="mark-ok">Saved ✓ The learner can now see it.</span>';
          saveBtn.removeAttribute('disabled');
          const pill = cardEl.querySelector<HTMLElement>('.pill.marked'); if (pill) { pill.hidden = false; pill.textContent = `Marked ${mark} / ${a.maxMarks}`; }
          const prog = host.querySelector('[data-progress]'); if (prog) prog.innerHTML = progressHTML();
        } catch {
          saveBtn.removeAttribute('disabled');
          out.innerHTML = '<span class="mark-bad">Could not save. Check your connection.</span>';
        }
      }
    };
    draw();
  };

  /* ---------- Group work: one card per group, one group mark, adjustments per learner ---------- */
  const renderGroupMarking = async (a: Assignment) => {
    closeRunners();
    host.innerHTML = '<p class="muted">Loading the groups...</p>';
    const g = await import('../firebase/groups');
    const { mountGroupSpace } = await import('./groupSpace');
    const [set, works0, gallery0] = await Promise.all([g.getGroupSet(a.groupSetId!).catch(() => null), g.groupWorkFor(a.id).catch(() => []), g.galleryForTeacher(a.id).catch(() => [])]);
    let works = works0; let gallery = gallery0;
    const reloadShare = async () => { [works, gallery] = await Promise.all([g.groupWorkFor(a.id).catch(() => works), g.galleryForTeacher(a.id).catch(() => gallery)]); };
    if (!set) { host.innerHTML = '<button class="btn btn-sm" data-back type="button">← All assignments</button><p class="mark-bad">The groups for this assignment were deleted. Edit the assignment and choose groups again, or make it individual work.</p>'; host.onclick = (e) => { if ((e.target as HTMLElement).closest('[data-back]')) { host.onclick = listClick; renderList(); } }; return; }
    const rubric = parseRubric(a.instructions, a.maxMarks);
    const gids = Object.keys(set.groups).sort((x, y) => set.groups[x].name.localeCompare(set.groups[y].name, undefined, { numeric: true }));
    const subOf = (gid: string) => set.groups[gid].members.map((uid) => subs.find((s) => s.assignmentId === a.id && s.learnerId === uid)).filter((s): s is Submission => !!s)
      .sort((x, y) => y.submittedAt - x.submittedAt)[0];
    const fbOf = (uid: string) => feedback.find((f) => f.assignmentId === a.id && f.learnerId === uid);
    const marked = (gid: string) => set.groups[gid].members.every((uid) => fbOf(uid));
    let current = gids.find((gid) => subOf(gid) && !marked(gid)) ?? gids[0];
    const stops: (() => void)[] = [];
    const stopAll = () => { stops.splice(0).forEach((f) => f()); };

    const card = (gid: string) => {
      const grp = set.groups[gid];
      const s = subOf(gid);
      const any = fbOf(grp.members[0]);
      const groupMark = any?.groupMark ?? any?.mark;
      const scoring = rubric
        ? `<div class="rubric">${rubric.map((c, i) => `<div class="rubric-row"><div class="rubric-text">${esc(c.text)} <span class="muted small">(${c.max})</span></div>${scoreRowHTML(`c${i}`, c.max, any?.rubric?.[i] ?? null, c.text)}</div>`).join('')}
            <div class="rubric-total">Group mark: <b data-total>${groupMark ?? 0}</b> / ${a.maxMarks}</div></div>`
        : `<label class="field" style="margin:0;max-width:220px"><span>Group mark (out of ${a.maxMarks})</span><input type="number" data-mark min="0" max="${a.maxMarks}" step="0.5" value="${groupMark ?? ''}" /></label>`;
      return `<div class="card" data-group="${esc(gid)}" data-learner="${esc(s?.learnerId ?? grp.members[0] ?? '')}">
        <div class="row"><b style="font-size:1.1rem">${esc(grp.name)}</b><span class="muted small">${grp.members.length} learners</span><span class="spacer"></span>
          ${s ? `<span class="pill ok">Handed in${s.submittedByName ? ` by ${esc(s.submittedByName.split(' ')[0])}` : ''}, ${fmtDate(s.submittedAt)}</span>${s.late ? ' <span class="pill" style="background:var(--bad-soft);color:var(--bad)">Late</span>' : ''}` : '<span class="pill">Not handed in</span>'}
          ${marked(gid) ? '<span class="pill ok">Marked</span>' : ''}</div>
        <div class="group-members">${grp.members.map((uid) => `<span class="group-member">${avatarHTML(grp.names[uid] ?? '?', approvedPhotoOf(uid), 26)}<a class="learner-link" href="/teacher/learner/${encodeURIComponent(uid)}">${esc(grp.names[uid] ?? '')}</a></span>`).join('')}</div>
        ${s?.text ? `<div class="model" style="margin-top:10px;white-space:pre-wrap">${richText(s.text)}</div>` : ''}
        ${s?.files.length ? `<div class="row" style="margin-top:10px">${s.files.map((file, i) => `<button class="btn btn-sm" data-file="${i}" type="button">${icon('file', 18)} ${esc(file.name)}</button>`).join('')}</div>` : ''}
        ${s?.files.some(isTextFile) ? `<div class="code-view" data-codeview="${esc(s.learnerId)}"><p class="muted small">Loading the code...</p></div>` : ''}
        <details class="group-space-wrap" style="margin-top:10px"><summary><b>Group notes, tasks and messages</b></summary><div data-gspace></div></details>
        ${shareHTML(gid)}
        ${s ? `<div class="mark-panel">${scoring}
          <details style="margin-top:10px" ${grp.members.some((uid) => fbOf(uid)?.adjust) ? 'open' : ''}><summary><b>Adjust a learner's mark</b> <span class="muted small">(optional: for someone who did more or less)</span></summary>
            <div class="table-wrap"><table class="data adjust-table" data-nocards><tbody>${grp.members.map((uid) => `<tr data-member="${esc(uid)}"><td class="left">${esc(grp.names[uid] ?? '')}</td>
              <td><input type="number" data-adjust step="0.5" min="-${a.maxMarks}" max="${a.maxMarks}" value="${fbOf(uid)?.adjust ?? 0}" aria-label="Adjustment for ${esc(grp.names[uid] ?? '')}" /></td>
              <td class="left"><input data-adjnote maxlength="200" placeholder="Note for this learner only" value="${esc(fbOf(uid)?.adjustNote ?? '')}" /></td></tr>`).join('')}</tbody></table></div></details>
          <label class="field" style="margin:10px 0 0"><span>Comment for the group</span><textarea data-comment rows="2">${esc(any?.comment ?? '')}</textarea></label>
          ${quickCommentsHTML(!!rubric)}
          <div class="row" style="margin-top:10px"><button class="btn btn-primary" data-gsave="next" type="button">${marked(gid) ? 'Update and next' : 'Save and next'}</button>
            <button class="btn" data-gsave="stay" type="button">Save</button><span data-saved class="small"></span></div></div>` : ''}
      </div>`;
    };

    /** Class gallery: the group's request to share, and the teacher's decision. */
    const shareHTML = (gid: string) => {
      const w = works.find((x) => x.groupId === gid);
      const entry = gallery.find((x) => x.groupId === gid);
      const who = w?.share?.by && w.share.by !== 'teacher' ? (w.names[w.share.by] ?? '').split(' ')[0] : '';
      const opens = entry?.visibleFrom ? (entry.visibleFrom > Date.now() ? `classmates see it from ${fmtDate(entry.visibleFrom)}` : 'classmates can see it now') : 'classmates see it once you mark it';
      if (entry) return `<div class="share-row"><span class="pill ok">In the class gallery</span> <span class="muted small">${opens}</span><button class="btn btn-sm" data-unshare type="button">Remove from the gallery</button></div>`;
      if (w?.share?.status === 'requested') return `<div class="share-row share-ask"><b>${esc(who || 'The group')} asked to share this with the class.</b>
        <button class="btn btn-sm btn-primary" data-approve type="button">Approve for the gallery</button><button class="btn btn-sm" data-decline type="button">Decline</button></div>`;
      if (w?.share?.status === 'declined') return '<div class="share-row"><span class="muted small">You declined sharing this in the gallery. The group can ask again.</span></div>';
      return '';
    };

    const draw = () => {
      stopAll(); closeRunners();
      const handed = gids.filter((gid) => subOf(gid));
      const asks = gids.filter((gid) => works.find((x) => x.groupId === gid)?.share?.status === 'requested').length;
      const done = handed.filter(marked).length;
      const pos = gids.indexOf(current);
      host.innerHTML = `
        <button class="btn btn-sm" data-back type="button">← All assignments</button>
        <div class="page-head" style="margin-top:12px"><h2 style="margin:0">${esc(a.title)}</h2>
          <span class="muted"><span class="pill accent">Group work</span> ${esc(set.name)} · ${esc(dueText(a))} · ${a.maxMarks} marks</span></div>
        <details class="card"><summary><b>Instructions${rubric ? ' and marking scheme' : ''}</b></summary><p style="margin:8px 0 0">${richText(a.instructions) || '-'}</p></details>
        <div class="mark-progress card"><div><b>${done} of ${handed.length}</b> groups marked<span class="muted"> · ${gids.length - handed.length} not handed in</span></div>
          <div class="progress-bar" aria-hidden="true"><span style="width:${handed.length ? Math.round((done / handed.length) * 100) : 0}%"></span></div>
          <p class="muted small" style="margin:8px 0 0">One mark for the group goes to every member. Use "Adjust a learner's mark" to give someone more or fewer marks, with a note only they see.</p>
          ${asks ? `<p style="margin:8px 0 0"><span class="pill accent">${asks} share request${asks === 1 ? '' : 's'}</span> groups asking to put their work in the class gallery.</p>` : ''}</div>
        <div class="row mark-nav"><button class="btn btn-sm" data-go="-1" type="button" ${pos <= 0 ? 'disabled' : ''}>← Previous</button>
          <span class="muted">Group ${pos + 1} of ${gids.length}</span>
          <button class="btn btn-sm" data-go="1" type="button" ${pos >= gids.length - 1 ? 'disabled' : ''}>Next →</button></div>
        ${card(current)}`;
      // Code files show inline, as for individual work.
      host.querySelectorAll<HTMLElement>('[data-codeview]').forEach(async (box) => {
        const s = subs.find((x) => x.assignmentId === a.id && x.learnerId === box.dataset.codeview);
        if (!s) return;
        const parts = await Promise.all(s.files.map(async (f) => (isTextFile(f) ? `<div class="row" style="margin-top:8px"><b>${esc(f.name)}</b></div><pre class="lesson-code"><code>${esc(await fetchFileText(f).catch(() => 'Could not open this file.'))}</code></pre>` : '')));
        box.innerHTML = parts.join('');
      });
    };

    const totalOf = (cardEl: HTMLElement) => [...cardEl.querySelectorAll<HTMLElement>('[data-scorerow]')].reduce((t, r) => t + (readScore(r) ?? 0), 0);
    host.oninput = (e) => { const row = handleScoreInput(e.target as HTMLElement); if (row) { const c = row.closest<HTMLElement>('[data-group]')!; const tt = c.querySelector('[data-total]'); if (tt) tt.textContent = String(totalOf(c)); } };
    host.onclick = async (e) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-back]')) { stopAll(); host.onclick = listClick; host.oninput = null; renderList(); return; }
      const go = t.closest<HTMLElement>('[data-go]')?.dataset.go;
      if (go) { const i = gids.indexOf(current) + Number(go); if (gids[i]) { current = gids[i]; draw(); window.scrollTo({ top: 0 }); } return; }
      const scored = handleScoreClick(t);
      if (scored) { const c = scored.closest<HTMLElement>('[data-group]')!; const tt = c.querySelector('[data-total]'); if (tt) tt.textContent = String(totalOf(c)); return; }
      if (handleQuickComment(t)) return;
      const cardEl = t.closest<HTMLElement>('[data-group]');
      if (!cardEl) return;
      const gid = cardEl.dataset.group!;
      const grp = set.groups[gid];
      const s = subOf(gid);
      if (t.closest('summary') && t.closest('.group-space-wrap')) {
        const box = cardEl.querySelector('[data-gspace]') as HTMLElement;
        if (!box.childElementCount) {
          const w = works.find((x) => x.groupId === gid);
          if (w) stops.push(mountGroupSpace(box, w, null, { teacher: true }));
          else box.innerHTML = '<p class="muted">This group has not opened its group space yet.</p>';
        }
        return;
      }
      if (t.closest('[data-qcrubric]') && rubric) {
        const scores = [...cardEl.querySelectorAll<HTMLElement>('[data-scorerow]')].map(readScore);
        if (scores.some((x) => x === null)) { (cardEl.querySelector('[data-saved]') as HTMLElement).innerHTML = '<span class="mark-bad">Score every line first.</span>'; return; }
        (cardEl.querySelector('[data-comment]') as HTMLTextAreaElement).value = rubricComment(rubric, scores);
        return;
      }
      const fileBtn = t.closest<HTMLElement>('[data-file]');
      if (fileBtn && s) { try { await openFile(s.files[Number(fileBtn.dataset.file)]); } catch (ex) { toast((ex as Error).message); } return; }
      if (t.closest('[data-approve]') && s) {
        try { await g.approveShare(a, set, gid, s, marked(gid)); await reloadShare(); draw(); toast(`${grp.name}'s work is in the class gallery.`); }
        catch { toast('Could not approve. Check your connection, and that the latest rules are published.'); }
        return;
      }
      if (t.closest('[data-decline]') || t.closest('[data-unshare]')) {
        const removing = !!t.closest('[data-unshare]');
        if (removing && !(await confirmDialog(`Remove ${grp.name}'s work from the class gallery?`, 'Remove'))) return;
        try { await g.declineShare(a, gid); await reloadShare(); draw(); toast(removing ? 'Removed from the gallery.' : 'Declined. The group can improve it and ask again.'); }
        catch { toast('Could not save. Check your connection.'); }
        return;
      }
      const saveBtn = t.closest<HTMLElement>('[data-gsave]');
      if (!saveBtn || !s) return;
      const out = cardEl.querySelector('[data-saved]') as HTMLElement;
      let groupMark: number; let scores: number[] | undefined;
      if (rubric) {
        const got = [...cardEl.querySelectorAll<HTMLElement>('[data-scorerow]')].map(readScore);
        if (got.some((x) => x === null)) { out.innerHTML = '<span class="mark-bad">Tap a score for every line of the marking scheme.</span>'; return; }
        scores = got as number[]; groupMark = scores.reduce((x, y) => x + y, 0);
      } else {
        const v = (cardEl.querySelector('[data-mark]') as HTMLInputElement).value;
        groupMark = Number(v);
        if (v === '' || !(groupMark >= 0 && groupMark <= a.maxMarks)) { out.innerHTML = `<span class="mark-bad">Enter a group mark from 0 to ${a.maxMarks}.</span>`; return; }
      }
      const comment = (cardEl.querySelector('[data-comment]') as HTMLTextAreaElement).value.trim();
      const fbs: Feedback[] = grp.members.map((uid) => {
        const row = cardEl.querySelector<HTMLElement>(`[data-member="${CSS.escape(uid)}"]`);
        const adjust = Number((row?.querySelector('[data-adjust]') as HTMLInputElement | null)?.value || 0) || 0;
        const adjustNote = ((row?.querySelector('[data-adjnote]') as HTMLInputElement | null)?.value ?? '').trim();
        const mark = Math.min(a.maxMarks, Math.max(0, groupMark + adjust));
        return { assignmentId: a.id, learnerId: uid, mark, maxMarks: a.maxMarks, comment, markedAt: Date.now(), groupMark, ...(adjust ? { adjust } : {}), ...(adjustNote ? { adjustNote } : {}), ...(scores ? { rubric: scores } : {}) };
      });
      saveBtn.setAttribute('disabled', '');
      try {
        await Promise.all(fbs.map((f) => saveFeedback(f)));
        // Its gallery copy (if shared) shows the marked version, and opens to the class now if it was waiting for the mark.
        void g.refreshGallery(a, gid, s).then(reloadShare).catch(() => {});
        rememberComment(comment);
        feedback = [...feedback.filter((x) => !(x.assignmentId === a.id && grp.members.includes(x.learnerId))), ...fbs];
        void import('../firebase/push').then((p) => p.sendAlert({ uids: grp.members }, { title: `Marked: ${a.title}`, body: `Group mark ${groupMark} / ${a.maxMarks}`, url: `/assignments/${a.id}`, tag: `mark-${a.id}` }));
        if (saveBtn.dataset.gsave === 'next') {
          const i = gids.indexOf(gid);
          const next = [...gids.slice(i + 1), ...gids.slice(0, i)].find((x) => subOf(x) && !marked(x));
          if (next) { current = next; draw(); window.scrollTo({ top: 0 }); toast(`Saved: ${grp.name}, ${groupMark} / ${a.maxMarks}.`); }
          else { draw(); toast('Every group that handed in is marked. Well done!'); }
          return;
        }
        draw(); toast(`Saved: ${grp.name}. Every member can now see the mark.`);
      } catch { saveBtn.removeAttribute('disabled'); out.innerHTML = '<span class="mark-bad">Could not save. Check your connection.</span>'; }
    };
    draw();
  };

  const listClick = (e: MouseEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-new]')) return renderForm();
    if (t.closest('[data-ready]')) {
      mountReadyPicker(host.querySelector('[data-readybox]') as HTMLElement, 'Ready-made assignments',
        READY_ASSIGNMENTS.map((r) => ({ key: r.key, title: r.title, when: r.when, year: r.year, unitId: r.unitId, added: assignments.some((x) => x.title === r.title) })));
      return;
    }
    const rk = t.closest<HTMLElement>('[data-addready]')?.dataset.addready;
    if (rk) {
      const r = READY_ASSIGNMENTS.find((x) => x.key === rk)!;
      (t.closest('[data-addready]') as HTMLButtonElement).disabled = true;
      void (async () => {
        try {
          const id = await saveAssignment({
            title: r.title, instructions: r.instructions, classIds: [yearToken(r.year)], ...legacyClassFields([yearToken(r.year)], classes), ...readyPlacement(r, lessons, READY_LESSONS.find((x) => x.key === r.lessonKey)?.title), dueAt: null, maxMarks: r.maxMarks,
            allowText: r.allowText, allowFiles: r.allowFiles, portfolioSection: r.portfolioSection, published: false,
          });
          toast(`Added as a draft for all of STEM ${r.year}. Choose the class, add a due date, then publish.`);
          await load();
          renderForm(assignments.find((x) => x.id === id));
        } catch (ex) {
          console.error(ex);
          toast('Could not add the assignment. Check your connection and that the latest rules are published.');
          renderList();
        }
      })();
      return;
    }
    const edit = t.closest<HTMLElement>('[data-edit]')?.dataset.edit;
    if (edit) return renderForm(assignments.find((x) => x.id === edit));
    const open = t.closest<HTMLElement>('[data-open]')?.dataset.open;
    if (open) {
      // Fetch fresh: learners may have submitted since the list was opened.
      forgetShared();
      host.innerHTML = '<p class="muted">Loading submissions...</p>';
      void load().then(() => { const a = assignments.find((x) => x.id === open)!; return a.groupSetId ? renderGroupMarking(a) : renderMarking(a); });
    }
  };

  try {
    await load();
  } catch (ex) {
    console.error(ex);
    host.innerHTML = feedbackHTML('bad', 'Could not load assignments.', '<p>Check your internet connection, and that the latest security rules are published in Firebase.</p>');
    return;
  }
  host.onclick = listClick;
  renderList();
}
