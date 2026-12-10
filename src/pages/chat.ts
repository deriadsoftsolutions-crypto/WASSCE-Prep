/**
 * Class chat.
 *   /chat                   a learner's own class room
 *   /teacher/chat/:classId  the teacher in any class room, with the room's controls (close, chat hours, paused learners)
 * Messages stay live only while the chat is on screen (the listener stops when the tab is hidden or the page is left).
 */
import { esc } from '../lib/dom';
import { toast, confirmDialog } from '../lib/ui';
import { learner } from '../lib/session';
import { usingFirebase } from '../storage';
import type { ChatMessage, ChatRoom } from '../firebase/chat';

const HOURS = Array.from({ length: 25 }, (_, h) => h);
const timeOf = (t: number) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
function dayOf(t: number): string {
  const d = new Date(t), today = new Date();
  const key = (x: Date) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  const y = new Date(); y.setDate(today.getDate() - 1);
  if (key(d) === key(today)) return 'Today';
  if (key(d) === key(y)) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
}

export async function chatPage(el: HTMLElement): Promise<(() => void) | void> {
  const l = learner();
  if (!usingFirebase || !l) { el.innerHTML = '<h1>Class chat</h1><p class="muted">Sign in to chat with your class.</p>'; return; }
  const { isTeacher } = await import('../firebase/account');
  if (await isTeacher().catch(() => false)) { location.replace('/teacher#classes'); return; }
  if (!l.classId) {
    el.innerHTML = '<h1>Class chat</h1><div class="card"><p style="margin:0">Your teacher has not placed you in a class on the site yet, so there is no class chat for you. Ask your teacher to add you to your class.</p></div>';
    return;
  }
  return mountChat(el, l.classId, l.className, { id: l.id, name: l.name }, false);
}

export async function teacherChatPage(el: HTMLElement, params: Record<string, string>): Promise<(() => void) | void> {
  const l = learner();
  if (!usingFirebase || !l) { el.innerHTML = '<h1>Class chat</h1><p class="muted">Sign in first.</p>'; return; }
  const { isTeacher } = await import('../firebase/account');
  if (!(await isTeacher().catch(() => false))) { el.innerHTML = '<h1>Class chat</h1><p class="muted">Only teachers can open this page.</p>'; return; }
  const { listClasses } = await import('../firebase/classes');
  const cls = (await listClasses().catch(() => [])).find((c) => c.id === params.classId);
  return mountChat(el, params.classId, cls?.name ?? params.classId, { id: l.id, name: l.name }, true);
}

