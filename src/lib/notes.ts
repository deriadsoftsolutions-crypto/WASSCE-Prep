/**
 * A learner's notifications, worked out on the device from what it already has (the catalog and the
 * learner's own work), so they cost no database reads. Pure: unit tested in tests/notes.test.ts.
 *
 *   notice   a message from the teacher
 *   new      a new lesson, test or assignment for the learner's class
 *   due      an assignment due, or a test closing, within two days (or overdue in the last week)
 *   marked   the teacher marked an assignment
 *   result   a test result was released
 *   birthday a classmate's (or the learner's own) birthday today (lib/birthdays.ts)
 */
import { isForMe, type Me } from './audience';
import type { Catalog } from './catalogBuild';
import type { MyWork } from '../firebase/mywork';

export type NoteKind = 'notice' | 'new' | 'due' | 'marked' | 'result' | 'birthday' | 'answer';
export interface Note { id: string; kind: NoteKind; at: number; title: string; body: string; href: string; urgent?: boolean }

const DAY = 86_400_000;
export const KEEP_DAYS = 30;

export function buildNotes(cat: Catalog | null, work: MyWork, me: Me, now = Date.now()): Note[] {
  const notes: Note[] = [];
  const recent = (t: number | undefined) => !!t && t <= now + 60_000 && now - t < KEEP_DAYS * DAY;
  const mine = <T extends { classIds?: string[]; classKey?: string }>(x: T) => isForMe(x, me);
  const tests = (cat?.tests ?? []).filter(mine);
  const assignments = (cat?.assignments ?? []).filter(mine);
  const lessons = (cat?.lessons ?? []).filter((l) => mine(l) && (!l.year || !me.year || l.year === me.year));
  const title = (list: { id: string; title: string }[], id: string) => list.find((x) => x.id === id)?.title;

  for (const n of cat?.notices ?? []) {
    if (!mine(n) || !recent(n.createdAt)) continue;
    notes.push({ id: `notice:${n.id}`, kind: 'notice', at: n.createdAt, title: n.title, body: n.body, href: n.link || '/notifications' });
  }
  for (const l of lessons) if (recent(l.addedAt)) notes.push({ id: `new:l:${l.id}`, kind: 'new', at: l.addedAt!, title: `New lesson: ${l.title}`, body: l.summary, href: `/lessons/${l.id}` });
  for (const t of tests) {
    if (recent(t.addedAt)) notes.push({ id: `new:t:${t.id}`, kind: 'new', at: t.addedAt!, title: `New test: ${t.title}`, body: `${t.questionCount} questions, ${t.totalMarks} marks${t.timeLimitMin ? `, ${t.timeLimitMin} minutes` : ''}`, href: `/tests/${t.id}` });
    const taken = !!work.attempts[t.id] || !!work.results[t.id];
    if (!taken && t.closesAt && t.closesAt > now && t.closesAt - now < 2 * DAY && (!t.opensAt || t.opensAt <= now)) {
      notes.push({ id: `due:t:${t.id}:${t.closesAt}`, kind: 'due', at: t.closesAt - 2 * DAY, title: `Test closing soon: ${t.title}`, body: 'Take it before it closes.', href: `/tests/${t.id}`, urgent: true });
    }
  }
  for (const a of assignments) {
    if (recent(a.addedAt)) notes.push({ id: `new:a:${a.id}`, kind: 'new', at: a.addedAt!, title: `New assignment: ${a.title}`, body: `${a.maxMarks} marks`, href: `/assignments/${a.id}` });
    if (work.submissions[a.id] || work.feedback[a.id] || !a.dueAt) continue;
    if (a.dueAt > now && a.dueAt - now < 2 * DAY) notes.push({ id: `due:a:${a.id}:${a.dueAt}`, kind: 'due', at: a.dueAt - 2 * DAY, title: `Due soon: ${a.title}`, body: 'Hand it in before the deadline.', href: `/assignments/${a.id}`, urgent: true });
    else if (a.dueAt <= now && now - a.dueAt < 7 * DAY) notes.push({ id: `late:a:${a.id}:${a.dueAt}`, kind: 'due', at: a.dueAt, title: `Overdue: ${a.title}`, body: 'You can still hand it in; your teacher will see it is late.', href: `/assignments/${a.id}`, urgent: true });
  }
  for (const [id, f] of Object.entries(work.feedback)) {
    if (!recent(f.markedAt)) continue;
    notes.push({ id: `marked:${id}:${f.markedAt}`, kind: 'marked', at: f.markedAt, title: `Marked: ${title(assignments, id) ?? title(cat?.assignments ?? [], id) ?? 'your assignment'}`, body: `${f.mark} / ${f.maxMarks}${f.comment ? `. "${f.comment.length > 90 ? `${f.comment.slice(0, 88)}...` : f.comment}"` : ''}`, href: `/assignments/${id}` });
  }
  for (const q of Object.values(work.questions ?? {})) {
    if (q.status !== 'answered' || !recent(q.answeredAt)) continue;
    const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 3)}...` : s);
    notes.push({ id: `answer:${q.id}:${q.updatedAt}`, kind: 'answer', at: q.updatedAt, title: `Your teacher answered: ${short(q.text, 70)}`, body: short(q.answer ?? '', 140), href: '/questions' });
  }
  for (const [id, r] of Object.entries(work.results)) {
    if (!recent(r.releasedAt)) continue;
    notes.push({ id: `result:${id}:${r.releasedAt}`, kind: 'result', at: r.releasedAt, title: `Result: ${title(tests, id) ?? title(cat?.tests ?? [], id) ?? 'your test'}`, body: `${r.total} / ${r.max}`, href: `/tests/${id}` });
  }
  return notes.sort((x, y) => y.at - x.at);
}

/* ---------- Read and unread (kept on this device) ---------- */
export interface Seen { since: number; ids: string[] }

/** First use on a device: anything older than a week counts as already read. */
export const freshSeen = (now = Date.now()): Seen => ({ since: now - 7 * DAY, ids: [] });

export const isUnread = (n: Note, seen: Seen) => n.at >= seen.since && !seen.ids.includes(n.id);

/** Mark these notes read; forget ids that are no longer shown, so the list stays small. */
export function markRead(seen: Seen, notes: Note[]): Seen {
  const shown = new Set(notes.map((n) => n.id));
  return { since: seen.since, ids: [...new Set([...seen.ids.filter((id) => shown.has(id)), ...notes.map((n) => n.id)])] };
}

/** "Just now", "5 min ago", "3 h ago", "Yesterday", "Mon 24 Nov" */
export function timeAgo(t: number, now = Date.now()): string {
  const d = now - t;
  if (d < 0) return 'Soon';
  if (d < 60_000) return 'Just now';
  if (d < 3600_000) return `${Math.floor(d / 60_000)} min ago`;
  if (d < DAY) return `${Math.floor(d / 3600_000)} h ago`;
  if (d < 2 * DAY) return 'Yesterday';
  return new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}
