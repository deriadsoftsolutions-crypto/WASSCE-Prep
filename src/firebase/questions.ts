/**
 * Ask the teacher. A question lives under the learner who asked it:
 *   learners/{uid}/questions/{id}  { uid, learnerName, className, classId, year, lessonId, lessonTitle, unitId,
 *                                    text, status: 'open' | 'answered', answer, answeredAt, shared, shareWith, createdAt, updatedAt }
 * Learners read their own (with the rest of their work: firebase/mywork.ts, a few reads). The teacher reads
 * all of them. An answer the teacher shares goes into the catalog ("faq", never with the learner's name),
 * so the class sees it at no extra read cost.
 */
import { collection, collectionGroup, deleteDoc, doc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from './app';
import { getDocs, shared, forgetShared } from './reads';
import { catalogPut } from './catalog';
import type { Faq } from '../lib/catalogBuild';

export interface LearnerQuestion {
  id: string; uid: string; learnerName: string; className: string; classId: string; year: number | null;
  lessonId: string; lessonTitle: string; unitId: string;
  text: string; status: 'open' | 'answered'; answer?: string; answeredAt?: number;
  shared?: boolean; shareWith?: string[]; createdAt: number; updatedAt: number;
}

export const MAX_OPEN = 10;

/** Learner: ask a question (optionally about a lesson). */
export async function askQuestion(q: { text: string; lessonId?: string; lessonTitle?: string; unitId?: string }, me: { id: string; name: string; className: string; classId?: string; year?: number }): Promise<LearnerQuestion> {
  const text = q.text.trim();
  if (text.length < 5) throw new Error('Type your question (a sentence or two).');
  if (text.length > 1000) throw new Error('Keep your question under 1000 letters.');
  const ref = doc(collection(db, 'learners', me.id, 'questions'));
  const now = Date.now();
  const data: LearnerQuestion = {
    id: ref.id, uid: me.id, learnerName: me.name, className: me.className, classId: me.classId ?? '', year: me.year ?? null,
    lessonId: q.lessonId ?? '', lessonTitle: q.lessonTitle ?? '', unitId: q.unitId ?? '',
    text, status: 'open', shared: false, createdAt: now, updatedAt: now,
  };
  await setDoc(ref, data);
  return data;
}

/** Learner: take back a question the teacher has not answered yet. */
export async function withdrawQuestion(id: string): Promise<void> {
  await deleteDoc(doc(db, 'learners', auth.currentUser!.uid, 'questions', id));
  (await import('./mywork')).forgetMine('questions', id);
}

/* ---------- Teacher ---------- */
async function allQuestionsNow(): Promise<LearnerQuestion[]> {
  const snap = await getDocs(collectionGroup(db, 'questions'));
  return snap.docs.map((d) => ({ ...(d.data() as LearnerQuestion), id: d.id })).sort((a, b) => b.createdAt - a.createdAt);
}

/** The shared answers, for the catalog. */
export async function sharedFaq(): Promise<Faq[]> {
  return (await allQuestions()).filter((q) => q.status === 'answered' && q.shared && q.answer).map(toFaq);
}
const toFaq = (q: LearnerQuestion): Faq => ({
  id: q.id, question: q.text, answer: q.answer ?? '', lessonId: q.lessonId, lessonTitle: q.lessonTitle, unitId: q.unitId,
  classIds: q.shareWith ?? (q.classId ? [q.classId] : []), answeredAt: q.answeredAt ?? Date.now(),
});

/** Teacher: answer (or change the answer); share it with a class or a whole STEM year, or keep it private. */
export async function answerQuestion(q: LearnerQuestion, answer: string, shareWith: string[] | null): Promise<LearnerQuestion> {
  forgetShared();
  const now = Date.now();
  const next: LearnerQuestion = { ...q, answer: answer.trim(), status: 'answered', answeredAt: q.answeredAt ?? now, updatedAt: now, shared: !!shareWith, shareWith: shareWith ?? [] };
  await updateDoc(doc(db, 'learners', q.uid, 'questions', q.id), { answer: next.answer, status: 'answered', answeredAt: next.answeredAt, updatedAt: now, shared: next.shared, shareWith: next.shareWith });
  await catalogPut('faq', q.id, next.shared ? (toFaq(next) as unknown as Record<string, unknown>) : null);
  return next;
}

export async function deleteQuestion(q: LearnerQuestion): Promise<void> {
  forgetShared();
  await deleteDoc(doc(db, 'learners', q.uid, 'questions', q.id));
  if (q.shared) await catalogPut('faq', q.id, null);
}

/** Shared by everyone asking within a few seconds (firebase/reads.ts). */
export const allQuestions = (): Promise<LearnerQuestion[]> => shared('allQuestions', allQuestionsNow);
