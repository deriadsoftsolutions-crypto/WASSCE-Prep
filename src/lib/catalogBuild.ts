/** Building the learners' catalog (pure: no Firebase here, so it can be unit tested). See firebase/catalog.ts. */
import type { Lesson } from '../firebase/lessons';
import type { Assessment } from '../firebase/assessments';
import type { Assignment } from '../firebase/assignments';
import type { Material, Unit } from '../firebase/units';
import type { ClassInfo } from './audience';

export const CATALOG_VERSION = 1;

/** A question the teacher answered and shared with a class (never with the learner's name). */
export interface Faq { id: string; question: string; answer: string; lessonId: string; lessonTitle: string; unitId: string; classIds: string[]; answeredAt: number }

/** A teacher's notice to learners (Teacher page, Notices). */
export interface Notice { id: string; title: string; body: string; link?: string; classIds: string[]; createdAt: number; by: string }
export type LessonSummary = Omit<Lesson, 'blocks'> & { blocks: []; blockCount: number };
export interface Catalog {
  v: number;
  builtAt: number;
  lessons: LessonSummary[];
  tests: Assessment[];
  assignments: Assignment[];
  units: Unit[];
  materials: Material[];
  /** The school's classes (names for "Set for 2 Sci A" labels); sign-in reads the classes collection itself. */
  classes: ClassInfo[];
  /** The teacher's notices (newest 40). Older catalogs have none. */
  notices?: Notice[];
  /** Answers the teacher shared with classes (Ask the teacher). Older catalogs have none. */
  faq?: Faq[];
}
// Every catalog item also carries `addedAt`: when learners could first see it (for "New" in notifications).

export type CatalogKind = 'lessons' | 'tests' | 'assignments' | 'units' | 'materials' | 'notices' | 'faq';
const strip = <T>(x: T) => JSON.parse(JSON.stringify(x)) as T; // no undefined values (Firestore refuses them)

/** What the catalog keeps for one item, or null if learners must not see it (draft, teacher-only). */
export function catalogEntry(kind: CatalogKind, item: Record<string, unknown>): Record<string, unknown> | null {
  if (kind === 'notices' || kind === 'faq') return strip(item);
  if (!item.published) return null;
  if (kind === 'materials' && item.audience !== 'learners') return null;
  if (kind === 'lessons') {
    const { blocks, ...rest } = item as unknown as Lesson;
    return strip({ ...rest, blocks: [], blockCount: (blocks ?? []).length });
  }
  return strip(item);
}

/** Replace (or remove, with item = null) one item in a catalog: what a teacher's save does. Pure. */
export function withEntry(cat: Catalog, kind: CatalogKind, id: string, item: Record<string, unknown> | null, now = Date.now()): Catalog {
  const all = ((cat[kind] ?? []) as unknown as Record<string, unknown>[]);
  const before = all.find((x) => x.id === id);
  const list = all.filter((x) => x.id !== id);
  const e = item ? catalogEntry(kind, { ...item, id, addedAt: (before?.addedAt as number | undefined) ?? now }) : null;
  const next = e ? [...list, e] : list;
  return { ...cat, builtAt: now, [kind]: kind === 'notices' ? keepNewest(next) : next } as Catalog;
}
const keepNewest = (list: Record<string, unknown>[]) => [...list].sort((a, b) => Number(b.createdAt) - Number(a.createdAt)).slice(0, 40);

/** Build the catalog from full lists (pure; used by the teacher's device and the unit tests). */
export function buildCatalog(all: { lessons: Lesson[]; tests: Assessment[]; assignments: Assignment[]; units: Unit[]; materials: Material[]; classes?: ClassInfo[]; notices?: Notice[]; faq?: Faq[] }, now = Date.now(), prev?: Catalog | null): Catalog {
  // Keep when each item first reached learners; items new to the catalog date from their creation.
  // (Items already listed before addedAt existed keep their own date, so nothing old shows up as "new".)
  const addedAt = (kind: CatalogKind, x: Record<string, unknown>) => {
    const was = ((prev?.[kind] ?? []) as unknown as Record<string, unknown>[]).find((p) => p.id === x.id);
    if (was) return was.addedAt ?? x.updatedAt ?? x.createdAt ?? now;
    return prev ? now : x.updatedAt ?? x.createdAt ?? now;
  };
  const keep = <T>(kind: CatalogKind, list: T[]) => list.map((x) => catalogEntry(kind, { ...(x as unknown as Record<string, unknown>), addedAt: addedAt(kind, x as unknown as Record<string, unknown>) })).filter((x): x is Record<string, unknown> => !!x) as unknown as never[];
  return {
    v: CATALOG_VERSION,
    builtAt: now,
    lessons: keep('lessons', all.lessons),
    tests: keep('tests', all.tests),
    assignments: keep('assignments', all.assignments),
    units: keep('units', all.units),
    materials: keep('materials', all.materials),
    classes: (all.classes ?? []).map(({ id, name, year, retired }) => ({ id, name, year, retired: !!retired })),
    notices: keepNewest(keep('notices', all.notices ?? [])) as unknown as Notice[],
    faq: keep('faq', all.faq ?? []) as unknown as Faq[],
  };
}
