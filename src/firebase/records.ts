/**
 * Paper assessments for the teacher's records: class tests, practicals and exams done off the site.
 *   paperRecords/{id}   { title, type, classIds, maxMarks, date, marks: {uid: mark}, absent: [uid], note, createdAt }
 * One document per assessment holds the whole class's marks (one read each). Teachers only (firestore.rules).
 */
import { collection, deleteDoc, doc, setDoc } from 'firebase/firestore';
import { getDocs, forgetShared, shared } from './reads';
import { db } from './app';
import type { PaperRecord } from '../lib/records';

async function listPaperNow(): Promise<PaperRecord[]> {
  const snap = await getDocs(collection(db, 'paperRecords'));
  return snap.docs.map((d) => {
    const x = d.data() as Partial<PaperRecord>;
    return {
      id: d.id, title: x.title ?? '', type: x.type ?? 'Other', classIds: x.classIds ?? [], maxMarks: Number(x.maxMarks ?? 0),
      date: Number(x.date ?? 0), marks: x.marks ?? {}, absent: x.absent ?? [], note: x.note ?? '', createdAt: Number(x.createdAt ?? 0),
    };
  });
}

/** Shared by everyone asking within a few seconds (firebase/reads.ts). */
export const listPaper = (): Promise<PaperRecord[]> => shared('listPaper', listPaperNow);

export async function savePaper(p: Omit<PaperRecord, 'id' | 'createdAt'> & { id?: string; createdAt?: number }): Promise<string> {
  forgetShared();
  const ref = p.id ? doc(db, 'paperRecords', p.id) : doc(collection(db, 'paperRecords'));
  const { id: _id, ...rest } = p;
  await setDoc(ref, { ...rest, createdAt: p.createdAt ?? Date.now() });
  return ref.id;
}

export async function deletePaper(id: string) {
  forgetShared();
  await deleteDoc(doc(db, 'paperRecords', id));
}
