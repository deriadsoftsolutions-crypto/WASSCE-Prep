import { test } from 'node:test';
import assert from 'node:assert/strict';
import { birthdayNotes, checkDob, isBirthdayToday, monthDay } from '../src/lib/birthdays.ts';

test('month and day only', () => { assert.equal(monthDay('2009-03-14'), '03-14'); });

test('birthday today, and 29 February in other years', () => {
  assert.ok(isBirthdayToday('03-14', new Date(2027, 2, 14)));
  assert.ok(!isBirthdayToday('03-14', new Date(2027, 2, 15)));
  assert.ok(isBirthdayToday('02-29', new Date(2027, 1, 28)), 'not a leap year: on the 28th');
  assert.ok(!isBirthdayToday('02-29', new Date(2028, 1, 28)), 'leap year: on the 29th');
  assert.ok(isBirthdayToday('02-29', new Date(2028, 1, 29)));
});

test('a sensible date of birth', () => {
  const now = new Date(2026, 10, 30);
  assert.equal(checkDob('2010-05-01', now), '');
  assert.match(checkDob('2010-02-30', now), /does not exist/);
  assert.match(checkDob('2024-01-01', now), /Check the year/);
  assert.match(checkDob('1980-01-01', now), /Check the year/);
  assert.match(checkDob('', now), /Choose/);
});

test('notes: classmates today, the learner\'s own, nobody else', () => {
  const now = new Date(2027, 2, 14, 9);
  const notes = birthdayNotes({
    a: { name: 'Ama Boateng', md: '03-14' }, k: { name: 'Kofi Mensah', md: '03-14' }, y: { name: 'Yaw Darko', md: '06-01' },
  }, { id: 'k', name: 'Kofi Mensah' }, now);
  assert.deepEqual(notes.map((n) => n.title), ['Happy birthday, Kofi!', 'It is Ama Boateng\'s birthday today']);
  assert.ok(notes.every((n) => n.kind === 'birthday' && !/\b(19|20)\d\d\b/.test(n.title + n.body)), 'never the year or age');
  assert.ok(notes[1].id.endsWith(':2027'), 'a new notice each year');
});
