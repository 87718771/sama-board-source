import test from 'node:test';
import assert from 'node:assert/strict';
import {
  baseTenBlocksForLevel,
  splitBaseTenBlock,
  summarizeBaseTen,
  firstSplittableBaseTenIndex,
} from '../src/lib/baseTen.ts';

const sum = (blocks) => blocks.reduce((total, value) => total + value, 0);

test('1000 becomes TEN hundreds, never one hundred hundreds', () => {
  const original = Object.freeze([1000]);
  const result = splitBaseTenBlock(original, 0);
  assert.deepEqual(result, Array(10).fill(100));
  assert.equal(sum(result), 1000);
  assert.deepEqual(original, [1000]);
});

test('only the selected block changes, preserving its neighbours and total', () => {
  const original = Object.freeze([100, 10, 100, 1]);
  const result = splitBaseTenBlock(original, 2);
  assert.deepEqual(result, [100, 10, ...Array(10).fill(10), 1]);
  assert.equal(sum(result), sum(original));
  assert.deepEqual(original, [100, 10, 100, 1]);
});

test('a ten opens into ten ones and a one remains unchanged', () => {
  assert.deepEqual(splitBaseTenBlock([10], 0), Array(10).fill(1));
  assert.deepEqual(splitBaseTenBlock([1], 0), [1]);
});

test('every legacy level totals 1000: 1 thousand / 10 hundreds / 100 tens / 1000 ones', () => {
  for (const [level, length, value] of [[0, 1, 1000], [1, 10, 100], [2, 100, 10], [3, 1000, 1]]) {
    const blocks = baseTenBlocksForLevel(level);
    assert.equal(blocks.length, length);
    assert.ok(blocks.every((block) => block === value));
    assert.equal(sum(blocks), 1000);
  }
  assert.deepEqual(baseTenBlocksForLevel(), [1000]);
});

test('touch control chooses the first highest magnitude, not merely the first block', () => {
  assert.equal(firstSplittableBaseTenIndex([1, 10, 100, 1000, 1000]), 3);
  assert.equal(firstSplittableBaseTenIndex([1, 10, 100, 100]), 2);
  assert.equal(firstSplittableBaseTenIndex([1, 10, 10]), 1);
  assert.equal(firstSplittableBaseTenIndex([1, 1]), -1);
  assert.equal(firstSplittableBaseTenIndex([]), -1);
});

test('full independent decomposition retains 1000 after every split and ends at 1000 ones', () => {
  let blocks = [1000];
  let splits = 0;
  while (firstSplittableBaseTenIndex(blocks) !== -1) {
    blocks = splitBaseTenBlock(blocks, firstSplittableBaseTenIndex(blocks));
    assert.equal(sum(blocks), 1000);
    splits += 1;
  }
  assert.equal(splits, 111);
  assert.equal(blocks.length, 1000);
  assert.ok(blocks.every((value) => value === 1));
});

test('count summary retains every block, including ones beyond the visual cap', () => {
  assert.deepEqual(summarizeBaseTen([1000, 100, 10, 1, 1]), {
    total: 1112, counts: { 1000: 1, 100: 1, 10: 1, 1: 2 },
  });
  assert.deepEqual(summarizeBaseTen(baseTenBlocksForLevel(3)), {
    total: 1000, counts: { 1000: 0, 100: 0, 10: 0, 1: 1000 },
  });
});

test('invalid indices and unsupported magnitudes are safe immutable no-ops', () => {
  const blocks = Object.freeze([1000, 1, 2]);
  for (const index of [-1, 3, 0.5, NaN, 1, 2]) {
    const result = splitBaseTenBlock(blocks, index);
    assert.deepEqual(result, blocks);
    assert.notEqual(result, blocks);
  }
});
