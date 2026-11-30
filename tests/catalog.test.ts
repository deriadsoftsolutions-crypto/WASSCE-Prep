import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCatalog } from '../src/lib/catalogBuild.ts';

const lesson = (id: string, published: boolean) => ({ id, title: id, topicId: 6, year: 3, unitId: 'u3-3-2', classKey: '', className: '', classIds: [], summary: 's', blocks: [{ type: 'text' as const, md: 'x' }, { type: 'text' as const, md: 'y' }], published, createdAt: 1, updatedAt: 2 });

test('catalog keeps only published items, without lesson bodies', () => {
  const cat = buildCatalog({
    lessons: [lesson('a', true), lesson('b', false)],
    tests: [{ id: 't1', published: true } as never, { id: 't2', published: false } as never],
    assignments: [{ id: 'x', published: false } as never],
    units: [{ id: 'u1', published: true } as never, { id: 'u2', published: false } as never],
    materials: [{ id: 'm1', published: true, audience: 'learners' } as never, { id: 'm2', published: true, audience: 'teachers' } as never],
    classes: [{ id: '3scia', name: '3 Sci A', year: 3, aliases: ['old'] }],
  }, 123);
  assert.equal(cat.builtAt, 123);
  assert.deepEqual(cat.lessons.map((l) => [l.id, l.blocks.length, l.blockCount]), [['a', 0, 2]]);
  assert.deepEqual(cat.tests.map((t) => t.id), ['t1']);
  assert.equal(cat.assignments.length, 0);
  assert.deepEqual(cat.units.map((u) => u.id), ['u1']);
  assert.deepEqual(cat.materials.map((m) => m.id), ['m1'], 'teacher-only materials never reach learners');
  assert.deepEqual(cat.classes, [{ id: '3scia', name: '3 Sci A', year: 3, retired: false }], 'no login aliases in the catalog');
});

test('catalog stays well under the 1 MB document limit for a full year of content', () => {
  const many = Array.from({ length: 120 }, (_, i) => lesson(`l${i}`, true));
  const tests = Array.from({ length: 120 }, (_, i) => ({ id: `t${i}`, title: 'Python 3 check: making decisions', instructions: 'x'.repeat(400), classIds: ['year:3'], published: true }) as never);
  const asg = Array.from({ length: 120 }, (_, i) => ({ id: `a${i}`, title: 'Practical', instructions: 'y'.repeat(2500), classIds: ['3scia'], published: true }) as never);
  const units = Array.from({ length: 21 }, (_, i) => ({ id: `u${i}`, published: true, outcomes: ['o'.repeat(300)], indicators: ['i'.repeat(300), 'j'.repeat(300)], summary: 's'.repeat(300) }) as never);
  const size = JSON.stringify(buildCatalog({ lessons: many, tests, assignments: asg, units, materials: [] })).length;
  assert.ok(size < 600_000, `catalog is ${size} bytes`);
});

import { withEntry } from '../src/lib/catalogBuild.ts';
test('a teacher save updates one item; unpublishing or deleting removes it', () => {
  const base = buildCatalog({ lessons: [lesson('a', true)], tests: [], assignments: [], units: [], materials: [] }, 1);
  const added = withEntry(base, 'tests', 't1', { title: 'Check', published: true }, 2);
  assert.deepEqual(added.tests.map((t) => t.id), ['t1']);
  assert.equal(added.builtAt, 2);
  const edited = withEntry(added, 'tests', 't1', { title: 'Check v2', published: true }, 3);
  assert.deepEqual(edited.tests.map((t) => t.title), ['Check v2'], 'replaced, not duplicated');
  assert.equal(withEntry(edited, 'tests', 't1', { title: 'Check v2', published: false }).tests.length, 0, 'unpublished: gone');
  assert.equal(withEntry(edited, 'tests', 't1', null).tests.length, 0, 'deleted: gone');
  const les = withEntry(base, 'lessons', 'a', { ...lesson('a', true), title: 'New title' });
  assert.deepEqual(les.lessons.map((l) => [l.title, l.blocks.length, l.blockCount]), [['New title', 0, 2]], 'lesson bodies never in the catalog');
});

test('addedAt: when learners could first see an item (drives "New" notifications)', () => {
  const first = buildCatalog({ lessons: [], tests: [{ id: 't1', published: true, createdAt: 5 } as never], assignments: [], units: [], materials: [] }, 100);
  assert.equal(first.tests[0].addedAt, 5, 'first catalog ever: the item date');
  const again = buildCatalog({ lessons: [], tests: [{ id: 't1', published: true, createdAt: 5 } as never, { id: 't2', published: true, createdAt: 6 } as never], assignments: [], units: [], materials: [] }, 200, first);
  assert.deepEqual(again.tests.map((t) => [t.id, t.addedAt]), [['t1', 5], ['t2', 200]], 'kept, and new ones date from the rebuild');
  const edited = withEntry(again, 'tests', 't1', { published: true, title: 'v2' }, 300);
  assert.equal(edited.tests.find((t) => t.id === 't1')!.addedAt, 5, 'editing does not make it new again');
  const published = withEntry(again, 'tests', 't9', { published: true }, 400);
  assert.equal(published.tests.find((t) => t.id === 't9')!.addedAt, 400);
  const old = { ...first, tests: [{ id: 't1', published: true, createdAt: 5 }] } as never;
  assert.equal(buildCatalog({ lessons: [], tests: [{ id: 't1', published: true, createdAt: 5 } as never], assignments: [], units: [], materials: [] }, 999, old).tests[0].addedAt, 5, 'old catalogs without addedAt: no flood of new');
});

test('shared answers (faq): added, changed, removed when unshared', () => {
  const base = buildCatalog({ lessons: [], tests: [], assignments: [], units: [], materials: [], faq: [{ id: 'q1', question: 'Q?', answer: 'A.', lessonId: 'l1', lessonTitle: 'L', unitId: 'u', classIds: ['2scia'], answeredAt: 5 }] }, 10);
  assert.equal(base.faq!.length, 1);
  assert.ok(!JSON.stringify(base.faq).includes('learnerName'), 'never a name');
  const edited = withEntry(base, 'faq', 'q1', { question: 'Q?', answer: 'Better answer.', classIds: ['year:2'] }, 20);
  assert.deepEqual(edited.faq!.map((f) => f.answer), ['Better answer.']);
  assert.equal(withEntry(edited, 'faq', 'q1', null).faq!.length, 0);
});
