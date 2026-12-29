/**
 * Teacher page, Records: the markbook. Pick a class; every learner against every test, assignment and
 * paper assessment set for it, with totals, a spreadsheet download, and marks typed in for work done on paper.
 * Teacher only. Reads: the shared teacher lists (already used by other sections), the paper records,
 * and the questions and key of tests that still have unreleased answers in this class (two each, kept in memory).
 */
import { esc } from '../lib/dom';
import { confirmDialog, downloadText, toast } from '../lib/ui';
import { learnerClassId, type ClassInfo } from '../lib/audience';
import { buildRecords, cellText, recordsCsvRows, PAPER_TYPES, type PaperRecord, type RecordCell } from '../lib/records';

const CLASS_KEY = 'wassce.records.class';
const autoCache = new Map<string, { short: boolean; score: (r: Record<string, unknown>) => number }>();

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const toDateInput = (ms: number) => { const d = new Date(ms); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };

export async function mountTeacherRecords(host: HTMLElement) {
  host.innerHTML = '<h2>Assessment records</h2><p class="muted">Loading...</p>';
  const [asg, tst, cls, rec] = await Promise.all([
    import('../firebase/assignments'), import('../firebase/assessments'), import('../firebase/classes'), import('../firebase/records'),
  ]);
  let data: {
    classes: ClassInfo[]; learners: Awaited<ReturnType<typeof asg.listLearners>>; tests: Awaited<ReturnType<typeof tst.listAssessments>>;
    assignments: Awaited<ReturnType<typeof asg.listAssignments>>; paper: PaperRecord[];
    work: Awaited<ReturnType<typeof asg.allSubmissions>>; attempts: Awaited<ReturnType<typeof tst.allAttempts>>;
  };
  /** Paper marks could not be read: usually the Firestore rules with paperRecords are not published yet. */
  let paperBlocked = false;
  const load = async () => {
    const [classes, learners, tests, assignments, paper, work, attempts] = await Promise.all([
      cls.listClasses(), asg.listLearners(), tst.listAssessments(), asg.listAssignments(),
      rec.listPaper().then((x) => { paperBlocked = false; return x; }).catch((e) => { console.warn('Paper records', e); paperBlocked = true; return [] as PaperRecord[]; }),
      asg.allSubmissions(), tst.allAttempts(),
    ]);
    data = { classes: classes.filter((c) => !c.retired), learners, tests, assignments, paper, work, attempts };
  };
  try { await load(); } catch (e) {
    console.error(e);
    const why = String((e as { code?: string; message?: string })?.code ?? (e as Error)?.message ?? '');
    host.innerHTML = `<h2>Assessment records</h2><p class="mark-bad">Could not load. Check your internet connection and open Records again.</p>${why ? `<p class="muted small">Details: ${esc(why)}</p>` : ''}`;
    return;
  }
  if (!data!.classes.length) {
    host.innerHTML = '<h2>Assessment records</h2><div class="card"><p style="margin:0">Add your classes first (Classes section). Records are kept class by class.</p></div>';
    return;
  }
  let classId = (() => { try { return sessionStorage.getItem(CLASS_KEY) ?? ''; } catch { return ''; } })();
  if (!data!.classes.some((c) => c.id === classId)) classId = data!.classes[0].id;

  /** Auto-marked scores of submitted tests that are not released yet (this class only). */
  const autoScores = async (c: ClassInfo) => {
    const inClass = new Set(data.learners.filter((l) => learnerClassId(l) === c.id || (c.aliases ?? []).includes(learnerClassId(l))).map((l) => l.id));
    const released = new Set(data.attempts.results.map((r) => `${r.assessmentId}/${r.learnerId}`));
    const open = data.attempts.attempts.filter((a) => inClass.has(a.learnerId) && !released.has(`${a.assessmentId}/${a.learnerId}`));
    const ids = [...new Set(open.map((a) => a.assessmentId))].filter((id) => data.tests.some((t) => t.id === id));
    await Promise.all(ids.filter((id) => !autoCache.has(id)).map(async (id) => {
      const [qs, key] = await Promise.all([tst.getQuestions(id), tst.getKey(id)]);
      if (!key) return;
      autoCache.set(id, {
        short: qs.some((q) => q.type === 'short'),
        score: (r) => qs.reduce((s, q) => s + (tst.autoScore(q, key[q.id], (r[q.id] ?? null) as never) ?? 0), 0),
      });
    }));
    const auto: Record<string, number> = {};
    for (const a of open) { const f = autoCache.get(a.assessmentId); if (f) auto[`${a.assessmentId}/${a.learnerId}`] = f.score(a.responses); }
    return { auto, autoComplete: ids.filter((id) => autoCache.get(id) && !autoCache.get(id)!.short) };
  };

  const cellHTML = (cell: RecordCell, max: number) => {
    if (cell.state === 'mark') {
      const pct = max ? cell.mark / max : 0;
      return `<td class="rec-cell ${pct < 0.4 ? 'low' : pct >= 0.75 ? 'high' : ''}">${esc(cellText(cell))}</td>`;
    }
    if (cell.state === 'missing') return '<td class="rec-cell missing" title="Nothing from this learner">-</td>';
    return `<td class="rec-cell note">${esc(cellText(cell))}</td>`;
  };

  const drawGrid = async () => {
    const c = data.classes.find((x) => x.id === classId)!;
    host.innerHTML = `<h2>Assessment records</h2><p class="muted">Loading ${esc(c.name)}...</p>`;
    const { auto, autoComplete } = await autoScores(c).catch(() => ({ auto: {}, autoComplete: [] as string[] }));
    const g = buildRecords({
      cls: c, learners: data.learners, tests: data.tests, assignments: data.assignments, paper: data.paper,
      attempts: data.attempts.attempts, results: data.attempts.results, subs: data.work.subs, feedback: data.work.feedback, auto, autoComplete,
    });
    const scored = g.rows.filter((r) => r.percent !== null);
    const avg = scored.length ? Math.round((scored.reduce((s, r) => s + r.percent!, 0) / scored.length) * 10) / 10 : null;
    const toMark = g.rows.reduce((n, r) => n + r.cells.filter((x) => x.state === 'pending' || x.state === 'submitted').length, 0);
    host.innerHTML = `
      <div class="page-head"><h2 style="margin:0">Assessment records</h2>
        <span class="row" style="gap:8px"><button class="btn btn-primary btn-sm" type="button" data-addpaper>Add paper marks</button>
        <button class="btn btn-sm" type="button" data-csv ${g.rows.length && g.columns.length ? '' : 'disabled'}>Download spreadsheet</button></span></div>
      <div class="row" style="margin:10px 0;align-items:flex-end">
        <label class="field" style="margin:0"><span class="small">Class</span><select data-class>
          ${[1, 2, 3].map((y) => `<optgroup label="STEM ${y}">${data.classes.filter((x) => x.year === y).map((x) => `<option value="${esc(x.id)}" ${x.id === c.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}
        </select></label>
      </div>
      ${paperBlocked ? '<div class="card" style="margin-bottom:12px"><p class="mark-bad" style="margin:0"><b>Paper marks are switched off.</b> Publish the latest Firestore rules (Firebase, Firestore Database, Rules, Publish), then open Records again. Tests and assignments below are complete.</p></div>' : ''}
      <div class="stats" style="margin-bottom:12px">
        <div class="stat">Learners<b>${g.rows.length}</b></div>
        <div class="stat">Assessments<b>${g.columns.length}</b></div>
        <div class="stat">Class average<b>${avg === null ? '-' : `${avg}%`}</b></div>
        <div class="stat">Waiting for a mark<b>${toMark}</b></div>
      </div>
      ${!g.columns.length ? '<div class="card"><p style="margin:0">No assessments for this class yet. Tests and assignments you publish for it appear here, and you can add marks for paper work with <b>Add paper marks</b>.</p></div>'
        : !g.rows.length ? '<div class="card"><p style="margin:0">No learners in this class yet.</p></div>'
        : `<p class="muted small" style="margin:0 0 8px">Marks out of the number under each title. <b>-</b> nothing handed in, <b>To mark</b> waiting for you (a test shows its auto-marked part). Tap a paper assessment's title to change its marks.</p>
        <div class="table-wrap rec-wrap"><table class="data rec-table">
          <thead><tr><th class="left rec-name">Learner</th>${g.columns.map((col) => `<th class="rec-head">
            ${col.kind === 'paper' ? `<button type="button" class="linkish" data-editpaper="${esc(col.id)}">${esc(col.title)}</button>` : `<a href="${col.href}">${esc(col.title)}</a>`}
            <span class="rec-sub">${esc(col.type)} · ${esc(day(col.date))}</span> <span class="rec-sub">out of ${col.max}</span></th>`).join('')}
            <th>Total</th><th>%</th><th>Missing</th></tr></thead>
          <tbody>${g.rows.map((r) => `<tr><td class="left rec-name"><a href="/teacher/learner/${encodeURIComponent(r.id)}">${esc(r.name)}</a></td>
            ${r.cells.map((cell, i) => cellHTML(cell, g.columns[i].max)).join('')}
            <td>${r.outOf ? `${Math.round(r.got * 10) / 10} / ${r.outOf}` : '-'}</td><td><b>${r.percent === null ? '-' : `${r.percent}%`}</b></td>
            <td class="${r.missing ? 'rec-missing' : ''}">${r.missing || ''}</td></tr>`).join('')}</tbody>
        </table></div>`}`;
    host.querySelector<HTMLSelectElement>('[data-class]')!.addEventListener('change', (e) => {
      classId = (e.target as HTMLSelectElement).value;
      try { sessionStorage.setItem(CLASS_KEY, classId); } catch { /* ignore */ }
      void drawGrid();
    });
    host.querySelector('[data-csv]')?.addEventListener('click', () => {
      const rows = recordsCsvRows(c, g);
      downloadText(`records-${c.name.replace(/[^A-Za-z0-9]+/g, '-')}-${new Date().toISOString().slice(0, 10)}.csv`, rows.map((r) => r.map(csvCell).join(',')).join('\r\n'));
    });
    host.querySelector('[data-addpaper]')!.addEventListener('click', () => (paperBlocked ? toast('Publish the latest Firestore rules first, then open Records again.', 4000) : drawPaper(null)));
    host.querySelectorAll<HTMLElement>('[data-editpaper]').forEach((b) => b.addEventListener('click', () => drawPaper(data.paper.find((p) => p.id === b.dataset.editpaper) ?? null)));
  };

  /** Add or change a paper assessment: details, then a mark (or Absent) for each learner in the class. */
  const drawPaper = (p: PaperRecord | null) => {
    const c = data.classes.find((x) => x.id === (p?.classIds.find((id) => data.classes.some((k) => k.id === id)) ?? classId))!;
    const people = data.learners.filter((l) => learnerClassId(l) === c.id || (c.aliases ?? []).includes(learnerClassId(l))).sort((a, b) => a.name.localeCompare(b.name));
    host.innerHTML = `
      <button class="btn btn-sm" type="button" data-back>← Records</button>
      <h2 style="margin:12px 0 4px">${p ? 'Change paper marks' : 'Add paper marks'}</h2>
      <p class="muted" style="margin:0 0 12px">For work done off the site: a class test on paper, a practical, an exam. Only you can see these marks.</p>
      <form class="card" data-paper>
        <div class="grid-2">
          <label class="field"><span>Title</span><input name="title" required maxlength="120" value="${esc(p?.title ?? '')}" placeholder="e.g. Class test 2: sensors" /></label>
          <label class="field"><span>Type</span><select name="type">${PAPER_TYPES.map((t) => `<option ${p?.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <label class="field"><span>Class</span><select name="cls">${data.classes.map((x) => `<option value="${esc(x.id)}" ${x.id === c.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
          <label class="field"><span>Date</span><input name="date" type="date" required value="${toDateInput(p?.date ?? Date.now())}" /></label>
          <label class="field"><span>Total marks</span><input name="max" type="number" min="1" max="1000" step="0.5" required value="${p?.maxMarks ?? ''}" /></label>
          <label class="field"><span>Note (optional)</span><input name="note" maxlength="300" value="${esc(p?.note ?? '')}" /></label>
        </div>
        <h3 style="margin:16px 0 8px">Marks (${people.length} learner${people.length === 1 ? '' : 's'} in ${esc(c.name)})</h3>
        ${people.length ? `<div class="table-wrap"><table class="data"><thead><tr><th class="left">Learner</th><th>Mark</th><th>Absent</th></tr></thead><tbody>
          ${people.map((l) => `<tr><td class="left">${esc(l.name)}</td>
            <td><input class="rec-input" type="number" inputmode="decimal" min="0" step="0.5" data-mark="${esc(l.id)}" value="${typeof p?.marks[l.id] === 'number' ? p.marks[l.id] : ''}" aria-label="Mark for ${esc(l.name)}" /></td>
            <td><input type="checkbox" data-absent="${esc(l.id)}" ${p?.absent.includes(l.id) ? 'checked' : ''} aria-label="${esc(l.name)} was absent" /></td></tr>`).join('')}
        </tbody></table></div>` : '<p class="muted">No learners in this class yet.</p>'}
        <p class="small muted">Leave a mark blank if you have not marked that learner yet.</p>
        <div data-err></div>
        <div class="row" style="margin-top:12px"><button class="btn btn-primary" type="submit">Save marks</button>
          ${p ? '<button class="btn btn-danger" type="button" data-del>Delete this assessment</button>' : ''}</div>
      </form>`;
    const form = host.querySelector<HTMLFormElement>('[data-paper]')!;
    host.querySelector('[data-back]')!.addEventListener('click', () => void drawGrid());
    // Changing the class re-draws the list of learners (marks typed so far are kept only for the same class).
    form.querySelector<HTMLSelectElement>('[name=cls]')!.addEventListener('change', (e) => {
      const next = (e.target as HTMLSelectElement).value;
      const fd = new FormData(form);
      classId = next;
      drawPaper({
        id: p?.id ?? '', title: String(fd.get('title') ?? ''), type: String(fd.get('type') ?? 'Other'), classIds: [next], maxMarks: Number(fd.get('max')) || 0,
        date: Date.parse(String(fd.get('date'))) || Date.now(), marks: {}, absent: [], note: String(fd.get('note') ?? ''), createdAt: p?.createdAt ?? 0,
      });
      if (!p?.id) host.querySelector('[data-del]')?.remove();
    });
    form.querySelectorAll<HTMLInputElement>('[data-absent]').forEach((cb) => cb.addEventListener('change', () => {
      const m = form.querySelector<HTMLInputElement>(`[data-mark="${CSS.escape(cb.dataset.absent!)}"]`);
      if (m && cb.checked) m.value = '';
    }));
    host.querySelector('[data-del]')?.addEventListener('click', async () => {
      if (!p?.id || !(await confirmDialog(`Delete "${p.title}" and all its marks?`, 'Delete', true))) return;
      await rec.deletePaper(p.id);
      data.paper = data.paper.filter((x) => x.id !== p.id);
      toast('Deleted.');
      void drawGrid();
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const err = (m: string) => { (form.querySelector('[data-err]') as HTMLElement).innerHTML = `<p class="mark-bad">${esc(m)}</p>`; };
      const max = Number(fd.get('max'));
      if (!(max > 0)) return err('Enter the total marks.');
      const marks: Record<string, number> = {}; const absent: string[] = [];
      for (const l of people) {
        const v = form.querySelector<HTMLInputElement>(`[data-mark="${CSS.escape(l.id)}"]`)?.value.trim() ?? '';
        if (form.querySelector<HTMLInputElement>(`[data-absent="${CSS.escape(l.id)}"]`)?.checked) { absent.push(l.id); continue; }
        if (v === '') continue;
        const n = Number(v);
        if (!Number.isFinite(n) || n < 0 || n > max) return err(`${l.name}: the mark must be between 0 and ${max}.`);
        marks[l.id] = n;
      }
      const btn = form.querySelector<HTMLButtonElement>('[type=submit]')!; btn.disabled = true;
      try {
        const cid = String(fd.get('cls'));
        const rec1 = {
          ...(p?.id ? { id: p.id, createdAt: p.createdAt } : {}), title: String(fd.get('title')).trim(), type: String(fd.get('type')),
          classIds: [cid], maxMarks: max, date: Date.parse(`${fd.get('date')}T12:00:00`) || Date.now(), marks, absent, note: String(fd.get('note') ?? '').trim(),
        };
        const id = await rec.savePaper(rec1);
        data.paper = [...data.paper.filter((x) => x.id !== id), { ...rec1, id, createdAt: p?.createdAt || Date.now() }];
        classId = cid;
        try { sessionStorage.setItem(CLASS_KEY, classId); } catch { /* ignore */ }
        toast(`Saved: ${Object.keys(marks).length} mark${Object.keys(marks).length === 1 ? '' : 's'}${absent.length ? `, ${absent.length} absent` : ''}.`);
        void drawGrid();
      } catch (ex) {
        console.error(ex); btn.disabled = false;
        err('Could not save. Check your internet connection and try again.');
      }
    });
  };

  await drawGrid();
}
