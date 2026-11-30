/**
 * Class birthday lists: birthdays/{classId} = { [uid]: { name, md: "MM-DD" } }.
 * Only learners who chose to share are in it, with no year. Learners can read only their own
 * class's list (firestore.rules), and the bell reads it at most once a day: one read per learner a day.
 */
import { collection, doc } from 'firebase/firestore';
import { db } from './app';
import { getDoc, getDocs } from './reads';
import { todayMD } from '../lib/birthdays';

export type BirthdayList = Record<string, { name: string; md: string }>;

export async function classBirthdays(classId: string): Promise<BirthdayList> {
  if (!classId) return {};
  const key = `wassce.bdays.${classId}`;
  const today = todayMD();
  try { const kept = JSON.parse(localStorage.getItem(key) ?? 'null') as { day: string; list: BirthdayList } | null; if (kept?.day === today) return kept.list; } catch { /* ignore */ }
  try {
    const list = ((await getDoc(doc(db, 'birthdays', classId))).data() ?? {}) as BirthdayList;
    try { localStorage.setItem(key, JSON.stringify({ day: today, list })); } catch { /* ignore */ }
    return list;
  } catch { return {}; }
}

/** Teacher: every class's list (class id -> list). */
export async function allBirthdays(): Promise<Record<string, BirthdayList>> {
  const snap = await getDocs(collection(db, 'birthdays'));
  const out: Record<string, BirthdayList> = {};
  snap.forEach((d) => { out[d.id] = d.data() as BirthdayList; });
  return out;
}
