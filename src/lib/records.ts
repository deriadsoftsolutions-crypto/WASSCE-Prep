/**
 * Assessment records (teacher's markbook): every learner of a class against every assessment set for it,
 * on the site (tests, assignments) or on paper (marks the teacher types in). Pure, so it is unit tested.
 */
import { audienceOf, inAudience, learnerClassId, type ClassInfo } from './audience';

export type RecordKind = 'test' | 'assignment' | 'paper';

export interface RecordColumn {
  kind: RecordKind;
  id: string;
  title: string;
  /** Short label for paper work ("Class test", "Practical", ...); 'Test' / 'Assignment' for site work. */
  type: string;
  max: number;
  /** When it happened: the paper date, a test's closing (or creation) date, an assignment's due (or creation) date. */
  date: number;
  href: string;
}

/**
 * One cell. `mark` is what counts: a released test result, an assignment mark, a paper mark.
 * `auto` is a submitted test's auto-marked part while the result is not released yet.
 */
export type RecordCell =
  | { state: 'mark'; mark: number }
  | { state: 'pending'; auto: number | null }
  | { state: 'submitted' }
  | { state: 'absent' }
  | { state: 'missing' };

export interface RecordRow {
  id: string;
  name: string;
  cells: RecordCell[];
  /** Sum of marks over the columns that have a mark, and the sum of their maximums. */
  got: number;
  outOf: number;
  /** Percent over marked columns (null when nothing is marked yet). */
  percent: number | null;
  /** Columns with nothing from this learner (not absent, not submitted). */
  missing: number;
}

export interface PaperRecord {
  id: string;
  title: string;
  type: string;
  classIds: string[];
  maxMarks: number;
  date: number;
  /** learner uid -> mark */
  marks: Record<string, number>;
  /** learner uids marked absent */
  absent: string[];
  note: string;
  createdAt: number;
}

export const PAPER_TYPES = ['Class test', 'Exercise', 'Practical', 'Project', 'Homework', 'Mid-semester exam', 'End of semester exam', 'Other'];

interface SiteTest { id: string; title: string; totalMarks: number; closesAt: number | null; createdAt: number; published: boolean; classIds?: string[]; classKey?: string }
interface SiteAssignment { id: string; title: string; maxMarks: number; dueAt: number | null; createdAt: number; published: boolean; classIds?: string[]; classKey?: string }

export interface RecordsInput {
  cls: ClassInfo;
  learners: { id: string; name: string; className: string; classId?: string; year?: number }[];
  tests: SiteTest[];
  assignments: SiteAssignment[];
  paper: PaperRecord[];
  attempts: { assessmentId: string; learnerId: string }[];
  results: { assessmentId: string; learnerId: string; total: number }[];
  subs: { assignmentId: string; learnerId: string }[];
  feedback: { assignmentId: string; learnerId: string; mark: number }[];
  /** Auto-marked part of a submitted test, when known: `${testId}/${learnerId}` -> marks. */
  auto?: Record<string, number>;
  /** Tests with no written questions: the auto-marked score is the whole mark, released or not. */
  autoComplete?: string[];
}

const forClass = (item: { classIds?: string[]; classKey?: string }, c: ClassInfo) => inAudience(audienceOf(item), { classId: c.id, year: c.year });

export function buildRecords(x: RecordsInput): { columns: RecordColumn[]; rows: RecordRow[] } {
  const c = x.cls;
  const columns: RecordColumn[] = [
    ...x.tests.filter((t) => t.published && forClass(t, c)).map((t) => ({
      kind: 'test' as const, id: t.id, title: t.title, type: 'Test', max: t.totalMarks, date: t.closesAt ?? t.createdAt, href: `/teacher#tests`,
    })),
    ...x.assignments.filter((a) => a.published && forClass(a, c)).map((a) => ({
      kind: 'assignment' as const, id: a.id, title: a.title, type: 'Assignment', max: a.maxMarks, date: a.dueAt ?? a.createdAt, href: `/teacher#assignments`,
    })),
    ...x.paper.filter((p) => p.classIds.includes(c.id) || p.classIds.includes(`year:${c.year}`)).map((p) => ({
      kind: 'paper' as const, id: p.id, title: p.title, type: p.type, max: p.maxMarks, date: p.date, href: '',
    })),
  ].sort((a, b) => a.date - b.date || a.title.localeCompare(b.title));

  const key = (a: string, b: string) => `${a}/${b}`;
  const attempted = new Set(x.attempts.map((a) => key(a.assessmentId, a.learnerId)));
  const result = new Map(x.results.map((r) => [key(r.assessmentId, r.learnerId), r.total]));
  const submitted = new Set(x.subs.map((s) => key(s.assignmentId, s.learnerId)));
  const marked = new Map(x.feedback.map((f) => [key(f.assignmentId, f.learnerId), f.mark]));
  const paper = new Map(x.paper.map((p) => [p.id, p]));

  const people = x.learners
    .filter((l) => learnerClassId(l) === c.id || (c.aliases ?? []).includes(learnerClassId(l)))
    .sort((a, b) => a.name.localeCompare(b.name));

  const rows = people.map((l) => {
    const cells: RecordCell[] = columns.map((col) => {
      const k = key(col.id, l.id);
      if (col.kind === 'test') {
        if (result.has(k)) return { state: 'mark', mark: result.get(k)! };
        if (attempted.has(k)) {
          const auto = x.auto?.[k];
          if (auto !== undefined && x.autoComplete?.includes(col.id)) return { state: 'mark', mark: auto };
          return { state: 'pending', auto: auto ?? null };
        }
        return { state: 'missing' };
      }
      if (col.kind === 'assignment') {
        if (marked.has(k)) return { state: 'mark', mark: marked.get(k)! };
        if (submitted.has(k)) return { state: 'submitted' };
        return { state: 'missing' };
      }
      const p = paper.get(col.id)!;
      if (typeof p.marks[l.id] === 'number') return { state: 'mark', mark: p.marks[l.id] };
      if (p.absent.includes(l.id)) return { state: 'absent' };
      return { state: 'missing' };
    });
    let got = 0; let outOf = 0; let missing = 0;
    cells.forEach((cell, i) => {
      if (cell.state === 'mark') { got += cell.mark; outOf += columns[i].max; }
      if (cell.state === 'missing') missing += 1;
    });
    return { id: l.id, name: l.name, cells, got, outOf, missing, percent: outOf ? Math.round((got / outOf) * 1000) / 10 : null };
  });
  return { columns, rows };
}

/** Text for one cell, the same on screen and in the spreadsheet. */
export function cellText(cell: RecordCell): string {
  switch (cell.state) {
    case 'mark': return String(Math.round(cell.mark * 10) / 10);
    case 'pending': return cell.auto === null ? 'To mark' : `${cell.auto} (to mark)`;
    case 'submitted': return 'To mark';
    case 'absent': return 'Absent';
    default: return '';
  }
}

/** The spreadsheet: one row per learner, one column per assessment, then the totals. */
export function recordsCsvRows(cls: ClassInfo, g: { columns: RecordColumn[]; rows: RecordRow[] }): string[][] {
  const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  return [
    ['Class', cls.name, ...g.columns.map(() => '')],
    ['Learner', ...g.columns.map((c) => `${c.title} (${c.type}, ${day(c.date)}, /${c.max})`), 'Marks', 'Out of', 'Percent', 'Missing'],
    ...g.rows.map((r) => [r.name, ...r.cells.map(cellText), String(r.got), String(r.outOf), r.percent === null ? '' : String(r.percent), String(r.missing)]),
  ];
}
