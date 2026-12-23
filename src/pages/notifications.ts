/**
 * Notifications (/notifications), opened from the bell in the top bar.
 * Learners: notices, new work, deadlines, marks and results (lib/notes.ts; no extra database reads).
 * Teacher: what needs attention (work to mark, photos, learners to place, work from other classes).
 */
import { esc } from '../lib/dom';
import { icon } from '../lib/icons';
import { learner } from '../lib/session';
import { usingFirebase } from '../storage';
import { richText } from './assignments';
import { buildNotes, freshSeen, isUnread, markRead, timeAgo, type Note, type Seen } from '../lib/notes';

const seenKey = (uid: string) => `wassce.notes.seen.v1.${uid}`;
export function loadSeen(uid: string): Seen {
  try { const s = JSON.parse(localStorage.getItem(seenKey(uid)) ?? 'null') as Seen | null; if (s?.since) return s; } catch { /* ignore */ }
  const fresh = freshSeen();
  try { localStorage.setItem(seenKey(uid), JSON.stringify(fresh)); } catch { /* ignore */ }
  return fresh;
}
function saveSeen(uid: string, s: Seen) { try { localStorage.setItem(seenKey(uid), JSON.stringify(s)); } catch { /* ignore */ } }

/** The learner's notifications, from the catalog and their own work kept on the device. */
export async function learnerNotes(deviceOnly = false): Promise<Note[]> {
  const l = learner();
  if (!usingFirebase || !l) return [];
  const [{ getCatalog }, { myWork }] = await Promise.all([import('../firebase/catalog'), import('../firebase/mywork')]);
  const [cat, work] = await Promise.all([getCatalog().catch(() => null), myWork({ deviceOnly }).catch(() => null)]);
  if (!work) return [];
  // Classmates' birthdays: the class list, read at most once a day (firebase/birthdays.ts).
  const bdays = l.classId ? await import('../firebase/birthdays').then((b) => b.classBirthdays(l.classId!)).catch(() => ({})) : {};
  const { birthdayNotes } = await import('../lib/birthdays');
  return [...birthdayNotes(bdays, l), ...buildNotes(cat, work, l)];
}

/** For the bell: how many notifications this learner has not seen. */
export async function unreadCount(): Promise<number> {
  const l = learner();
  if (!l) return 0;
  const seen = loadSeen(l.id);
  return (await learnerNotes(true)).filter((n) => isUnread(n, seen)).length;
}

interface TeacherItem { title: string; body: string; href: string; count: number; icon: string }

/** The last list, kept on the device so the page and the bell show it at once while a fresh one loads. */
const TEACHER_KEY = 'wassce.teacherItems.v1';
export function cachedTeacherItems(): { at: number; items: TeacherItem[] } | null {
  try { const c = JSON.parse(localStorage.getItem(TEACHER_KEY) ?? 'null') as { at: number; items: TeacherItem[] } | null; return c?.items ? c : null; } catch { return null; }
}

let inFlight: Promise<TeacherItem[]> | null = null;
/** The teacher's "needs attention" list (counts). Every list is fetched at the same time. */
export function teacherItems(): Promise<TeacherItem[]> {
  inFlight ??= teacherItemsNow().finally(() => { inFlight = null; });
  return inFlight;
}

