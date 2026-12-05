/**
 * Lessons written by the teacher.
 *   lessons/{id}   { title, topicId, classKey, className, summary, blocks, published, createdAt, updatedAt }
 * Learners mark a lesson finished through the storage adapter (attempt kind 'lesson', item "lesson:<id>"),
 * so it appears in the teacher's results and CSV like everything else.
 */
import {
  collection, deleteDoc, doc, setDoc,
} from 'firebase/firestore';
import { getDoc, getDocs } from './reads';
import { auth, db } from './app';
import { catalogPut, getCatalog } from './catalog';
import { isForMe, type Me } from '../lib/audience';

export type Block =
  | { type: 'text'; md: string }
  | { type: 'image'; url: string; caption?: string; alt?: string }
  | { type: 'video'; youtubeId: string; caption?: string }
  | { type: 'activity'; activityId: string; topicId: number }
  | { type: 'check'; question: string; options: string[]; correct: number; explanation?: string }
  | { type: 'link'; url: string; label: string };

export interface Lesson {
  id: string;
  title: string;
  /** WASSCE practice topic 1 to 10, or 0 for none */
  topicId: number;
  /** STEM year 1 to 3, or 0 for every year */
  year?: number;
  /** Curriculum unit id (units/{id}), or '' */
  unitId?: string;
  classKey: string;
  className: string;
  /** Who it is for: class ids and 'year:N' tokens; empty = all classes (lib/audience). */
  classIds?: string[];
  /** Key of the ready-made lesson it came from (links its ready-made test and practical to it). */
  readyKey?: string;
  /** Catalog copies only: when learners could first see it. */
  addedAt?: number;
  summary: string;
  blocks: Block[];
  published: boolean;
  createdAt: number;
  updatedAt: number;
}

export async function listLessons(): Promise<Lesson[]> {
  const snap = await getDocs(collection(db, 'lessons'));
  return snap.docs.map((d) => ({ ...(d.data() as Lesson), id: d.id }))
    .sort((a, b) => a.topicId - b.topicId || a.createdAt - b.createdAt);
}

export async function getLesson(id: string): Promise<Lesson | null> {
  const s = await getDoc(doc(db, 'lessons', id));
  return s.exists() ? { ...(s.data() as Lesson), id: s.id } : null;
}

/** Published lessons for this learner: set for their class (or all classes) and for their STEM year. `all` = every published lesson (teacher preview). */
export async function lessonsFor(me: Me, all = false): Promise<Lesson[]> {
  // The catalog has every published lesson (without its blocks): enough for lists, for learners and teachers alike.
  const cat = await getCatalog();
  return (cat ? (cat.lessons as Lesson[]) : await listLessons()).filter((l) => l.published && (all || (isForMe(l, me) && (!l.year || !me.year || l.year === me.year))));
}

export async function saveLesson(l: Omit<Lesson, 'id' | 'createdAt' | 'updatedAt'> & { id?: string; createdAt?: number }): Promise<string> {
  const ref = l.id ? doc(db, 'lessons', l.id) : doc(collection(db, 'lessons'));
  const data: Omit<Lesson, 'id'> = {
    title: l.title, topicId: l.topicId, year: l.year ?? 0, unitId: l.unitId ?? '', classKey: l.classKey, className: l.className, classIds: l.classIds ?? (l.classKey ? [l.classKey] : []), ...(l.readyKey ? { readyKey: l.readyKey } : {}), summary: l.summary,
    blocks: JSON.parse(JSON.stringify(l.blocks)), published: l.published,
    createdAt: l.createdAt ?? Date.now(), updatedAt: Date.now(),
  };
  await setDoc(ref, data);
  await catalogPut('lessons', ref.id, { ...data, id: ref.id }); // learners see it within seconds (firebase/catalog.ts)
  return ref.id;
}

export async function deleteLesson(id: string) {
  await deleteDoc(doc(db, 'lessons', id));
  await catalogPut('lessons', id, null);
}

/** "https://youtu.be/abc", "https://www.youtube.com/watch?v=abc", or just the id -> "abc" */
export function youtubeId(input: string): string | null {
  const s = input.trim();
  const m = /(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/.exec(s) ?? /^([A-Za-z0-9_-]{11})$/.exec(s);
  return m ? m[1] : null;
}

/** Teacher: upload a lesson image (shrunk on the device first) and return its address. */
export async function uploadLessonImage(file: File): Promise<string> {
  const { shrinkImage } = await import('./assignments');
  const small = await shrinkImage(file, 1600, 0.82);
  const t = await auth.currentUser?.getIdToken();
  if (!t) throw new Error('Please sign in again.');
  const res = await fetch(`/api/lesson-upload?name=${encodeURIComponent(small.name)}`, {
    method: 'POST', headers: { Authorization: `Bearer ${t}`, 'Content-Type': small.type }, body: small,
  });
  const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !body.url) throw new Error(body.error || `Upload failed (${res.status}).`);
  return body.url;
}

/**
 * A learner opening a lesson: the lesson is kept on the device and only read again when the
 * teacher has changed it (the catalog says when it was last updated), so re-reading costs nothing.
 */
/**
 * Download a unit's lessons in the background, one after another, so they open instantly when tapped.
 * Lessons already on the device (and unchanged) cost nothing. Skipped offline or in data-saver mode.
 */
export function prefetchLessons(ids: string[]) {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (!navigator.onLine || conn?.saveData || !ids.length) return;
  const run = async () => { for (const id of ids.slice(0, 8)) await getLessonForLearner(id).catch(() => null); };
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
  if (idle) idle(() => void run()); else setTimeout(() => void run(), 1500);
}

export async function getLessonForLearner(id: string): Promise<Lesson | null> {
  const key = `wassce.lesson.${id}`;
  const summary = (await getCatalog())?.lessons.find((l) => l.id === id);
  try {
    const kept = JSON.parse(localStorage.getItem(key) ?? 'null') as Lesson | null;
    if (kept && summary && kept.updatedAt === summary.updatedAt) return kept;
    if (kept && !summary && !navigator.onLine) return kept;
  } catch { /* ignore */ }
  const l = await getLesson(id);
  if (l) try { localStorage.setItem(key, JSON.stringify(l)); } catch { /* storage full: fine */ }
  return l;
}
