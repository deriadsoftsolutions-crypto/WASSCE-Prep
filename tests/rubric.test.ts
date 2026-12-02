import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRubric, rubricComment, shortCriterion } from '../src/lib/rubric.ts';
import { READY_ASSIGNMENTS } from '../src/data/ready/index.ts';

test('reads "Marking (n marks)" sections and numbered questions', () => {
  const r = parseRubric('Do this.\n\nMarking (10 marks)\n- Clear title (2)\n- Correct code (5)\n- Neat output (3)', 10);
  assert.deepEqual(r, [{ text: 'Clear title', max: 2 }, { text: 'Correct code', max: 5 }, { text: 'Neat output', max: 3 }]);
  const q = parseRubric('1. Describe the role. (2)\n2. List THREE impacts. (3)\nTotal: 5 marks.', 5);
  assert.equal(q?.length, 2);
  assert.equal(q?.[1].text, 'List THREE impacts.');
});

test('no rubric when the lines do not add up to the total, or there is only one line', () => {
  assert.equal(parseRubric('- A (2)\n- B (2)', 10), null);
  assert.equal(parseRubric('- A (10)', 10), null);
  assert.equal(parseRubric('Just write an essay.', 20), null);
});

test('every ready-made assignment with marking lines gets a rubric', () => {
  const missing = READY_ASSIGNMENTS.filter((a) => !parseRubric(a.instructions, a.maxMarks)).map((a) => a.key);
  // The Focal Area 1 practical has bonus marks on top of its 18, so it is marked with a single box.
  assert.deepEqual(missing, ['python-key-practical']);
});

test('comment from the rubric names strengths and things to improve', () => {
  const c = [{ text: 'Clear title and opening (2)', max: 2 }, { text: 'Correct code: runs without errors', max: 5 }, { text: 'Neat output', max: 3 }];
  const s = rubricComment(c, [2, 1, 3]);
  assert.match(s, /^Well done on neat output, and on clear title and opening\./);
  assert.match(s, /To improve: correct code\./);
  assert.equal(rubricComment(c, [2, 5, 3]), 'Excellent work: full marks on every part.');
  assert.equal(shortCriterion('Three or more realistic positive impacts'), 'three or more realistic positive impacts');
});