async function mountChat(el: HTMLElement, classId: string, className: string, me: { id: string; name: string }, teacher: boolean): Promise<() => void> {
  const chat = await import('../firebase/chat');
  el.innerHTML = `
    ${teacher ? '<a class="crumb" href="/teacher#classes">← Classes</a>' : ''}
    <div class="page-head"><h1>Class chat</h1><span class="muted">${esc(className)}</span></div>
    <p class="muted small" style="margin-top:-6px">${teacher
      ? 'Learners in this class and teachers can read this chat. You can delete any message, pause a learner, close the room or set chat hours.'
      : 'Everyone in your class and your teacher can read this chat. Be kind, keep to schoolwork, and never share your PIN.'}</p>
    ${teacher ? '<details class="card chat-controls" data-controls><summary><b>Room settings</b> <span class="muted small" data-ctlsum></span></summary><div data-ctlbody></div></details>' : ''}
    <section class="card chat-box">
      <div class="chat-list" data-list aria-live="polite"><p class="muted" style="margin:0">Loading messages...</p></div>
      <p class="chat-note small" data-note hidden></p>
      <form class="chat-form" data-form>
        <textarea name="text" rows="1" maxlength="${chat.MAX_LEN}" placeholder="Message ${esc(className)}" aria-label="Message" autocomplete="off"></textarea>
        <button class="btn btn-primary" type="submit">Send</button>
      </form>
    </section>`;
  const list = el.querySelector('[data-list]') as HTMLElement;
  const note = el.querySelector('[data-note]') as HTMLElement;
  const form = el.querySelector('[data-form]') as HTMLFormElement;
  const box = form.elements.namedItem('text') as HTMLTextAreaElement;
  const send = form.querySelector('button') as HTMLButtonElement;

  let live: ChatMessage[] = [];
  let older: ChatMessage[] = [];
  let noMoreOlder = false;
  let room: ChatRoom = { closed: false, fromHour: 0, toHour: 24, muted: {} };
  let lastSent = 0;

  const all = () => {
    const seen = new Set(live.map((m) => m.id));
    return [...older.filter((m) => !seen.has(m.id)), ...live];
  };

  function draw(keepPlace = false) {
    const msgs = all();
    const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
    const prevHeight = list.scrollHeight, prevTop = list.scrollTop;
    let day = '';
    const rows: string[] = [];
    if (msgs.length >= chat.PAGE && !noMoreOlder) rows.push('<div class="chat-more"><button class="btn btn-sm" type="button" data-older>Show earlier messages</button></div>');
    for (const m of msgs) {
      const d = dayOf(m.at);
      if (d !== day) { day = d; rows.push(`<div class="chat-day"><span>${esc(d)}</span></div>`); }
      const mine = m.uid === me.id;
      const canDelete = mine || teacher;
      rows.push(`<div class="chat-msg ${mine ? 'mine' : ''} ${m.teacher ? 'from-teacher' : ''} ${m.pending ? 'pending' : ''}" data-mid="${esc(m.id)}" data-uid="${esc(m.uid)}" data-name="${esc(m.name)}">
        <div class="chat-head">${mine ? '<b>You</b>' : `<b>${esc(m.name)}</b>`}${m.teacher ? ' <span class="pill accent">Teacher</span>' : ''}
          <span class="muted small">${m.pending ? 'Sending...' : esc(timeOf(m.at))}</span>
          ${canDelete || (teacher && !m.teacher) ? `<span class="chat-acts">${teacher && !m.teacher && !mine ? '<button type="button" class="btn btn-sm btn-ghost" data-mute>Pause</button>' : ''}${canDelete ? '<button type="button" class="btn btn-sm btn-ghost" data-del aria-label="Delete message">Delete</button>' : ''}</span>` : ''}
        </div>
        <div class="chat-text">${esc(m.text)}</div>
      </div>`);
    }
    list.innerHTML = rows.length ? rows.join('') : `<p class="muted chat-empty">No messages yet. ${teacher ? 'Say hello to the class.' : 'Say hello to your class.'}</p>`;
    if (keepPlace) list.scrollTop = list.scrollHeight - prevHeight + prevTop;
    else if (nearBottom || msgs.length <= chat.PAGE) list.scrollTop = list.scrollHeight;
  }

  function drawState() {
    const why = teacher ? null : chat.cannotSend(room, me.id);
    note.hidden = !why && !(teacher && room.closed);
    note.textContent = why ?? (teacher && room.closed ? 'The room is closed: learners can read but not send. You can still send.' : '');
    box.disabled = !!why; send.disabled = !!why;
    if (teacher) drawControls();
  }

  // ---- Teacher: room settings ----
  function drawControls() {
    const body = el.querySelector('[data-ctlbody]') as HTMLElement | null;
    const sum = el.querySelector('[data-ctlsum]') as HTMLElement | null;
    if (!body || !sum) return;
    const paused = Object.entries(room.muted);
    sum.textContent = [room.closed ? 'Closed' : 'Open', room.fromHour === 0 && room.toHour === 24 ? 'all day' : `${chat.hourLabel(room.fromHour)} to ${chat.hourLabel(room.toHour)}`, paused.length ? `${paused.length} paused` : ''].filter(Boolean).join(', ');
    const opt = (sel: number, from: boolean) => HOURS.filter((h) => (from ? h < 24 : h > 0)).map((h) => `<option value="${h}" ${h === sel ? 'selected' : ''}>${chat.hourLabel(h)}</option>`).join('');
    body.innerHTML = `
      <div class="row" style="margin-top:10px">
        <button class="btn ${room.closed ? 'btn-primary' : ''}" type="button" data-toggle>${room.closed ? 'Open the room' : 'Close the room'}</button>
        <span class="muted small">${room.closed ? 'Closed: learners can read but not send.' : 'Open: learners can send messages.'}</span>
      </div>
      <div class="row" style="margin-top:10px;align-items:end">
        <label class="field" style="margin:0"><span>Learners can send from</span><select data-from>${opt(room.fromHour, true)}</select></label>
        <label class="field" style="margin:0"><span>until</span><select data-to>${opt(room.toHour, false)}</select></label>
        <button class="btn" type="button" data-hours>Save hours</button>
        <button class="btn btn-ghost" type="button" data-schoolhours>6am to 9pm</button>
      </div>
      <p class="muted small" style="margin:6px 0 0">Ghana time. Outside these hours learners can still read the chat.</p>
      <h3 style="margin:14px 0 6px;font-size:1rem">Paused learners</h3>
      ${paused.length ? `<ul class="plain-list">${paused.map(([uid, name]) => `<li class="row" style="justify-content:space-between">${esc(name)} <button class="btn btn-sm" type="button" data-unmute="${esc(uid)}">Let them send again</button></li>`).join('')}</ul>`
        : '<p class="muted small" style="margin:0">Nobody is paused. Use <b>Pause</b> on a learner\'s message to stop them sending for a while.</p>'}`;
  }

  async function saveRoom(next: ChatRoom, done: string) {
    try { await chat.saveRoom(classId, next); room = next; drawState(); toast(done); }
    catch { toast('Could not save. Check your connection and that the latest security rules are published.'); }
  }

  // ---- Live messages, only while the chat is on screen ----
  let stopMsgs: (() => void) | null = null;
  let stopRoom: (() => void) | null = null;
  const start = () => {
    if (stopMsgs) return;
    stopMsgs = chat.watchChat(classId, (m) => { live = m; draw(); }, () => {
      list.innerHTML = '<p class="mark-bad" style="margin:0">Could not open the chat. Check your connection, and that the latest security rules are published.</p>';
    });
    stopRoom = chat.watchRoom(classId, (r) => { room = r; drawState(); });
  };
  const stop = () => { stopMsgs?.(); stopRoom?.(); stopMsgs = stopRoom = null; };
  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVis);
  start();

  // ---- Typing and sending ----
  const grow = () => { box.style.height = 'auto'; box.style.height = `${Math.min(box.scrollHeight, 140)}px`; };
  box.addEventListener('input', grow);
  box.addEventListener('keydown', (e) => {
    // Enter sends on computers; on phones the Enter key makes a new line and the Send button sends.
    if (e.key === 'Enter' && !e.shiftKey && matchMedia('(hover: hover) and (pointer: fine)').matches) { e.preventDefault(); form.requestSubmit(); }
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = box.value.trim();
    if (!text) return;
    if (Date.now() - lastSent < 1500) { toast('Slow down a little.'); return; }
    const why = teacher ? null : chat.cannotSend(room, me.id);
    if (why) { toast(why); return; }
    lastSent = Date.now();
    box.value = ''; grow();
    try { await chat.sendChat(classId, me, text, teacher); list.scrollTop = list.scrollHeight; }
    catch (ex) { box.value = text; grow(); toast(ex instanceof Error && /letters/.test(ex.message) ? ex.message : 'Could not send. Check your connection and try again.'); }
  });

  el.addEventListener('click', async (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-older]')) {
      const first = all()[0];
      if (!first) return;
      const btn = t.closest('button') as HTMLButtonElement; btn.disabled = true;
      try {
        const got = await chat.olderMessages(classId, first.at);
        if (got.length < chat.PAGE) noMoreOlder = true;
        older = [...got, ...older];
        draw(true);
      } catch { btn.disabled = false; toast('Could not load earlier messages.'); }
      return;
    }
    const msg = t.closest<HTMLElement>('[data-mid]');
    if (msg && t.closest('[data-del]')) {
      if (!(await confirmDialog('Delete this message for everyone?', 'Delete', true))) return;
      try { await chat.deleteChat(classId, msg.dataset.mid!); older = older.filter((m) => m.id !== msg.dataset.mid); draw(); }
      catch { toast('Could not delete.'); }
      return;
    }
    if (msg && t.closest('[data-mute]') && teacher) {
      const uid = msg.dataset.uid!, name = msg.dataset.name!;
      if (room.muted[uid]) { toast(`${name} is already paused.`); return; }
      await saveRoom({ ...room, muted: { ...room.muted, [uid]: name } }, `${name} is paused. They can read but not send.`);
      return;
    }
    if (!teacher) return;
    if (t.closest('[data-toggle]')) { await saveRoom({ ...room, closed: !room.closed }, room.closed ? 'The room is open.' : 'The room is closed.'); return; }
    const un = t.closest<HTMLElement>('[data-unmute]');
    if (un) { const m = { ...room.muted }; const n = m[un.dataset.unmute!]; delete m[un.dataset.unmute!]; await saveRoom({ ...room, muted: m }, `${n} can send again.`); return; }
    if (t.closest('[data-schoolhours]')) { await saveRoom({ ...room, fromHour: 6, toHour: 21 }, 'Chat hours: 6am to 9pm.'); return; }
    if (t.closest('[data-hours]')) {
      const from = Number((el.querySelector('[data-from]') as HTMLSelectElement).value);
      const to = Number((el.querySelector('[data-to]') as HTMLSelectElement).value);
      if (from >= to) { toast('The start must be before the end.'); return; }
      await saveRoom({ ...room, fromHour: from, toHour: to }, `Chat hours: ${chat.hourLabel(from)} to ${chat.hourLabel(to)}.`);
    }
  });

  return () => { stop(); document.removeEventListener('visibilitychange', onVis); };
}
