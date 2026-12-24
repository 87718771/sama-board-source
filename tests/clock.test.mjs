import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesClockAnswer, normalizeTime, timeToLabel, timeToReading } from '../src/lib/clockMath.ts';

test('clock normalizes elapsed minutes across twelve hours', () => {
  assert.deepEqual(normalizeTime(0), { hour: 12, minute: 0 });
  assert.deepEqual(normalizeTime(150), { hour: 2, minute: 30 });
  assert.deepEqual(normalizeTime(720 + 75), { hour: 1, minute: 15 });
});

test('clock label and educational reading stay synchronized', () => {
  assert.equal(timeToLabel({ hour: 5, minute: 5 }), '۰۵:۰۵');
  assert.equal(timeToReading({ hour: 2, minute: 0 }), 'ساعت ۲ تمام است');
  assert.equal(timeToReading({ hour: 4, minute: 15 }), 'یک ربع از ساعت ۴ گذشته است');
  assert.equal(timeToReading({ hour: 2, minute: 30 }), 'ساعت ۲ و نیم است');
  assert.equal(timeToReading({ hour: 4, minute: 45 }), 'یک ربع به ساعت ۵ مانده است');
  assert.equal(timeToReading({ hour: 12, minute: 45 }), 'یک ربع به ساعت ۱ مانده است');
});

test('clock quiz accepts Persian, Arabic-Indic, and Latin time digits', () => {
  const target = { hour: 4, minute: 15 };
  assert.equal(matchesClockAnswer('۰۴:۱۵', target), true);
  assert.equal(matchesClockAnswer('٤:١٥', target), true);
  assert.equal(matchesClockAnswer('4 : 15', target), true);
  assert.equal(matchesClockAnswer('۴:۳۰', target), false);
  assert.equal(matchesClockAnswer('۱۳:۱۵', target), false);
  assert.equal(matchesClockAnswer('۴:۶۰', target), false);
  assert.equal(matchesClockAnswer('چهار و ربع', target), false);
});

test('seconds appear in the digital clock only when explicitly provided', () => {
  assert.equal(timeToLabel({ hour: 3, minute: 4 }), '۰۳:۰۴');
  assert.equal(timeToLabel({ hour: 3, minute: 4, second: 9 }), '۰۳:۰۴:۰۹');
});
