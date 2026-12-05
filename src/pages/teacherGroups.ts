/**
 * Teacher page, Groups: the teacher's groups for a class, kept as a set to reuse on group assignments.
 * Make random groups of a chosen size, rename groups, move learners with one tap, save.
 */
import { esc } from '../lib/dom';
import { confirmDialog, toast } from '../lib/ui';
import { listClasses, type SchoolClass } from '../firebase/classes';
import { listLearners, type LearnerInfo } from '../firebase/assignments';
import { deleteGroupSet, listGroupSets, randomGroups, saveGroupSet, type Group, type GroupSet } from '../firebase/groups';
import { sortClasses } from '../lib/audience';

export async function mountTeacherGroups(host: HTMLElement) {
  host.innerHTML = '<p class="muted">Loading groups...</p>';
  let sets: GroupSet[] = [], classes: SchoolClass[] = [], learners: LearnerInfo[] = [];
  const load = async () => { [sets, classes, learners] = await Promise.all([listGroupSets(), listClasses().catch(() => []), listLearners()]); };
  try { await load(); } catch { host.innerHTML = '<p class="mark-bad">Could not load groups. Check your internet connection, and that the latest security rules are published in Firebase.</p>'; return; }
  const inClass = (classId: string) => learners.filter((l) => l.classId === classId).sort((a, b) => a.name.localeCompare(b.name));

  const renderList = () => {
    const live = sortClasses(classes.filter((c) => !c.retired));
    host.innerHTML = `
      <div class="page-head"><h2 style="margin:0">Groups</h2><span class="muted">${sets.length} group set${sets.length === 1 ? '' : 's'}</span></div>
      <p class="muted" style="margin-top:-6px">Make groups for a class once, then choose them when you set a group assignment. Each group gets one shared hand-in, a notes page, a task list with roles and its own messages. You mark each group once and can adjust any learner's mark.</p>
      <form class="card stack" data-new>
        <h3 style="margin:0">New groups</h3>
        <div class="grid-2">
          <label class="field" style="margin:0"><span>Class</span><select name="cls" required>${live.map((c) => `<option value="${esc(c.id)}">${esc(c.name)} (STEM ${c.year}, ${inClass(c.id).length} learners)</option>`).join('')}</select></label>
          <label class="field" style="margin:0"><span>Learners per group</span><input name="size" type="number" min="2" max="10" value="4" /></label>
        </div>
        <label class="field" style="margin:0"><span>Name (optional)</span><input name="name" maxlength="60" placeholder="e.g. Project groups, Term 1" /></label>
        <div><button class="btn btn-primary" type="submit" ${live.length ? '' : 'disabled'}>Make random groups</button>
          <span class="muted small">${live.length ? 'You can move learners and rename groups next.' : 'Add your classes under Classes first.'}</span></div>
      </form>
      ${sets.length ? sets.map((g) => `<div class="card" data-set="${esc(g.id)}">
          <div class="row"><b style="font-size:1.05rem">${esc(g.name)}</b><span class="pill">${esc(g.className)}</span><span class="spacer"></span>
            <button class="btn btn-sm" data-edit type="button">Edit</button><button class="btn btn-sm btn-danger" data-del type="button">Delete</button></div>
          <div class="group-chips">${Object.values(g.groups).map((x) => `<span class="group-chip"><b>${esc(x.name)}</b> ${x.members.map((m) => esc((x.names[m] ?? '').split(' ')[0])).join(', ') || '<i>empty</i>'}</span>`).join('')}</div>
        </div>`).join('') : '<div class="card"><p class="muted" style="margin:0">No groups yet.</p></div>'}`;
  };

  /** Edit one set: rename groups, add or remove groups, choose each learner's group. */
  const renderEditor = (set: Omit<GroupSet, 'id' | 'createdAt' | 'updatedAt'> & { id?: string; createdAt?: number }) => {
    const people = inClass(set.classId);
    const groupOfLearner = (uid: string) => Object.entries(set.groups).find(([, g]) => g.members.includes(uid))?.[0] ?? '';
    const ids = Object.keys(set.groups);
    host.innerHTML = `
      <button class="btn btn-sm" data-back type="button">← All groups</button>
      <div class="page-head" style="margin-top:12px"><h2 style="margin:0">${set.id ? 'Edit groups' : 'New groups'}</h2><span class="muted">${esc(set.className)}</span></div>
      <form class="stack" data-edit-form>
        <label class="field"><span>Name of this set</span><input name="setname" maxlength="60" value="${esc(set.name)}" required /></label>
        <div class="card"><h3 style="margin-top:0">Groups</h3>
          <div class="group-names">${ids.map((id) => `<label class="field" style="margin:0"><span>${set.groups[id].members.length} learner${set.groups[id].members.length === 1 ? '' : 's'}</span>
            <input name="gname" data-gid="${esc(id)}" maxlength="40" value="${esc(set.groups[id].name)}" /></label>`).join('')}</div>
          <div class="row" style="margin-top:10px"><button class="btn btn-sm" data-addgroup type="button">+ Add a group</button>
            <button class="btn btn-sm" data-shuffle type="button">Shuffle again</button></div></div>
        <div class="card"><h3 style="margin-top:0">Who is in which group</h3>
          ${people.length ? `<div class="table-wrap"><table class="data" data-nocards><tbody>${people.map((l) => `<tr><td class="left">${esc(l.name)}</td>
              <td style="width:1%"><select data-member="${esc(l.id)}" aria-label="Group for ${esc(l.name)}"><option value="">Not in a group</option>
                ${ids.map((id) => `<option value="${esc(id)}" ${groupOfLearner(l.id) === id ? 'selected' : ''}>${esc(set.groups[id].name)}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>`
            : '<p class="muted" style="margin:0">No learners in this class yet.</p>'}</div>
        <div data-err></div>
        <div class="row"><button class="btn btn-primary" type="submit">Save groups</button><button class="btn" data-back type="button">Cancel</button></div>
      </form>`;

    /** The groups as currently shown on screen. */
    const read = (): Record<string, Group> => {
      const out: Record<string, Group> = {};
      host.querySelectorAll<HTMLInputElement>('[data-gid]').forEach((i) => { out[i.dataset.gid!] = { name: i.value.trim() || set.groups[i.dataset.gid!].name, members: [], names: {} }; });
      host.querySelectorAll<HTMLSelectElement>('[data-member]').forEach((s) => {
        const g = out[s.value]; if (!g) return;
        const uid = s.dataset.member!; g.members.push(uid); g.names[uid] = people.find((p) => p.id === uid)?.name ?? '';
      });
      return out;
    };
    const keep = () => { set.groups = read(); set.name = (host.querySelector('[name=setname]') as HTMLInputElement).value; };
    host.onchange = (e) => { if ((e.target as HTMLElement).matches('[data-member]')) { keep(); renderEditor(set); } };
    host.onclick = async (e) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-back]')) { toList(); return; }
      if (t.closest('[data-addgroup]')) {
        keep(); let n = Object.keys(set.groups).length + 1; while (set.groups[`g${n}`]) n++;
        set.groups[`g${n}`] = { name: `Group ${n}`, members: [], names: {} }; renderEditor(set); return;
      }
      if (t.closest('[data-shuffle]')) {
        keep(); const size = Math.max(2, Math.round(people.length / Math.max(1, Object.keys(set.groups).length)));
        const names = Object.values(set.groups).map((g) => g.name);
        set.groups = randomGroups(people, size);
        Object.values(set.groups).forEach((g, i) => { if (names[i]) g.name = names[i]; });
        renderEditor(set); return;
      }
    };
    host.onsubmit = async (e) => {
      e.preventDefault();
      keep();
      // Empty groups are dropped when saving.
      const groups = Object.fromEntries(Object.entries(set.groups).filter(([, g]) => g.members.length));
      const err = host.querySelector('[data-err]') as HTMLElement;
      if (!Object.keys(groups).length) { err.innerHTML = '<p class="mark-bad">Put at least one learner in a group.</p>'; return; }
      try {
        await saveGroupSet({ ...set, name: set.name.trim() || `Groups for ${set.className}`, groups });
        toast('Groups saved.'); await load(); toList();
      } catch (ex) { console.error(ex); err.innerHTML = '<p class="mark-bad">Could not save. Check your connection, and that the latest security rules are published.</p>'; }
    };
  };

  const listClick = async (e: MouseEvent) => {
    const t = e.target as HTMLElement;
    const card = t.closest<HTMLElement>('[data-set]');
    const set = sets.find((x) => x.id === card?.dataset.set);
    if (set && t.closest('[data-edit]')) return renderEditor(structuredClone(set));
    if (set && t.closest('[data-del]')) {
      if (!(await confirmDialog(`Delete "${set.name}"? Assignments that use these groups become individual work.`, 'Delete', true))) return;
      await deleteGroupSet(set.id); await load(); renderList();
    }
  };
  const toList = () => { host.onclick = listClick; host.onchange = null; host.onsubmit = newSubmit; renderList(); };
  const newSubmit = (e: SubmitEvent) => {
    const f = e.target as HTMLFormElement;
    if (!f.matches('[data-new]')) return;
    e.preventDefault();
    const fd = new FormData(f);
    const c = classes.find((x) => x.id === fd.get('cls'));
    if (!c) return;
    const people = inClass(c.id);
    if (!people.length) { toast(`No learners in ${c.name} yet.`); return; }
    const size = Math.min(10, Math.max(2, Number(fd.get('size')) || 4));
    renderEditor({ name: String(fd.get('name') ?? '').trim() || `Groups for ${c.name}`, classId: c.id, className: c.name, year: c.year, groups: randomGroups(people, size) });
  };
  toList();
}
