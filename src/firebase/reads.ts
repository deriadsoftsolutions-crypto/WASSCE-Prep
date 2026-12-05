/**
 * Counting Firestore reads. The free plan allows 50,000 document reads a day for the whole school,
 * so every learner page should cost as few as possible. These wrappers behave exactly like
 * getDoc / getDocs and count what the server would bill: one read per document returned,
 * and one for a query that returns nothing. Answers served from the on-device cache are free.
 * In emulator builds the running total is on window.__fsReads (used by the read-budget test).
 */
import {
  getDoc as fsGetDoc, getDocs as fsGetDocs, type DocumentData, type DocumentReference, type DocumentSnapshot,
  type Query, type QuerySnapshot,
} from 'firebase/firestore';

const counter = { total: 0, byPath: {} as Record<string, number> };
export const readsSoFar = () => counter.total;

export function tally(path: string, n: number) {
  counter.total += n;
  const k = path.split('/').filter((_, i) => i % 2 === 0).join('/') || path; // learners/x/submissions -> learners/submissions
  counter.byPath[k] = (counter.byPath[k] ?? 0) + n;
}
if (import.meta.env.VITE_FIREBASE_EMULATOR === '1') (globalThis as unknown as { __fsReads: typeof counter }).__fsReads = counter;

const pathOf = (q: Query<DocumentData> | DocumentReference<DocumentData>): string => {
  const x = q as unknown as { path?: string; _query?: { path?: { segments?: string[] }; collectionGroup?: string } };
  if (typeof x.path === 'string') return x.path;
  return x._query?.collectionGroup ?? x._query?.path?.segments?.join('/') ?? 'query';
};

export async function getDoc<T extends DocumentData>(ref: DocumentReference<T>): Promise<DocumentSnapshot<T>> {
  const s = await fsGetDoc(ref);
  if (!s.metadata.fromCache) tally(ref.path, 1);
  return s;
}

const timing: { path: string; ms: number; n: number; at: number }[] = [];
if (import.meta.env.VITE_FIREBASE_EMULATOR === '1') (globalThis as unknown as { __fsTiming: typeof timing }).__fsTiming = timing;

export async function getDocs<T extends DocumentData>(q: Query<T>): Promise<QuerySnapshot<T>> {
  const t0 = performance.now();
  const s = await fsGetDocs(q);
  if (import.meta.env.VITE_FIREBASE_EMULATOR === '1') timing.push({ path: pathOf(q as unknown as Query<DocumentData>), ms: Math.round(performance.now() - t0), n: s.size, at: Math.round(t0) });
  if (!s.metadata.fromCache) tally(pathOf(q as unknown as Query<DocumentData>), Math.max(1, s.size));
  return s;
}

/**
 * Teacher pages ask for the same big lists (all submissions, all attempts, all learners...) from several places at
 * once: the page itself, the side menu counts, the bell, the Overview notices. `shared` downloads each list once and
 * hands the same answer to everyone who asks while it is downloading or within 3 seconds after. Screens that must show
 * the very latest (opening marking or test results) call forgetShared() first. Any change the teacher makes calls
 * forgetShared(), so lists are never shown out of date after marking, answering or approving.
 */
const sharedLists = new Map<string, { at: number; p: Promise<unknown> }>();
const SHARE_MS = 3_000; // long enough for the burst when a page opens; never long enough to hide new work
export function shared<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = sharedLists.get(key);
  if (hit && Date.now() - hit.at < SHARE_MS) return hit.p as Promise<T>;
  const p = load();
  sharedLists.set(key, { at: Date.now(), p });
  p.catch(() => sharedLists.delete(key));
  return p;
}
export function forgetShared() { sharedLists.clear(); }
