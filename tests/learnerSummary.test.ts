import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageOn, learnerSummary } from '../src/lib/learnerSummary.ts';

const NOW = Date.UTC(2026, 11, 2);
const me = { classId: '2scia', className: '2 Sci A', year: 2 };
const T = (id: string, extra = {}) => ({ id, title: id, classIds: ['year:2'], published: true, opensAt: null, closesAt: null, totalMarks: 20, ...extra });
const A = (id: string, extra = {}) => ({ id, title: id, classIds: ['2scia'], published: true, dueAt: null, maxMarks: 10, ...extra });

test('statuses and averages', () => {
  const s = learnerSummary(
    [T('t1'), T('t2'), T('t3', { closesAt: NOW - 1 }), T('t4', { classIds: ['year:3'] }), T('t5', { opensAt: NOW + 1000 }), T('t6', { classIds: ['year:3'] })],
    [A('a1'), A('a2'), A('a3', { dueAt: NOW - 1 }), A('a4', { dueAt: NOW + 1 }), A('a5', { classIds: ['2scib'] })],
    me,
    {
      results: { t1: { total: 15, max: 20, releasedAt: NOW - 50 } }, attempts: { t1: { submittedAt: NOW - 100 }, t2: { submittedAt: NOW - 90 }, t4: { submittedAt: NOW - 80 } }, starts: {},
      submissions: { a1: { submittedAt: NOW - 10, late: true }, a2: { submittedAt: NOW - 20, late: false } }, feedback: { a1: { mark: 5, maxMarks: 10, comment: 'ok', markedAt: NOW } },
    }, NOW);
  const st = Object.fromEntries(s.tests.map((t) => [t.id, t.status]));
  assert.deepEqual(st, { t1: 'released', t2: 'to-mark', t3: 'missed', t4: 'to-mark', t5: 'upcoming' });
  assert.equal(s.tests.find((t) => t.id === 't4')!.outside, true);
  const as = Object.fromEntries(s.assignments.map((a) => [a.id, a.status]));
  assert.deepEqual(as, { a1: 'marked', a2: 'to-mark', a3: 'missing', a4: 'not-yet' });
  assert.equal(s.testAvg, 75); assert.equal(s.asgAvg, 50);
  assert.equal(s.missing, 1); assert.equal(s.late, 1); assert.equal(s.toMark, 3);
  assert.equal(s.testsSet, 3); assert.equal(s.testsDone, 3); assert.equal(s.handedIn, 2); assert.equal(s.asgSet, 4);
});

test('age', () => {
  assert.equal(ageOn('2010-12-02', new Date(2026, 11, 2)), 16);
  assert.equal(ageOn('2010-12-03', new Date(2026, 11, 2)), 15);
  assert.equal(ageOn('', new Date()), null);
});
