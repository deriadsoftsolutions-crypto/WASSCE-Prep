import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildNotes, freshSeen, isUnread, markRead, timeAgo } from '../src/lib/notes.ts';

const DAY = 86_400_000;
const now = 1_800_000_000_000;
const me = { classId: '2scia', className: '2 Sci A', year: 2 };
const empty = { submissions: {}, feedback: {}, starts: {}, attempts: {}, results: {} };
const cat = {
  v: 1, builtAt: now, units: [], materials: [], classes: [],
  lessons: [{ id: 'l1', title: 'Robots and society 1', summary: 'Impacts', year: 2, classIds: [], addedAt: now - DAY }, { id: 'l3', title: 'Python 1', summary: '', year: 3, classIds: [], addedAt: now - DAY }],
  tests: [{ id: 't1', title: 'Society check', classIds: ['year:2'], questionCount: 12, totalMarks: 20, timeLimitMin: 30, closesAt: now + DAY, opensAt: null, addedAt: now - 2 * DAY },
    { id: 't2', title: 'Other class test', classIds: ['2scib'], questionCount: 5, totalMarks: 5, timeLimitMin: 0, closesAt: null, opensAt: null, addedAt: now - DAY }],
  assignments: [{ id: 'a1', title: 'EduBot', classIds: ['2scia'], maxMarks: 20, dueAt: now + 3 * 3600_000, addedAt: now - 40 * DAY },
    { id: 'a2', title: 'Article', classIds: [], maxMarks: 20, dueAt: now - 2 * DAY, addedAt: now - 5 * DAY }],
  notices: [{ id: 'n1', title: 'No class on Friday', body: 'Sports day.', classIds: ['year:2'], createdAt: now - 3600_000, by: 'Mr Addoh' },
    { id: 'n2', title: 'For 3 Sci A', body: 'x', classIds: ['3scia'], createdAt: now - 60_000, by: 'Mr Addoh' }],
} as never;

test('learner notifications: notices, new work, due and overdue, only for their class and year', () => {
  const notes = buildNotes(cat, empty, me, now);
  const ids = notes.map((n) => n.id);
  assert.ok(ids.includes('notice:n1') && !ids.includes('notice:n2'), 'notice for my year only');
  assert.ok(ids.includes('new:l:l1') && !ids.includes('new:l:l3'), 'lessons of my year only');
  assert.ok(ids.includes('new:t:t1') && !ids.includes('new:t:t2'), 'tests for my class only');
  assert.ok(!ids.includes('new:a:a1'), 'older than 30 days is not new');
  assert.ok(ids.some((i) => i.startsWith('due:t:t1')), 'test closing within two days');
  assert.ok(ids.some((i) => i.startsWith('due:a:a1')), 'assignment due within two days');
  assert.ok(ids.some((i) => i.startsWith('late:a:a2')), 'overdue in the last week');
  assert.deepEqual(notes.map((n) => n.at), [...notes.map((n) => n.at)].sort((a, b) => b - a), 'newest first');
});

test('handed in or taken: no reminders; marks and results appear', () => {
  const work = {
    ...empty,
    submissions: { a1: { submittedAt: now - 60_000 }, a2: { submittedAt: now - DAY } },
    attempts: { t1: { submittedAt: now - 60_000 } },
    feedback: { a2: { mark: 17, maxMarks: 20, comment: 'Good use of examples.', markedAt: now - 600_000 } },
    results: { t1: { total: 15, max: 20, releasedAt: now - 120_000 } },
  } as never;
  const notes = buildNotes(cat, work, me, now);
  assert.ok(!notes.some((n) => n.kind === 'due'));
  const marked = notes.find((n) => n.kind === 'marked')!;
  assert.equal(marked.title, 'Marked: Article');
  assert.match(marked.body, /17 \/ 20\. "Good use of examples\."/);
  assert.equal(notes.find((n) => n.kind === 'result')!.title, 'Result: Society check');
});

test('read and unread kept on the device', () => {
  const notes = buildNotes(cat, empty, me, now);
  const seen = freshSeen(now);
  assert.ok(notes.every((n) => isUnread(n, seen)), 'all recent ones unread at first');
  const after = markRead(seen, notes);
  assert.ok(notes.every((n) => !isUnread(n, after)));
  const old = { id: 'x', kind: 'new' as const, at: now - 8 * DAY, title: '', body: '', href: '' };
  assert.ok(!isUnread(old, freshSeen(now)), 'older than a week: read on a new device');
  assert.equal(markRead(after, notes.slice(0, 1)).ids.length, 1, 'ids no longer shown are forgotten');
});

test('timeAgo', () => {
  assert.equal(timeAgo(now - 30_000, now), 'Just now');
  assert.equal(timeAgo(now - 5 * 60_000, now), '5 min ago');
  assert.equal(timeAgo(now - 3 * 3600_000, now), '3 h ago');
  assert.equal(timeAgo(now - 30 * 3600_000, now), 'Yesterday');
});

test('an answered question shows in the bell; a waiting one does not', () => {
  const work = { ...empty, questions: {
    q1: { id: 'q1', status: 'answered', text: 'Why does elif need a condition?', answer: 'Because elif means else if: it checks another condition.', answeredAt: now - 60_000, updatedAt: now - 60_000 },
    q2: { id: 'q2', status: 'open', text: 'Waiting one', updatedAt: now - 30_000 },
  } } as never;
  const n = buildNotes(cat, work, me, now).filter((x) => x.kind === 'answer');
  assert.equal(n.length, 1);
  assert.match(n[0].title, /^Your teacher answered: Why does elif need a condition\?/);
  assert.equal(n[0].href, '/questions');
});
