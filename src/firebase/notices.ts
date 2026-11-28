/**
 * Notices: short messages from the teacher to learners (Teacher page, Notices).
 *   notices/{id}  { title, body, link, classIds, createdAt, by }
 * Learners never read this collection: the newest 40 notices travel in the catalog
 * (firebase/catalog.ts), so they cost no extra reads.
 */
import { collection, deleteDoc, doc, setDoc } from 'firebase/firestore';
import { auth, db } from './app';
import { getDocs } from './reads';
import { catalogPut } from './catalog';
import type { Notice } from '../lib/catalogBuild';
export type { Notice } from '../lib/catalogBuild';

export async function listNotices(): Promise<Notice[]> {
  const snap = await getDocs(collection(db, 'notices'));
  return snap.docs.map((d) => ({ ...(d.data() as Notice), id: d.id })).sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveNotice(n: Omit<Notice, 'id' | 'createdAt' | 'by'> & { id?: string; createdAt?: number }): Promise<string> {
  const ref = n.id ? doc(db, 'notices', n.id) : doc(collection(db, 'notices'));
  const data: Omit<Notice, 'id'> = {
    title: n.title.trim(), body: n.body.trim(), ...(n.link ? { link: n.link.trim() } : {}), classIds: n.classIds,
    createdAt: n.createdAt ?? Date.now(), by: auth.currentUser?.displayName || 'Your teacher',
  };
  await setDoc(ref, data);
  await catalogPut('notices', ref.id, { ...data, id: ref.id });
  // A new notice also goes to phones with alerts on (not when an old one is edited).
  if (!n.id) void import('./push').then((p) => p.sendAlert({ audience: data.classIds }, { title: data.title, body: data.body, url: data.link?.startsWith('/') ? data.link : '/notifications', tag: `notice-${ref.id}` }));
  return ref.id;
}

export async function deleteNotice(id: string) {
  await deleteDoc(doc(db, 'notices', id));
  await catalogPut('notices', id, null);
}
