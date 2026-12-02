/**
 * Teacher: everything about one learner, for the learner profile page (about 9 reads: the profile, the photo,
 * and the learner's own records). Titles come from the catalog the teacher already keeps (no extra reads).
 */
import { collection, doc, Timestamp } from 'firebase/firestore';
import { auth, db } from './app';
import { getDoc, getDocs } from './reads';
import { getPhoto, type PhotoDoc } from './profilePhoto';
import type { LearnerQuestion } from './questions';
import type { Work } from '../lib/learnerSummary';

export interface LearnerProfile {
  id: string; name: string; className: string; classId?: string; year?: number; loginKey?: string; prevYear?: number;
  signInName?: string; pendingName?: string; dob?: string; shareBirthday?: boolean; createdAt?: number;
}
export interface LearnerRecord { profile: LearnerProfile; photo: PhotoDoc; work: Work; questions: LearnerQuestion[] }

const ms = (v: unknown): number => (v instanceof Timestamp ? v.toMillis() : typeof v === 'number' ? v : 0);

export async function learnerRecord(uid: string): Promise<LearnerRecord | null> {
  const snap = await getDoc(doc(db, 'learners', uid));
  if (!snap.exists()) return null;
  const sub = (name: string) => getDocs(collection(db, 'learners', uid, name));
  const [photo, s, f, st, at, r, q] = await Promise.all([
    getPhoto(uid).catch(() => ({ pending: null, pendingAt: null, approved: null, approvedAt: null, rejectedReason: null })),
    sub('submissions'), sub('feedback'), sub('assessmentStarts'), sub('assessmentAttempts'), sub('assessmentResults'), sub('questions'),
  ]);
  const map = <T>(qs: typeof s, fn: (d: Record<string, unknown>) => T) => Object.fromEntries(qs.docs.map((d) => [d.id, fn(d.data())]));
  const work: Work = {
    submissions: map(s, (d) => ({ submittedAt: ms(d.submittedAt), late: !!d.late })),
    feedback: map(f, (d) => ({ mark: Number(d.mark), maxMarks: Number(d.maxMarks), comment: String(d.comment ?? ''), markedAt: ms(d.markedAt) })),
    starts: map(st, (d) => ms(d.startedAt)),
    attempts: map(at, (d) => ({ submittedAt: ms(d.submittedAt) })),
    results: map(r, (d) => ({ total: Number(d.total), max: Number(d.max), releasedAt: ms(d.releasedAt) })),
  };
  const p = snap.data() as Omit<LearnerProfile, 'id'>;
  return {
    profile: { ...p, id: uid, createdAt: ms(p.createdAt) || undefined },
    photo, work,
    questions: q.docs.map((d) => ({ ...(d.data() as LearnerQuestion), id: d.id })).sort((x, y) => y.createdAt - x.createdAt),
  };
}

/** Give a learner a new random PIN (server side). Throws 'not-set-up' until the site's admin key is added. */
export async function resetPin(uid: string): Promise<string> {
  const t = await auth.currentUser?.getIdToken();
  if (!t) throw new Error('Please sign in again.');
  const res = await fetch('/api/learner-pin', { method: 'POST', headers: { Authorization: `Bearer ${t}`, 'content-type': 'application/json' }, body: JSON.stringify({ uid }) });
  const body = (await res.json().catch(() => ({}))) as { pin?: string; error?: string };
  if (!res.ok || !body.pin) throw new Error(body.error ?? `Could not reset the PIN (${res.status}).`);
  return body.pin;
}
