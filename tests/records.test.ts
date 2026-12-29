import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRecords, cellText, recordsCsvRows } from '../src/lib/records.ts';

const cls = { id: '2scib', name: '2SCIB', year: 2 as const };
const learners = [
  { id: 'u1', name: 'Yaw', className: '2SCIB', classId: '2scib', year: 2 },
  { id: 'u2', name: 'Ama', className: '2SCIB', classId: '2scib', year: 2 },
  { id: 'u3', name: 'Kofi', className: '2SCIA', classId: '2scia', year: 2 },
];
const base = { published: true, createdAt: 1 };

test('records: columns for the class only, by date, with every kind of cell and totals', () => {
  const g = buildRecords({
    cls, learners,
    tests: [
      { ...base, id: 't1', title: 'Quiz', totalMarks: 10, closesAt: 300, classIds: ['year:2'] },
      { ...base, id: 't2', title: 'Written', totalMarks: 20, closesAt: 400, classIds: ['2scib'] },
      { ...base, id: 'tx', title: 'Other class', totalMarks: 10, closesAt: 100, classIds: ['2scia'] },
      { ...base, id: 'td', title: 'Draft', totalMarks: 10, closesAt: 100, published: false },
    ],
    assignments: [{ ...base, id: 'a1', title: 'Essay', maxMarks: 20, dueAt: 200, classIds: [] }],
    paper: [{ id: 'p1', title: 'Paper test', type: 'Class test', classIds: ['2scib'], maxMarks: 30, date: 500, marks: { u1: 15 }, absent: ['u2'], note: '', createdAt: 1 }],
    attempts: [{ assessmentId: 't1', learnerId: 'u1' }, { assessmentId: 't1', learnerId: 'u2' }, { assessmentId: 't2', learnerId: 'u1' }],
    results: [{ assessmentId: 't1', learnerId: 'u2', total: 4 }],
    subs: [{ assignmentId: 'a1', learnerId: 'u1' }, { assignmentId: 'a1', learnerId: 'u2' }],
    feedback: [{ assignmentId: 'a1', learnerId: 'u2', mark: 16 }],
    auto: { 't1/u1': 8, 't2/u1': 6 }, autoComplete: ['t1'],
  });
  assert.deepEqual(g.columns.map((c) => c.id), ['a1', 't1', 't2', 'p1']);
  assert.deepEqual(g.rows.map((r) => r.name), ['Ama', 'Yaw']);
  const [ama, yaw] = g.rows;
  assert.deepEqual(yaw.cells.map(cellText), ['To mark', '8', '6 (to mark)', '15']);
  assert.deepEqual(ama.cells.map(cellText), ['16', '4', '', 'Absent']);
  assert.equal(yaw.got, 23); assert.equal(yaw.outOf, 40); assert.equal(yaw.percent, 57.5); assert.equal(yaw.missing, 0);
  assert.equal(ama.got, 20); assert.equal(ama.outOf, 30); assert.equal(ama.missing, 1);
  const csv = recordsCsvRows(cls, g);
  assert.equal(csv[1][0], 'Learner'); assert.equal(csv[1].length, 1 + 4 + 4);
  assert.equal(csv[3][0], 'Yaw'); assert.equal(csv[3][7], '57.5');
});
