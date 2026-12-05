/**
 * The catalog: ONE document that lists everything learners can see, so a learner's page costs
 * one Firestore read instead of one read per lesson, test, assignment, unit and material.
 *
 *   catalog/public  { v, builtAt, lessons[], tests[], assignments[], units[], materials[] }
 *
 * Only published items are in it (lessons without their blocks; the lesson page reads the
 * lesson itself, and keeps it on the device until the teacher changes it).
 * The teacher's device updates the one item after each save or delete (catalogPut), and rebuilds
 * the whole catalog whenever the Teacher page opens, so it repairs itself. If it is missing, learner pages fall
 * back to reading the collections as before.
 * Free-plan budget: 50,000 reads a day for the whole school (see firebase/reads.ts).
 */
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from './app';
import { getDoc, tally } from './reads';

export { CATALOG_VERSION, buildCatalog, type Catalog, type LessonSummary } from '../lib/catalogBuild';
import { CATALOG_VERSION, buildCatalog, withEntry, type Catalog, type CatalogKind } from '../lib/catalogBuild';

/* ---------- Learners: one live copy while the site is open ---------- */
// The first answer costs one read (none if the device already has an up-to-date copy and the server
// confirms within 30 minutes); after that, one read each time the teacher changes something.
// So new work shows up within seconds, for almost nothing. Pages draw from the device's copy at once.
let live: { cat: Catalog | null; ready: Promise<void>; unsub: () => void; uid: string } | null = null;

function startLive(uid: string) {
  if (live?.uid === uid) return live;
  live?.unsub();
  let resolve!: () => void;
  let done = false;
  const ready = new Promise<void>((r) => (resolve = () => { if (!done) { done = true; served = state.cat?.builtAt ?? null; } r(); }));
  // What the pages were first drawn with: if the server's copy differs, they are told to redraw.
  let served: number | null = null;
  const state = { cat: null as Catalog | null, ready, unsub: () => {}, uid };
  state.unsub = onSnapshot(doc(db, 'catalog', 'public'), { includeMetadataChanges: true }, (snap) => {
    if (!snap.metadata.fromCache) { tally('catalog', 1); }
    state.cat = snap.exists() && (snap.data() as Catalog).v === CATALOG_VERSION ? (snap.data() as Catalog) : null;
    // Pages never wait for the server when the device already has a copy: they draw at once from it,
    // and redraw a moment later if the server's copy is newer. With no copy yet, wait for the server
    // (at most 4 s, then carry on with what there is).
    if (!snap.metadata.fromCache || state.cat || !navigator.onLine) resolve();
    else setTimeout(resolve, 4000);
    if (done && !snap.metadata.fromCache && (state.cat?.builtAt ?? null) !== served) {
      served = state.cat?.builtAt ?? null;
      window.dispatchEvent(new CustomEvent('classwork-changed'));
    }
  }, () => { resolve(); if (live === state) live = null; }); // listener stopped (signed out, rules): start again next time
  setTimeout(resolve, 8000); // never wait for ever (offline): fall back
  live = state;
  return state;
}
// A different person signs in on this device (or nobody): drop the old listener and its copy.
onAuthStateChanged(auth, (u) => { if (live && live.uid !== u?.uid) stopCatalog(); });

/** The catalog, or null if the teacher's device has not written one yet (callers then read the collections). */
export async function getCatalog(): Promise<Catalog | null> {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const l = startLive(uid);
  await l.ready;
  return l.cat;
}

/** Stop listening (sign out). */
export function stopCatalog() { live?.unsub(); live = null; }

/* ---------- Teacher: keep it current ---------- */

/**
 * After a teacher saves or deletes one item: update just that item in the catalog
 * (one read and one write), so learners see it within seconds.
 */
