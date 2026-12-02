/**
 * One learner's record for the teacher's learner profile: every test and assignment set for them (or that they did
 * anyway), with its status, and their averages. Pure: the page passes in the catalog lists and the learner's records.
 */
import { isForMe, type Me } from './audience';

interface TestLike { id: string; title: string; classIds?: string[] | null; classKey?: string | null; published?: boolean; opensAt: number | null; closesAt: number | null; totalMarks: number }
interface AsgLike { id: string; title: string; classIds?: string[] | null; classKey?: string | null; published?: boolean; dueAt: number | null; maxMarks: number }
export interface Work {
  submissions: Record<string, { submittedAt: number; late: boolean }>;
  feedback: Record<string, { mark: number; maxMarks: number; comment: string; markedAt: number }>;
  starts: Record<string, number>;
  attempts: Record<string, { submittedAt: number }>;
  results: Record<string, { total: number; max: number; releasedAt: number }>;
}

export type TestStatus = 'released' | 'to-mark' | 'started' | 'missed' | 'not-taken' | 'upcoming';
export type AsgStatus = 'marked' | 'to-mark' | 'missing' | 'not-yet';
export interface TestRow { id: string; title: string; status: TestStatus; score?: number; max: number; at?: number; outside: boolean }
export interface AsgRow { id: string; title: string; status: AsgStatus; score?: number; max: number; at?: number; late: boolean; comment?: string; dueAt: number | null; outside: boolean }
export interface Summary {
  tests: TestRow[]; assignments: AsgRow[];
  testAvg: number | null; asgAvg: number | null;
  testsDone: number; testsSet: number; handedIn: number; asgSet: number; missing: number; late: number; toMark: number;
}

const pct = (xs: { score?: number; max: number }[]) => {
  const marked = xs.filter((x) => x.score !== undefined && x.max > 0);
  return marked.length ? Math.round((marked.reduce((s, x) => s + (x.score! / x.max), 0) / marked.length) * 100) : null;
};

export function learnerSummary(tests: TestLike[], assignments: AsgLike[], me: Me, w: Work, now = Date.now()): Summary {
  const testRows: TestRow[] = tests
    .filter((t) => t.published !== false && (isForMe(t, me) || w.attempts[t.id] || w.starts[t.id] || w.results[t.id]))
    .map((t) => {
      const r = w.results[t.id], at = w.attempts[t.id], st = w.starts[t.id];
      const outside = !isForMe(t, me);
      if (r) return { id: t.id, title: t.title, status: 'released', score: r.total, max: r.max, at: at?.submittedAt ?? r.releasedAt, outside };
      if (at) return { id: t.id, title: t.title, status: 'to-mark', max: t.totalMarks, at: at.submittedAt, outside };
      if (st) return { id: t.id, title: t.title, status: t.closesAt && now > t.closesAt ? 'missed' : 'started', max: t.totalMarks, at: st, outside };
      if (t.opensAt && now < t.opensAt) return { id: t.id, title: t.title, status: 'upcoming', max: t.totalMarks, at: t.opensAt, outside };
      return { id: t.id, title: t.title, status: t.closesAt && now > t.closesAt ? 'missed' : 'not-taken', max: t.totalMarks, at: t.closesAt ?? undefined, outside };
    });
  const asgRows: AsgRow[] = assignments
    .filter((a) => a.published !== false && (isForMe(a, me) || w.submissions[a.id] || w.feedback[a.id]))
    .map((a) => {
      const s = w.submissions[a.id], f = w.feedback[a.id];
      const base = { id: a.id, title: a.title, max: a.maxMarks, dueAt: a.dueAt, late: !!s?.late, outside: !isForMe(a, me) };
      if (f) return { ...base, status: 'marked', score: f.mark, max: f.maxMarks, at: s?.submittedAt ?? f.markedAt, comment: f.comment };
      if (s) return { ...base, status: 'to-mark', at: s.submittedAt };
      return { ...base, status: a.dueAt && now > a.dueAt ? 'missing' : 'not-yet' };
    });
  const byTime = (x: { at?: number; dueAt?: number | null }) => -(x.at ?? x.dueAt ?? 0);
  testRows.sort((x, y) => byTime(x) - byTime(y));
  asgRows.sort((x, y) => byTime(x) - byTime(y));
  return {
    tests: testRows, assignments: asgRows,
    testAvg: pct(testRows), asgAvg: pct(asgRows),
    testsDone: testRows.filter((t) => t.status === 'released' || t.status === 'to-mark').length,
    testsSet: testRows.filter((t) => !t.outside && t.status !== 'upcoming').length,
    handedIn: asgRows.filter((a) => a.status === 'marked' || a.status === 'to-mark').length,
    asgSet: asgRows.filter((a) => !a.outside).length,
    missing: asgRows.filter((a) => a.status === 'missing').length,
    late: asgRows.filter((a) => a.late).length,
    toMark: asgRows.filter((a) => a.status === 'to-mark').length + testRows.filter((t) => t.status === 'to-mark').length,
  };
}

/** Age in whole years on a given day, from "YYYY-MM-DD". */
export function ageOn(dob: string, now = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob ?? '');
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < mo || (now.getMonth() + 1 === mo && now.getDate() < d)) age--;
  return age;
}
