const test = require('node:test');
const assert = require('node:assert/strict');
const { shuffleOptions } = require('../src/utils/shuffleAnswers.cjs');

test('assigns fresh A-D labels while preserving original answer keys and content', () => {
  const source = { A: 'Alpha', B: 'Bravo', C: 'Charlie', D: 'Delta' };
  const snapshot = JSON.stringify(source);
  const result = shuffleOptions(source, () => 0);

  assert.deepEqual(result.map((item) => item.letter), ['A', 'B', 'C', 'D']);
  assert.deepEqual(result.map((item) => item.originalLetter).sort(), ['A', 'B', 'C', 'D']);
  for (const item of result) assert.equal(item.text, source[item.originalLetter]);
  assert.equal(JSON.stringify(source), snapshot);
  assert.notEqual(result, source);
});

test('keeps display label to original key mapping reversible', () => {
  const result = shuffleOptions({ A: 'One', B: 'Two', C: 'Three', D: 'Four' }, () => 0.5);
  const displayByOriginal = Object.fromEntries(
    result.map(({ letter, originalLetter }) => [originalLetter, letter]),
  );
  for (const item of result) assert.equal(displayByOriginal[item.originalLetter], item.letter);
});

test('handles missing option values without assigning duplicate labels', () => {
  const result = shuffleOptions({ A: 'One', B: null, C: 'Three', D: 'Four' }, () => 0);
  assert.equal(result.length, 3);
  assert.deepEqual(result.map((item) => item.letter), ['A', 'B', 'C']);
  assert.equal(new Set(result.map((item) => item.originalLetter)).size, 3);
});
