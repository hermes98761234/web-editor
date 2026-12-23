import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TextTools, type TextToolName } from '../src/domain/services/TextTools.ts';

// "|" marks the caret, two of them mark a selection
function run(tool: TextToolName, input: string, fileName = 'a.js') {
  const start = input.indexOf('|');
  const rest = input.replace('|', '');
  const second = rest.indexOf('|');
  const value = rest.replace('|', '');
  const s = TextTools[tool]({ value, start: Math.max(start, 0), end: second === -1 ? Math.max(start, 0) : second }, { fileName, tabWidth: 4 });
  const marked = s.value.slice(0, s.end) + '|' + s.value.slice(s.end);
  return s.start === s.end ? marked : marked.slice(0, s.start) + '|' + marked.slice(s.start);
}

test('line tools', () => {
  assert.equal(run('indent', 'a|b'), '\ta|b');
  assert.equal(run('outdent', '    a|b'), 'a|b');
  assert.equal(run('swapLineUp', 'one\ntw|o'), 'tw|o\none');
  assert.equal(run('swapLineDown', 'on|e\ntwo'), 'two\non|e');
  assert.equal(run('swapLineUp', 'on|e'), 'on|e');
  assert.equal(run('duplicate', 'a|b\nc'), 'ab\na|b\nc');
  assert.equal(run('deleteLine', 'a\nb|\nc'), 'a\n|c');
  assert.equal(run('deleteLine', 'a\nb|'), 'a|');
  assert.equal(run('joinLines', 'a|\n   b\nc'), 'a b|\nc');
  assert.equal(run('insertLineBefore', '  a|'), '  |\n  a');
  assert.equal(run('insertLineAfter', '  a|\nb'), '  a\n  |\nb');
  assert.equal(run('deleteToLineStart', 'ab|cd'), '|cd');
  assert.equal(run('deleteToLineEnd', 'ab|cd\ne'), 'ab|\ne');
  assert.equal(run('transpose', 'a|b'), 'ba|');
});

test('comment toggles both ways, per file type', () => {
  assert.equal(run('toggleComment', '  x|'), '  // x|');
  assert.equal(run('toggleComment', '  // x|'), '  x|');
  assert.equal(run('toggleComment', 'x|', 'a.py'), '# x|');
  assert.equal(run('toggleComment', '<!-- x -->|', 'a.html'), 'x|');
});

test('case tools use the selection, else the word at the caret', () => {
  assert.equal(run('upperCase', 'say hel|lo now'), 'say HEL|LO now');
  assert.equal(run('titleCase', "|don't STOP|"), "|Don't Stop|");
  assert.equal(run('swapCase', '|aB|'), '|Ab|');
});

test('line sets use the selection, else the whole document', () => {
  assert.equal(run('sortLines', 'b\nA\nc\n'), '|A\nb\nc\n');
  assert.equal(run('sortLines', 'z\n|c\nb|\na'), 'z\n|b\nc|\na');
  assert.equal(run('uniqueLines', 'a\nb\na'), '|a\nb');
  assert.equal(run('reverseLines', 'a\nb'), '|b\na');
  const wrapped = run('wrapAt80', 'word '.repeat(40)).replace('|', '').split('\n');
  assert.ok(wrapped.length === 3 && wrapped.every((l) => l.length <= 80));
});