async function teacherItemsNow(): Promise<TeacherItem[]> {
  const [asg, tst, cls, ph, bd, lb, gr, qs] = await Promise.all([
    import('../firebase/assignments'), import('../firebase/assessments'), import('../firebase/classes'), import('../firebase/profilePhoto'),
    import('../firebase/birthdays'), import('../lib/birthdays'), import('../firebase/groups'), import('../firebase/questions'),
  ]);
  const [{ subs, feedback }, tdata, classes, learners, photos, tests, allBdays, shares, questions] = await Promise.all([
    asg.allSubmissions(), tst.allAttempts(), cls.listClasses().catch(() => []), asg.listLearners(), ph.allPhotos().catch(() => []),
    tst.listAssessments(), bd.allBirthdays().catch(() => ({})), gr.shareRequests().catch(() => []), qs.allQuestions().catch(() => []),
  ]);
  const marked = new Set(feedback.map((f) => `${f.assignmentId}/${f.learnerId}`));
  const toMark = subs.filter((s) => !marked.has(`${s.assignmentId}/${s.learnerId}`)).length;
  const shortTests = new Set(tests.filter((t) => t.showResults === 'teacher').map((t) => t.id));
  const released = new Set(tdata.results.map((r) => `${r.assessmentId}/${r.learnerId}`));
  const toRelease = tdata.attempts.filter((a) => shortTests.has(a.assessmentId) && !released.has(`${a.assessmentId}/${a.learnerId}`)).length;
  const waiting = photos.filter((p) => p.pending).length + learners.filter((l) => l.pendingName).length;
  // Birthdays today, across the school (only learners who chose to share).
  const bdays = Object.entries(allBdays).flatMap(([cid, list]) => Object.values(list).filter((e) => e?.md && lb.isBirthdayToday(e.md)).map((e) => `${e.name} (${classes.find((c) => c.id === cid)?.name ?? cid})`));
  const toPlace = classes.length ? cls.unmatched(learners, classes).length : 0;
  const items: TeacherItem[] = [
    { title: 'Hand-ins waiting for a mark', body: 'Open Assignments, then Mark.', href: '/teacher#assignments', count: toMark, icon: 'clip' },
    { title: 'Test answers to check and release', body: 'Tests where you release results yourself.', href: '/teacher#tests', count: toRelease, icon: 'test' },
    { title: 'Photos and names to approve', body: 'Open Photos and names.', href: '/teacher#photos', count: waiting, icon: 'camera' },
    { title: 'Group work asking to be shared', body: 'Groups want their work in the class gallery. Open the group assignment to approve.', href: '/teacher#assignments', count: shares.length, icon: 'teacher' },
    { title: 'Questions waiting for an answer', body: 'Open Questions.', href: '/teacher#questions', count: questions.filter((q) => q.status === 'open').length, icon: 'hint' },
    { title: 'Birthdays today', body: bdays.join(', '), href: '/notifications', count: bdays.length, icon: 'cake' },
    { title: 'Learners to place in a class', body: 'They typed their class before classes were fixed.', href: '/teacher#classes', count: toPlace, icon: 'teacher' },
  ].filter((x) => x.count > 0);
  try { localStorage.setItem(TEACHER_KEY, JSON.stringify({ at: Date.now(), items })); } catch { /* private mode */ }
  return items;
}

const KIND_ICON: Record<Note['kind'], string> = { notice: 'megaphone', new: 'book', due: 'clock', marked: 'check', result: 'test', birthday: 'cake', answer: 'hint' };

export async function notificationsPage(el: HTMLElement) {
  const l = learner();
  if (!usingFirebase || !l) { el.innerHTML = '<h1>Notifications</h1><p class="muted">Sign in to see your notifications.</p>'; return; }
  el.innerHTML = '<h1>Notifications</h1><p class="muted">Loading...</p>';
  const { isTeacher } = await import('../firebase/account');
  if (await isTeacher().catch(() => false)) {
    const draw = (items: TeacherItem[] | null, note: string) => {
      el.innerHTML = `<div class="page-head"><h1>Notifications</h1><a class="btn btn-sm" href="/teacher#notices">${icon('megaphone', 18)} Send a notice</a></div>
      ${note ? `<p class="muted small">${note}</p>` : ''}
      ${items === null ? '<p class="mark-bad">Could not load. Check your internet connection.</p>'
        : items.length ? `<div class="due-list">${items.map((x) => `<a class="due-row note-row unread" href="${x.href}">${icon(x.icon, 24)}
            <span class="due-main"><b>${esc(x.title)}</b><br><span class="due-sub">${esc(x.body)}</span></span><span class="pill urgent">${x.count}</span></a>`).join('')}</div>`
        : '<div class="card"><p style="margin:0">Nothing needs your attention right now.</p></div>'}`;
    };
    // Show the last list at once, then the fresh one when it arrives.
    const cached = cachedTeacherItems();
    if (cached) draw(cached.items, 'Checking for updates...');
    const fresh = await teacherItems().catch(() => null);
    if (location.pathname !== '/notifications') return;
    if (fresh) draw(fresh, '');
    else if (cached) draw(cached.items, 'Could not update. Showing the last list you saw.');
    else draw(null, '');
    window.dispatchEvent(new CustomEvent('notes-read'));
    return;
  }
  const notes = await learnerNotes();
  const seen = loadSeen(l.id);
  const now = Date.now();
  const startOfToday = new Date(new Date().setHours(0, 0, 0, 0)).getTime();
  const urgent = notes.filter((n) => n.urgent);
  const rest = notes.filter((n) => !n.urgent);
  const groups: [string, Note[]][] = [
    ['Needs your attention', urgent],
    ['Today', rest.filter((n) => n.at >= startOfToday)],
    ['This week', rest.filter((n) => n.at < startOfToday && now - n.at < 7 * 86_400_000)],
    ['Earlier', rest.filter((n) => now - n.at >= 7 * 86_400_000)],
  ];
  const row = (n: Note) => {
    const unread = isUnread(n, seen);
    const inner = `<span class="note-ico ${n.kind}">${icon(KIND_ICON[n.kind], 20)}</span>
      <span class="due-main"><b>${esc(n.title)}</b>${n.kind === 'notice' ? `<span class="note-body">${richText(n.body)}</span>` : `<br><span class="due-sub">${esc(n.body)}</span>`}
        <span class="note-time">${unread ? '<span class="note-dot" aria-label="New"></span>' : ''}${esc(n.kind === 'birthday' ? 'Today' : timeAgo(n.at, now))}</span></span>`;
    return n.href === '/notifications'
      ? `<div class="due-row note-row ${unread ? 'unread' : ''} ${n.urgent ? 'urgent' : ''}">${inner}</div>`
      : `<a class="due-row note-row ${unread ? 'unread' : ''} ${n.urgent ? 'urgent' : ''}" href="${esc(n.href)}">${inner}</a>`;
  };
  el.innerHTML = `<div class="page-head"><h1>Notifications</h1><span class="muted small">Notices from your teacher, new work, deadlines and marks</span></div>
    <div data-pushcard></div>
    ${notes.length ? groups.filter(([, list]) => list.length).map(([name, list]) => `<h2 class="note-group">${name}</h2><div class="due-list">${list.map(row).join('')}</div>`).join('')
      : '<div class="card"><p style="margin:0">No notifications yet. New work from your teacher, deadlines and marks will show up here.</p></div>'}`;
  void mountPushCard(el.querySelector('[data-pushcard]') as HTMLElement);
  // Opening the page marks everything read (the dots stay until the next visit).
  saveSeen(l.id, markRead(seen, notes));
  window.dispatchEvent(new CustomEvent('notes-read'));
}

