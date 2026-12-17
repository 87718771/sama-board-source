import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTime, timeToLabel, timeToReading } from '../src/lib/clockMath.ts';

test('clock normalizes elapsed minutes across twelve hours', () => {
  assert.deepEqual(normalizeTime(0), { hour: 12, minute: 0 });
  assert.deepEqual(normalizeTime(150), { hour: 2, minute: 30 });
  assert.deepEqual(normalizeTime(720 + 75), { hour: 1, minute: 15 });
});

test('clock label and educational reading stay synchronized', () => {
  assert.equal(timeToLabel({ hour: 5, minute: 5 }), '۰۵:۰۵');
  assert.equal(timeToReading({ hour: 2, minute: 0 }), 'ساعت ۲ تمام است');
  assert.equal(timeToReading({ hour: 2, minute: 30 }), 'ساعت ۲ و نیم است');
  assert.equal(timeToReading({ hour: 4, minute: 45 }), 'یک ربع به ساعت ۵ مانده است');
});

test('seconds appear in the digital clock only when explicitly provided', () => {
  assert.equal(timeToLabel({ hour: 3, minute: 4 }), '۰۳:۰۴');
  assert.equal(timeToLabel({ hour: 3, minute: 4, second: 9 }), '۰۳:۰۴:۰۹');
});
