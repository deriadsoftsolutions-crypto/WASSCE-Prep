/**
 * A learner's profile details beyond the basics (all on learners/{uid}):
 *   name          the name others see (changed only by a teacher, after approving a request)
 *   signInName    the name they sign in with, kept when the teacher approves a new name
 *   pendingName   a name change waiting for the teacher; nameRejected: the teacher's reason
 *   dob           date of birth "YYYY-MM-DD" (only the learner and teachers can read it)
 *   shareBirthday tell classmates on their birthday (day and month only: birthdays/{classId})
 */
import { deleteField, doc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from './app';
import { getDoc, forgetShared } from './reads';
import { monthDay } from '../lib/birthdays';

export interface Details { name: string; signInName: string; pendingName: string; nameRejected: string; dob: string; shareBirthday: boolean; classId: string }

export async function myDetails(): Promise<Details> {
  const uid = auth.currentUser!.uid;
  const d = ((await getDoc(doc(db, 'learners', uid))).data() ?? {}) as Partial<Details>;
  return {
    name: d.name ?? '', signInName: d.signInName || d.name || '', pendingName: d.pendingName ?? '', nameRejected: d.nameRejected ?? '',
    dob: d.dob ?? '', shareBirthday: !!d.shareBirthday, classId: d.classId ?? '',
  };
}

/** Ask the teacher to change the name others see. */
export async function requestName(name: string): Promise<void> {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (clean.split(' ').length < 2) throw new Error('Type your first name and surname.');
  if (clean.length > 40) throw new Error('That name is too long (40 letters at most).');
  if (!/^[\p{L}][\p{L} .'-]*$/u.test(clean)) throw new Error('Use letters only (and spaces, hyphens or apostrophes).');
  await updateDoc(doc(db, 'learners', auth.currentUser!.uid), { pendingName: clean, nameRejected: deleteField() });
}
export async function cancelNameRequest(): Promise<void> {
  await updateDoc(doc(db, 'learners', auth.currentUser!.uid), { pendingName: deleteField() });
}

/**
 * Save the date of birth and the sharing choice. The class's birthday list gets only the day and
 * month, and only if the learner chose to share (and is in a fixed class).
 */
export async function saveBirthday(d: { dob: string; share: boolean; name: string; classId: string }): Promise<void> {
  const uid = auth.currentUser!.uid;
  await updateDoc(doc(db, 'learners', uid), { dob: d.dob || deleteField(), shareBirthday: !!(d.share && d.dob) });
  if (!d.classId) return;
  await setDoc(doc(db, 'birthdays', d.classId), { [uid]: d.share && d.dob ? { name: d.name, md: monthDay(d.dob) } : deleteField() }, { merge: true });
  try { localStorage.removeItem(`wassce.bdays.${d.classId}`); } catch { /* ignore */ }
}

/* ---------- Teacher ---------- */
export interface NameRequest { uid: string; name: string; pendingName: string; className: string; classId: string; signInName: string }

/** Teacher: approve a new name. The learner keeps signing in with the name they signed up with. */
export async function approveName(r: NameRequest): Promise<void> {
  forgetShared();
  await updateDoc(doc(db, 'learners', r.uid), { name: r.pendingName, signInName: r.signInName || r.name, pendingName: deleteField(), nameRejected: deleteField() });
  if (!r.classId) return;
  // Their entry in the class birthday list shows the new name too.
  const b = (await getDoc(doc(db, 'birthdays', r.classId)).catch(() => null))?.data() as Record<string, { name: string; md: string }> | undefined;
  if (b?.[r.uid]) await setDoc(doc(db, 'birthdays', r.classId), { [r.uid]: { ...b[r.uid], name: r.pendingName } }, { merge: true });
}
export async function rejectName(uid: string, reason: string): Promise<void> {
  forgetShared();
  await updateDoc(doc(db, 'learners', uid), { pendingName: deleteField(), nameRejected: reason.trim() || 'Please choose your real name.' });
}