let queue: Promise<void> = Promise.resolve();
export function catalogPut(kind: CatalogKind, id: string, item: Record<string, unknown> | null): Promise<void> {
  // One at a time: saves made together (publish all units) must not overwrite each other.
  queue = queue.then(() => putNow(kind, id, item));
  return queue;
}
async function putNow(kind: CatalogKind, id: string, item: Record<string, unknown> | null): Promise<void> {
  try {
    const ref = doc(db, 'catalog', 'public');
    const s = await getDoc(ref);
    const cat = s.exists() && (s.data() as Catalog).v === CATALOG_VERSION ? (s.data() as Catalog) : null;
    if (!cat) { await rebuildCatalog(); return; }
    const wasThere = ((cat[kind] ?? []) as unknown as { id: string }[]).some((x) => x.id === id);
    const next = withEntry(cat, kind, id, item);
    await setDoc(ref, next);
    const now = ((next[kind] ?? []) as unknown as Record<string, unknown>[]).find((x) => x.id === id);
    // Learners can see it for the first time (just published): phone alerts for that class.
    if (!wasThere && now && (kind === 'lessons' || kind === 'tests' || kind === 'assignments')) void alertNew(kind, now);
  } catch (e) { console.warn('Catalog not updated; it is rebuilt next time the Teacher page opens', e); }
}

async function alertNew(kind: 'lessons' | 'tests' | 'assignments', x: Record<string, unknown>) {
  const { sendAlert } = await import('./push');
  const ids = (x.classIds as string[] | undefined) ?? (x.classKey ? [String(x.classKey)] : []);
  // Lessons for one year (and every class) go to that year only.
  const audience = !ids.length && kind === 'lessons' && Number(x.year) ? [`year:${Number(x.year)}`] : ids;
  const id = String(x.id);
  const msg = kind === 'lessons'
    ? { title: `New lesson: ${x.title}`, body: String(x.summary ?? ''), url: `/lessons/${id}` }
    : kind === 'tests'
      ? { title: `New test: ${x.title}`, body: `${x.questionCount} questions, ${x.totalMarks} marks${Number(x.timeLimitMin) ? `, ${x.timeLimitMin} minutes` : ''}`, url: `/tests/${id}` }
      : { title: `New assignment: ${x.title}`, body: `${x.maxMarks} marks${x.dueAt ? `, due ${new Date(Number(x.dueAt)).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` : ''}`, url: `/assignments/${id}` };
  await sendAlert({ audience }, { ...msg, tag: `new-${kind}-${id}` });
}

let timer: ReturnType<typeof setTimeout> | null = null;
/** Bigger changes (new classes, the curriculum seeded): rebuild the whole catalog a moment later. */
export function catalogDirty() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; void rebuildCatalog().catch((e) => console.warn('Catalog not rebuilt', e)); }, 1500);
}
// Closing the tab straight after a change: rebuild now rather than wait for the next visit.
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => { if (timer) { clearTimeout(timer); timer = null; void rebuildCatalog().catch(() => undefined); } });

/** Teacher: read every collection once and write the catalog. */
export async function rebuildCatalog(): Promise<void> {
  const [{ listLessons }, { listAssessments }, { listAssignments }, { listUnits, listMaterials }, { listClasses }, { listNotices }] = await Promise.all([
    import('./lessons'), import('./assessments'), import('./assignments'), import('./units'), import('./classes'), import('./notices'),
  ]);
  const ref = doc(db, 'catalog', 'public');
  const [lessons, tests, assignments, units, materials, classes, notices, prevSnap] = await Promise.all([
    listLessons(), listAssessments(), listAssignments(), listUnits(), listMaterials(true), listClasses(true), listNotices().catch(() => []), getDoc(ref).catch(() => null),
  ]);
  const faq = await import('./questions').then((q) => q.sharedFaq()).catch(() => []);
  const prev = prevSnap?.exists() && (prevSnap.data() as Catalog).v === CATALOG_VERSION ? (prevSnap.data() as Catalog) : null;
  await setDoc(ref, buildCatalog({ lessons, tests, assignments, units, materials, classes, notices, faq }, Date.now(), prev));
}

/** Teacher page opened: make sure the catalog exists and is current (once per browser session). */
export async function ensureCatalog() {
  // Each save already updates its own item (catalogPut), so a full rebuild is only a repair: at most every
  // 12 hours, and only once the page is showing (it downloads every lesson, test and assignment).
  const KEY = 'wassce.catalog.rebuiltAt';
  try { if (Date.now() - Number(localStorage.getItem(KEY) ?? 0) < 12 * 3600_000) return; localStorage.setItem(KEY, String(Date.now())); } catch { /* ignore */ }
  await new Promise((r) => setTimeout(r, 6000));
  await rebuildCatalog().catch((e) => { console.warn('Catalog not rebuilt', e); try { localStorage.removeItem(KEY); } catch { /* ignore */ } });
}
