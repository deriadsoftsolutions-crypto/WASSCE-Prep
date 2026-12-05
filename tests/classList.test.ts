import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameFromLine, namesFromText, randomPin, sameName, surnameLast, tidyWord } from '../src/lib/classList.ts';

test('names from typical class-list lines', () => {
  assert.equal(nameFromLine('1. OWUSU AMA SERWAA'), 'Owusu Ama Serwaa');
  assert.equal(nameFromLine('12  Mensah Kofi   0123456789   M'), 'Mensah Kofi');
  assert.equal(nameFromLine('3 | ASANTE-MENSAH Yaw | F | 2 Sci A'), null); // class column words make it ambiguous: skipped
  assert.equal(nameFromLine('3 | ASANTE-MENSAH Yaw | F'), 'Asante-Mensah Yaw');
  assert.equal(nameFromLine("004 O'NEIL AKOSUA"), "O'Neil Akosua");
  assert.equal(nameFromLine('Boateng, Esi Adwoa (F)'), 'Boateng Esi Adwoa');
});

test('headings, single words, numbers and blank lines are dropped', () => {
  for (const l of ['S/N NAME GENDER', 'KOASE STEM SENIOR HIGH/TECHNICAL SCHOOL', 'FORM 2 SCIENCE A', 'CLASS LIST 2026/2027', 'Total: 45', '', '   ', 'Page 1 of 2', 'AMA', '0244123456'])
    assert.equal(nameFromLine(l), null, l);
});

test('a whole list: in order, without repeats', () => {
  const text = 'KOASE STEM SHS\nCLASS LIST: 2 SCI A\nNO NAME GENDER\n1 OWUSU AMA F\n2 MENSAH KOFI M\n3 owusu ama F\n4 Boateng Esi F\n';
  assert.deepEqual(namesFromText(text), ['Owusu Ama', 'Mensah Kofi', 'Boateng Esi']);
});

test('helpers', () => {
  assert.equal(tidyWord('McDONALD'), 'McDONALD'); // mixed case kept as written
  assert.equal(surnameLast('Owusu Ama Serwaa'), 'Ama Serwaa Owusu');
  assert.ok(sameName('Ama Owusu', 'OWUSU  ama'));
  assert.ok(!sameName('Ama Owusu', 'Ama Mensah'));
  // 0.0123456 -> 111111 (all one digit: skipped), 0.025 -> 122500, ...
  let i = 0; const seq = [0.0123456, 0.025];
  assert.equal(randomPin(() => seq[i++]), '122500');
  for (let k = 0; k < 200; k++) assert.match(randomPin(), /^[1-9]\d{5}$/);
});
