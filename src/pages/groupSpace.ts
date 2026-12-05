/**
 * A group's space on a group assignment (learners, and the teacher read-only while marking):
 * tasks with roles, shared notes and messages, kept live while the page is open.
 */
import { esc, fmtDate } from '../lib/dom';
import { toast } from '../lib/ui';
import { avatarHTML } from '../lib/avatar';
import {
  ROLES, deleteMessage, requestShare, saveNotes, saveTasks, sendMessage, watchGroupWork, watchMessages, type GroupWork, type Message, type Task,
} from '../firebase/groups';

const first = (n: string) => (n || '').split(' ')[0];

export function groupHeaderHTML(w: GroupWork, meId: string): string {
  const roles = (uid: string) => [...new Set(w.tasks.filter((t) => t.assignee === uid && t.role).map((t) => t.role))];
  return `<div class="card group-head">
    <div class="row"><span class="pill accent">Group work</span><b style="font-size:1.1rem">${esc(w.groupName)}</b></div>
    <div class="group-members">${w.members.map((uid) => `<span class="group-member">${avatarHTML(w.names[uid] ?? '?', null, 28)}
      <span>${esc(w.names[uid] ?? 'Member')}${uid === meId ? ' <span class="muted small">(you)</span>' : ''}${roles(uid).length ? `<br><span class="muted small">${esc(roles(uid).join(', '))}</span>` : ''}</span></span>`).join('')}</div>
    <p class="muted small" style="margin:8px 0 0">One hand-in for the whole group: anyone in the group can hand in or update it until your teacher marks it. Plan with the task list, write together in the notes, and talk in the messages.</p>
  </div>`;
}

/**
 * Tasks, notes and messages. `me` null = the teacher reading (messages can still be removed).
 * Returns a function that stops listening.
 */
