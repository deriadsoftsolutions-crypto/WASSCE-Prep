/**
 * Teacher page, Classes: add learners from a class list (a PDF, a text or CSV file, or pasted names).
 * The names are read on this device; the teacher checks the list, then accounts are made with a PIN each,
 * and the PIN slips are printed. Learners already on the site are left out.
 */
import { esc } from '../lib/dom';
import { downloadText, toast } from '../lib/ui';
import { namesFromText, sameName, surnameLast } from '../lib/classList';
import type { LearnerInfo } from '../firebase/assignments';
import type { SchoolClass } from '../firebase/classes';

/** The text of a PDF, line by line (pieces on the same line joined left to right). */
async function pdfText(file: File): Promise<string> {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const lines: string[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const content = await (await pdf.getPage(p)).getTextContent();
    const rows = new Map<number, { x: number; s: string }[]>();
    for (const it of content.items as { str: string; transform: number[] }[]) {
      if (!it.str?.trim()) continue;
      const y = Math.round(it.transform[5] / 3) * 3; // same line within 3 points
      (rows.get(y) ?? rows.set(y, []).get(y)!).push({ x: it.transform[4], s: it.str });
    }
    [...rows.entries()].sort((a, b) => b[0] - a[0]).forEach(([, items]) => lines.push(items.sort((a, b) => a.x - b.x).map((i) => i.s).join(' ')));
  }
  return lines.join('\n');
}

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function mountClassImport(host: HTMLElement, cls: SchoolClass, everyone: LearnerInfo[], done: () => void) {
  const already = (n: string) => everyone.find((l) => sameName(l.name, n) && (l.classId === cls.id || !l.classId));
  const box = document.createElement('div');
  host.innerHTML = '';
  host.appendChild(box);

  const step1 = (msg = '') => {
    box.innerHTML = `
      <button class="btn btn-sm" data-imp-back type="button">← Classes</button>
      <div class="page-head" style="margin-top:12px"><h2 style="margin:0">Add learners to ${esc(cls.name)}</h2><span class="muted">STEM ${cls.year}</span></div>
      <div class="card stack">
        <p style="margin:0">Choose your class list. The names are read on this device. Next you check them, then each learner gets an account and a PIN slip to print.</p>
        <label class="btn btn-primary" style="align-self:flex-start"><input type="file" data-imp-file accept=".pdf,.txt,.csv,application/pdf,text/plain,text/csv" hidden /> Choose the class list (PDF, text or CSV)</label>
        <details><summary>Or type or paste the names</summary>
          <label class="field" style="margin-top:8px"><span>One name per line</span><textarea data-imp-paste rows="8" placeholder="Ama Owusu&#10;Kofi Mensah"></textarea></label>
          <button class="btn" data-imp-read type="button">Use these names</button></details>
        <div data-imp-msg>${msg}</div>
      </div>`;
  };

  const step2 = (names: string[]) => {
    const draw = (list: string[]) => {
      const fresh = list.filter((n) => !already(n));
      const have = list.filter((n) => already(n));
      box.innerHTML = `
        <button class="btn btn-sm" data-imp-back type="button">← Classes</button>
        <div class="page-head" style="margin-top:12px"><h2 style="margin:0">Check the names</h2><span class="muted">${esc(cls.name)}</span></div>
        <div class="card stack">
          <p style="margin:0">Each learner signs in with their name <b>exactly as written here</b>, so fix any spelling now. One name per line; remove anyone who should not get an account.</p>
          <label class="field" style="margin:0"><span>${list.length} name${list.length === 1 ? '' : 's'}</span><textarea data-imp-names rows="${Math.min(18, Math.max(6, list.length + 1))}">${esc(list.join('\n'))}</textarea></label>
          <div class="row"><button class="btn btn-sm" data-imp-swap type="button">Surname first? Move it to the end</button><button class="btn btn-sm" data-imp-check type="button">Check again</button></div>
          ${have.length ? `<p class="muted small" style="margin:0"><b>${have.length} already on the site</b> (left out): ${have.map(esc).join(', ')}</p>` : ''}
          <div class="row"><button class="btn btn-primary" data-imp-make type="button" ${fresh.length ? '' : 'disabled'}>Make ${fresh.length} account${fresh.length === 1 ? '' : 's'}</button><span class="muted small">This can take a minute for a big class.</span></div>
        </div>`;
    };
    draw(names);
  };

  const current = () => (box.querySelector('[data-imp-names]') as HTMLTextAreaElement).value.split('\n').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);

  box.addEventListener('change', async (e) => {
    const input = (e.target as HTMLElement).closest<HTMLInputElement>('[data-imp-file]');
    if (!input?.files?.[0]) return;
    const f = input.files[0];
    const msg = box.querySelector('[data-imp-msg]') as HTMLElement;
    msg.innerHTML = '<p class="muted" style="margin:0">Reading the list...</p>';
    try {
      const text = /\.pdf$/i.test(f.name) || f.type === 'application/pdf' ? await pdfText(f) : await f.text();
      const names = namesFromText(text);
      if (!names.length) {
        step1(`<p class="mark-bad" style="margin:0">No names found in ${esc(f.name)}. ${/\.pdf$/i.test(f.name) && !text.trim() ? 'This PDF looks like a scanned picture, so its text cannot be read. ' : ''}Type or paste the names instead.</p>`);
        return;
      }
      step2(names);
    } catch (ex) { console.error(ex); step1('<p class="mark-bad" style="margin:0">Could not read that file. Try another copy, or paste the names.</p>'); }
  });

  box.addEventListener('click', async (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-imp-back]')) { done(); return; }
    if (t.closest('[data-imp-read]')) {
      const names = namesFromText((box.querySelector('[data-imp-paste]') as HTMLTextAreaElement).value)
        .concat((box.querySelector('[data-imp-paste]') as HTMLTextAreaElement).value.split('\n').map((s) => s.trim()).filter((s) => s && !namesFromText(s).length && /^[\p{L}'’ -]{3,}$/u.test(s)));
      if (!names.length) { toast('Type at least one name.'); return; }
      step2([...new Map(names.map((n) => [n.toLowerCase(), n])).values()]);
      return;
    }
    if (t.closest('[data-imp-swap]')) { step2(current().map(surnameLast)); return; }
    if (t.closest('[data-imp-check]')) { step2(current()); return; }
    if (t.closest('[data-imp-make]')) {
      const names = current().filter((n) => !already(n));
      if (!names.length) return;
      box.innerHTML = `<div class="card"><h2 style="margin-top:0">Making accounts for ${esc(cls.name)}</h2>
        <div class="mark-progress"><div data-imp-count>0 of ${names.length}</div><div class="progress-bar"><span data-imp-bar style="width:0%"></span></div></div>
        <p class="muted small">Keep this page open.</p></div>`;
      const { createLearnerAccounts } = await import('../firebase/bulkLearners');
      let res;
      try {
        res = await createLearnerAccounts(names, cls, (d, n) => {
          (box.querySelector('[data-imp-count]') as HTMLElement).textContent = `${d} of ${n}`;
          (box.querySelector('[data-imp-bar]') as HTMLElement).style.width = `${Math.round((d / n) * 100)}%`;
        });
      } catch (ex) { console.error(ex); box.innerHTML = '<p class="mark-bad">Something went wrong. Check your connection, and that the latest security rules are published, then try again.</p><button class="btn" data-imp-back type="button">← Classes</button>'; return; }
      const made = res.filter((r) => r.status === 'created');
      const exists = res.filter((r) => r.status === 'exists');
      const later = res.filter((r) => r.status === 'later');
      const failed = res.filter((r) => r.status === 'failed');
      box.innerHTML = `
        <div class="card stack">
          <h2 style="margin:0">${made.length} account${made.length === 1 ? '' : 's'} made for ${esc(cls.name)}</h2>
          ${made.length ? '<p style="margin:0">Print the PIN slips and give each learner theirs. They sign in by choosing their class, then typing their name and PIN, and can change the PIN in My profile.</p>' : ''}
          ${exists.length ? `<p class="muted" style="margin:0"><b>${exists.length} already had an account</b> with that name in this class: ${exists.map((r) => esc(r.name)).join(', ')}. They keep their own PIN.</p>` : ''}
          ${later.length ? `<p class="mark-bad" style="margin:0"><b>${later.length} not made yet:</b> Firebase allows only so many new accounts an hour. Try again later with the same list; the ones already made are skipped.</p>` : ''}
          ${failed.length ? `<p class="mark-bad" style="margin:0"><b>${failed.length} could not be made:</b> ${failed.map((r) => esc(r.name)).join(', ')}.</p>` : ''}
          <div class="row">${made.length ? `<a class="btn btn-primary" href="/teacher/slips/${encodeURIComponent(cls.id)}">Print PIN slips</a><button class="btn" data-imp-csv type="button">Download names and PINs (CSV)</button>` : ''}
            <button class="btn" data-imp-back type="button">← Classes</button></div>
        </div>`;
      box.querySelector('[data-imp-csv]')?.addEventListener('click', () => downloadText(`${cls.name.replace(/[^A-Za-z0-9]+/g, '-')}-pins.csv`,
        ['name,class,pin', ...made.map((r) => [r.name, cls.name, r.pin!].map(csvCell).join(','))].join('\r\n')));
    }
  });
  step1();
}