/** "Phone alerts" card: turn alerts on or off for this phone (only shown when the site is set up for them). */
async function mountPushCard(box: HTMLElement) {
  const push = await import('../firebase/push');
  if (!(await push.pushAvailable())) return;
  const draw = async (msg = '') => {
    const support = push.pushSupport();
    const on = support === 'ok' && (await push.pushIsOn());
    const text = support === 'ios-home-screen'
      ? 'On an iPhone, alerts work from the Home Screen icon: tap Share, then <b>Add to Home Screen</b>, open the site from that icon, and come back here.'
      : support === 'unsupported' ? 'This browser cannot show alerts. Try Chrome on Android, or a computer.'
      : support === 'denied' ? 'Alerts are blocked for this site. Allow notifications in your browser settings, then come back here.'
      : on ? 'Alerts are <b>on</b> for this phone: notices, new work, marks and results arrive even when the site is closed.'
      : 'Get an alert on this phone when your teacher sends a notice, sets new work or marks your work, even when the site is closed.';
    box.innerHTML = `<div class="card push-card">
      <div class="row" style="flex-wrap:nowrap;align-items:flex-start"><span class="note-ico notice">${icon('bell', 20)}</span>
        <div style="flex:1;min-width:0"><b>Phone alerts</b><p style="margin:4px 0 8px">${text}</p>
          ${support === 'ok' ? (on ? '<span class="row" style="gap:8px"><button class="btn btn-sm" type="button" data-push="test">Send a test alert</button><button class="btn btn-sm" type="button" data-push="off">Turn off on this phone</button></span>' : '<button class="btn btn-primary" type="button" data-push="on">Turn on phone alerts</button>') : ''}
          ${msg ? `<p class="small" style="margin:8px 0 0">${msg}</p>` : ''}</div></div></div>`;
  };
  await draw();
  if (push.pushSupport() === 'ok' && (await push.pushIsOn())) void push.resyncPush();
  box.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-push]');
    if (!b) return;
    b.disabled = true;
    try {
      if (b.dataset.push === 'on') { await push.enablePush(); await draw('<span class="mark-ok">Done. You will get alerts on this phone. Tap Send a test alert to check.</span>'); }
      else if (b.dataset.push === 'test') {
        const r = await push.testPush();
        const bad = r.results.filter((x) => !x.ok);
        await draw(!r.phones
          ? '<span class="mark-bad">The site has no phone saved for you. Turn alerts off, then on again.</span>'
          : !bad.length
            ? `<span class="mark-ok">Test alert sent. It should arrive in a few seconds${document.visibilityState === 'visible' ? ' (some phones only show it when you leave the site)' : ''}.</span>`
            : `<span class="mark-bad">The alert service refused: ${bad.map((x) => esc(`${x.service} ${x.status}${x.reason ? `: ${x.reason}` : ''}`)).join('; ')}.${bad.some((x) => x.gone) ? ' Turn alerts off, then on again.' : ''}</span>`);
      }
      else { await push.disablePush(); await draw('Alerts turned off for this phone.'); }
    } catch (ex) { await draw(`<span class="mark-bad">${esc((ex as Error).message)}</span>`); }
  });
}