export function mountGroupSpace(host: HTMLElement, start: GroupWork, me: { id: string; name: string } | null, opts: { locked?: boolean; teacher?: boolean; handedIn?: boolean; dueAt?: number | null } = {}): () => void {
  let w = start;
  let msgs: Message[] = [];
  let notesDirty = false;
  const readOnly = !me || !!opts.locked;
  host.innerHTML = `
    <div class="group-space">
      ${me ? '<section class="card share-box" aria-labelledby="gs-share"><h2 id="gs-share">Share with the class</h2><div data-share></div></section>' : ''}
      <section class="card" aria-labelledby="gs-tasks"><h2 id="gs-tasks">Tasks and roles</h2><div data-tasks></div></section>
      <section class="card" aria-labelledby="gs-notes"><h2 id="gs-notes">Group notes</h2><div data-notes></div></section>
      <section class="card" aria-labelledby="gs-msgs"><h2 id="gs-msgs">Messages</h2><div data-msgs></div>
        ${me ? `<form class="row msg-form" data-msgform style="margin-top:8px;flex-wrap:nowrap"><input name="msg" maxlength="1000" placeholder="Message your group" aria-label="Message your group" autocomplete="off" />
          <button class="btn btn-primary" type="submit">Send</button></form><p class="muted small" style="margin:6px 0 0">Your teacher can read these messages. Be kind and stay on the work.</p>` : ''}</section>
    </div>`;
  const tasksBox = host.querySelector('[data-tasks]') as HTMLElement;
  const notesBox = host.querySelector('[data-notes]') as HTMLElement;
  const msgsBox = host.querySelector('[data-msgs]') as HTMLElement;

  const memberOptions = (sel: string) => `<option value="">Anyone</option>${w.members.map((uid) => `<option value="${esc(uid)}" ${uid === sel ? 'selected' : ''}>${esc(first(w.names[uid] ?? ''))}</option>`).join('')}`;
  const drawTasks = () => {
    const done = w.tasks.filter((t) => t.done).length;
    tasksBox.innerHTML = `
      ${w.tasks.length ? `<p class="muted small" style="margin-top:0">${done} of ${w.tasks.length} done</p><ul class="task-list">${w.tasks.map((t) => `<li class="task ${t.done ? 'done' : ''}" data-task="${esc(t.id)}">
          <label class="task-check"><input type="checkbox" data-done ${t.done ? 'checked' : ''} ${readOnly ? 'disabled' : ''} /> <span>${esc(t.text)}</span></label>
          <span class="task-meta">${t.role ? `<span class="pill">${esc(t.role)}</span>` : ''}
            ${readOnly ? `<span class="muted small">${esc(t.assignee ? first(w.names[t.assignee] ?? '') : 'Anyone')}</span>`
              : `<select data-assignee aria-label="Who does this">${memberOptions(t.assignee)}</select><button class="btn btn-sm btn-ghost" data-deltask type="button" aria-label="Remove task">✕</button>`}</span></li>`).join('')}</ul>`
        : '<p class="muted" style="margin-top:0">No tasks yet. Split the work: who leads, who researches, who builds, who presents?</p>'}
      ${readOnly ? '' : `<form class="task-add" data-addtask>
        <input name="text" maxlength="160" placeholder="A task, e.g. Find two job adverts" aria-label="New task" required />
        <select name="role" aria-label="Role"><option value="">No role</option>${ROLES.map((r) => `<option>${r}</option>`).join('')}</select>
        <select name="assignee" aria-label="Who does it">${memberOptions(me?.id ?? '')}</select>
        <button class="btn" type="submit">Add task</button></form>`}`;
  };
  const drawNotes = (incoming = false) => {
    const ta = notesBox.querySelector<HTMLTextAreaElement>('[data-notes-text]');
    if (incoming && ta && notesDirty) { // a group-mate saved while this learner is typing: do not overwrite
      const warn = notesBox.querySelector('[data-notes-warn]') as HTMLElement;
      warn.innerHTML = `<span class="mark-bad">${esc(first(w.names[w.notesBy] ?? 'A group-mate'))} saved the notes just now.</span> <button class="btn btn-sm" data-loadnotes type="button">See their version</button>`;
      return;
    }
    notesDirty = false;
    notesBox.innerHTML = `
      <textarea data-notes-text rows="10" ${readOnly ? 'readonly' : ''} placeholder="Plan and write together here: ideas, research, a first draft...">${esc(w.notes)}</textarea>
      <div class="row" style="margin-top:6px"><span class="muted small">${w.notesAt ? `Last saved by ${esc(first(w.names[w.notesBy] ?? ''))}, ${esc(fmtDate(w.notesAt))}` : 'Not saved yet'}</span>
        <span class="spacer"></span>${readOnly ? '' : '<button class="btn btn-sm btn-primary" data-savenotes type="button">Save notes</button>'}</div>
      <div data-notes-warn class="small"></div>`;
  };
  const drawMsgs = () => {
    const nearBottom = msgsBox.scrollHeight - msgsBox.scrollTop - msgsBox.clientHeight < 60;
    msgsBox.innerHTML = msgs.length ? `<div class="msg-list" data-msglist>${msgs.map((m) => `<div class="msg ${m.uid === me?.id ? 'mine' : ''}" data-msg="${esc(m.id)}">
        <div class="msg-head"><b>${esc(m.uid === me?.id ? 'You' : first(m.name))}</b> <span class="muted small">${esc(fmtDate(m.at))}</span>
          ${m.uid === me?.id || opts.teacher ? '<button class="btn btn-sm btn-ghost" data-delmsg type="button" aria-label="Delete message">✕</button>' : ''}</div>
        <div class="msg-text">${esc(m.text)}</div></div>`).join('')}</div>` : '<p class="muted" style="margin:0">No messages yet.</p>';
    const list = msgsBox.querySelector('[data-msglist]') as HTMLElement | null;
    if (list && (nearBottom || msgs.length < 8)) list.scrollTop = list.scrollHeight;
  };
  const shareBox = host.querySelector('[data-share]') as HTMLElement | null;
  const opens = opts.dueAt ? `from ${fmtDate(opts.dueAt)}` : 'once your teacher has marked it';
  const drawShare = () => {
    if (!shareBox || !me) return;
    const st = w.share?.status ?? 'none';
    const who = w.share?.by && w.share.by !== 'teacher' ? first(w.names[w.share.by] ?? '') : '';
    shareBox.innerHTML = !opts.handedIn ? '<p class="muted" style="margin:0">When your group has handed in, you can ask to share your work in the class gallery.</p>'
      : st === 'approved' ? `<p class="mark-ok" style="margin:0">✓ Your teacher approved it. Your work is in the class gallery: classmates can see it ${opens}.</p>`
      : st === 'requested' ? `<p style="margin:0">Waiting for your teacher to approve${who ? ` (asked by ${esc(who)})` : ''}.</p><button class="btn btn-sm" data-share="off" type="button" style="margin-top:8px">Take back the request</button>`
      : `${st === 'declined' ? `<p class="muted" style="margin:0 0 8px">Your teacher did not add it to the gallery this time${w.share?.note ? `: ${esc(w.share.note)}` : '.'} You can improve it and ask again.</p>` : ''}
         <p style="margin:0 0 8px">Proud of your work? Ask your teacher to put your group's hand-in in the class gallery. Classmates can see it ${opens}.</p>
         <button class="btn btn-primary" data-share="on" type="button">Ask to share our work with the class</button>`;
  };
  drawTasks(); drawNotes(); drawMsgs(); drawShare();

  const stopWork = watchGroupWork(w.id, (next) => {
    if (!next) return;
    const notesChanged = next.notesAt !== w.notesAt;
    w = next;
    drawTasks(); drawShare();
    if (notesChanged) drawNotes(true);
  });
  const stopMsgs = watchMessages(w.id, (m) => { msgs = m; drawMsgs(); });

  host.addEventListener('input', (e) => { if ((e.target as HTMLElement).matches('[data-notes-text]')) notesDirty = true; });
  host.addEventListener('change', async (e) => {
    const t = e.target as HTMLElement;
    const id = t.closest<HTMLElement>('[data-task]')?.dataset.task;
    if (!id || readOnly) return;
    const tasks = w.tasks.map((x) => (x.id !== id ? x : t.matches('[data-done]') ? { ...x, done: (t as HTMLInputElement).checked } : t.matches('[data-assignee]') ? { ...x, assignee: (t as HTMLSelectElement).value } : x));
    try { await saveTasks(w.id, tasks); } catch { toast('Could not save. Check your connection.'); }
  });
  host.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target as HTMLFormElement;
    if (f.matches('[data-addtask]') && me) {
      const fd = new FormData(f);
      const text = String(fd.get('text') ?? '').trim();
      if (!text) return;
      const task: Task = { id: Math.random().toString(36).slice(2, 10), text, role: String(fd.get('role') ?? ''), assignee: String(fd.get('assignee') ?? ''), done: false };
      try { await saveTasks(w.id, [...w.tasks, task]); f.reset(); } catch { toast('Could not add the task. Check your connection.'); }
    }
    if (f.matches('[data-msgform]') && me) {
      const input = f.querySelector('input') as HTMLInputElement;
      const text = input.value;
      if (!text.trim()) return;
      input.value = '';
      try { await sendMessage(w.id, me, text); } catch (ex) { input.value = text; toast((ex as Error).message || 'Could not send. Check your connection.'); }
    }
  });
  host.addEventListener('click', async (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-deltask]') && !readOnly) {
      const id = t.closest<HTMLElement>('[data-task]')!.dataset.task;
      try { await saveTasks(w.id, w.tasks.filter((x) => x.id !== id)); } catch { toast('Could not remove. Check your connection.'); }
      return;
    }
    if (t.closest('[data-savenotes]') && me) {
      const text = (notesBox.querySelector('[data-notes-text]') as HTMLTextAreaElement).value;
      const b = t.closest('button') as HTMLButtonElement; b.disabled = true;
      try { notesDirty = false; await saveNotes(w.id, text, me.id); toast('Notes saved for your group.'); } catch { notesDirty = true; toast('Could not save. Check your connection.'); } finally { b.disabled = false; }
      return;
    }
    if (t.closest('[data-loadnotes]')) { notesDirty = false; drawNotes(); return; }
    const sh = t.closest<HTMLElement>('[data-share]');
    if (sh && me && sh.tagName === 'BUTTON') {
      (sh as HTMLButtonElement).disabled = true;
      try { await requestShare(w.id, me.id, sh.dataset.share === 'on'); toast(sh.dataset.share === 'on' ? 'Asked. Your teacher will look at it.' : 'Request taken back.'); }
      catch { toast('Could not send. Check your connection.'); (sh as HTMLButtonElement).disabled = false; }
      return;
    }
    const del = t.closest<HTMLElement>('[data-msg]');
    if (del && t.closest('[data-delmsg]')) { try { await deleteMessage(w.id, del.dataset.msg!); } catch { toast('Could not delete.'); } }
  });
  return () => { stopWork(); stopMsgs(); };
}
