import test from 'node:test';
import assert from 'node:assert/strict';
import { clampScale, normalizeRotation, pointerAngle, scaleFromDrag } from '../src/lib/instrumentMath.ts';

test('rotation supports a complete turn and wraps negative or excess angles', () => {
  assert.equal(normalizeRotation(0), 0);
  assert.equal(normalizeRotation(360), 360);
  assert.equal(normalizeRotation(370), 10);
  assert.equal(normalizeRotation(-10), 350);
  assert.equal(normalizeRotation(NaN), 0);
});
test('pointer angles follow clockwise rotation starting at the top', () => {
  assert.equal(pointerAngle(100, 0, 100, 100), 0);
  assert.equal(pointerAngle(200, 100, 100, 100), 90);
  assert.equal(pointerAngle(100, 200, 100, 100), 180);
  assert.equal(pointerAngle(0, 100, 100, 100), 270);
});
test('radial resize enlarges and shrinks without distorting the instrument', () => {
  assert.equal(scaleFromDrag(1, 100, 150), 1.5);
  assert.equal(scaleFromDrag(1.5, 150, 100), 1);
  assert.equal(scaleFromDrag(1, 100, 10), .55);
  assert.equal(scaleFromDrag(1, 100, 1000), 3.25);
  assert.equal(scaleFromDrag(1, 0, 100), 1);
});
test('invalid and extreme sizes cannot make the tool disappear', () => {
  assert.equal(clampScale(-5), .55);
  assert.equal(clampScale(20), 3.25);
  assert.equal(clampScale(NaN), 1);
});
