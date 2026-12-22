import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateFraction, parseFractionInteger } from '../src/lib/fractionMath.ts';

test('fraction addition finds a common denominator and reduces the result', () => {
  assert.deepEqual(calculateFraction(1, 2, 1, 3, 'add'), { numerator: 5, denominator: 6 });
  assert.deepEqual(calculateFraction(1, 6, 1, 6, 'add'), { numerator: 1, denominator: 3 });
});

test('fraction subtraction supports zero and negative results', () => {
  assert.deepEqual(calculateFraction(3, 4, 1, 2, 'subtract'), { numerator: 1, denominator: 4 });
  assert.deepEqual(calculateFraction(1, 4, 3, 4, 'subtract'), { numerator: -1, denominator: 2 });
});

test('fraction multiplication and division reduce exact products', () => {
  assert.deepEqual(calculateFraction(2, 3, 9, 4, 'multiply'), { numerator: 3, denominator: 2 });
  assert.deepEqual(calculateFraction(1, 2, 1, 3, 'divide'), { numerator: 3, denominator: 2 });
  assert.equal(calculateFraction(1, 2, 0, 3, 'divide'), null);
});

test('fraction input accepts Persian, Arabic-Indic, and Latin digits but rejects invalid values', () => {
  assert.equal(parseFractionInteger('۱۲'), 12);
  assert.equal(parseFractionInteger('١٢'), 12);
  assert.equal(parseFractionInteger('12'), 12);
  assert.equal(parseFractionInteger(''), null);
  assert.equal(parseFractionInteger('1/2'), null);
  assert.equal(parseFractionInteger('1000'), null);
});
