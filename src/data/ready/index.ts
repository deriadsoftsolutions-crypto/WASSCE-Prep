/**
 * Ready-made lessons, tests and assignments a teacher adds with one tap (Teacher > Lessons, Tests, Assignments).
 * Each is saved as an ordinary draft. One file per lesson (or per key assessment); add new files to the lists below,
 * in teaching order. Decks and files they link to live in public/teaching/<key>/ (see scripts/decks/README.md).
 */
import curriculum from '../curriculum.json';
import * as python1 from './python-1';
import * as python2 from './python-2';
import * as python3 from './python-3';
import * as python4 from './python-4';
import * as fa1Key from './fa1-key';
import * as society1 from './society-1';
import * as society2 from './society-2';
import { stem2ClassTest1 } from './stem2-class-test-1';
export type { ReadyAssignment, ReadyLesson, ReadyTest } from './types';
import type { ReadyAssignment, ReadyLesson, ReadyTest } from './types';

export const READY_LESSONS: ReadyLesson[] = [python1.lesson, python2.lesson, python3.lesson, python4.lesson, society1.lesson, society2.lesson];
export const READY_TESTS: ReadyTest[] = [python1.test, python2.test, fa1Key.keyWritten, python3.test, python4.test, python4.keyCase, society1.test, society2.test, stem2ClassTest1];
export const READY_ASSIGNMENTS: ReadyAssignment[] = [python1.practical, python2.practical, fa1Key.keyPractical, python3.practical, python4.practical, society1.presentation, society1.edubot, society1.article, society2.research, society2.application, society2.trends];

/** "STEM 3, 3.3.2 Robot programming" style heading for a unit, from the curriculum. */
export function unitLabel(unitId: string): string {
  const u = (curriculum.units as { code: string; year: number; subStrand: string }[]).find((x) => `u${x.code.replace(/\./g, '-')}` === unitId);
  return u ? `STEM ${u.year}, ${u.code} ${u.subStrand}` : unitId;
}
