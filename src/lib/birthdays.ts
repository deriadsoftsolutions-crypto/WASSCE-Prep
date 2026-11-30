/**
 * Birthdays (pure; unit tested in tests/birthdays.test.ts).
 * A learner's date of birth stays private (only they and teachers see it). If they choose,
 * only the day and month ("MM-DD") are shared with their own class, never the year or age.
 */
import type { Note } from './notes';

/** "2009-03-14" -> "03-14" */
export const monthDay = (dob: string) => dob.slice(5, 10);

const pad = (n: number) => String(n).padStart(2, '0');
export const todayMD = (d = new Date()) => `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Is this "MM-DD" birthday today? 29 February is celebrated on 28 February in other years. */
export function isBirthdayToday(md: string, d = new Date()): boolean {
  if (md === todayMD(d)) return true;
  return md === '02-29' && !isLeap(d.getFullYear()) && todayMD(d) === '02-28';
}

/** A sensible date of birth for a Senior High School learner: a real date, aged 10 to 30. Returns an error message or ''. */
export function checkDob(dob: string, now = new Date()): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!m) return 'Choose your date of birth.';
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return 'That date does not exist.';
  const age = now.getFullYear() - y - (now.getMonth() + 1 < mo || (now.getMonth() + 1 === mo && now.getDate() < d) ? 1 : 0);
  if (age < 10 || age > 30) return 'Check the year of your date of birth.';
  return '';
}

/** Birthday notes for the bell: classmates' birthdays today, and the learner's own. */
export function birthdayNotes(entries: Record<string, { name: string; md: string }>, me: { id: string; name: string }, now = new Date()): Note[] {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const year = now.getFullYear();
  const out: Note[] = [];
  for (const [uid, e] of Object.entries(entries)) {
    if (!e?.md || !isBirthdayToday(e.md, now)) continue;
    if (uid === me.id) {
      out.push({ id: `bday:me:${year}`, kind: 'birthday', at: start, title: `Happy birthday, ${me.name.split(' ')[0]}!`, body: 'Everyone in your class can see it is your birthday today. Have a great day.', href: '/notifications' });
    } else {
      out.push({ id: `bday:${uid}:${year}`, kind: 'birthday', at: start, title: `It is ${e.name}'s birthday today`, body: `Wish ${e.name.split(' ')[0]} a happy birthday!`, href: '/notifications' });
    }
  }
  return out.sort((a, b) => a.title.localeCompare(b.title));
}
