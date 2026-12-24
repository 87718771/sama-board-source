import test from 'node:test';
import { symmetryQuestionBanks } from '../src/tools/shared/symmetryQuestions.ts';
import assert from 'node:assert/strict';
import { distanceToAxis, reflectPoint, rotateHalfTurn, reflectionTransform, centralTransform, rotationTransform, distanceToPolyline } from '../src/lib/symmetryMath.ts';

test('vertical reflection preserves height and doubles the distance across the axis', () => {
  const point = { x: 18, y: 73 }, axis = 42;
  const image = reflectPoint(point, 'vertical', axis);
  assert.deepEqual(image, { x: 66, y: 73 });
  assert.equal(distanceToAxis(point, 'vertical', axis), distanceToAxis(image, 'vertical', axis));
  assert.equal((point.x + image.x) / 2, axis);
});

test('horizontal reflection preserves horizontal position and equal distance', () => {
  const point = { x: 15, y: 27 }, axis = 65;
  const image = reflectPoint(point, 'horizontal', axis);
  assert.deepEqual(image, { x: 15, y: 103 });
  assert.equal(distanceToAxis(point, 'horizontal', axis), distanceToAxis(image, 'horizontal', axis));
});

test('central symmetry maps every point to its 180-degree partner with center as midpoint', () => {
  const point = { x: 12, y: 88 }, center = { x: 40, y: 30 };
  const image = rotateHalfTurn(point, center);
  assert.deepEqual(image, { x: 68, y: -28 });
  assert.deepEqual({ x: (point.x + image.x) / 2, y: (point.y + image.y) / 2 }, center);
});

test('SVG reflection transforms encode the same exact axis geometry', () => {
  assert.equal(reflectionTransform('vertical', 35), 'translate(70 0) scale(-1 1)');
  assert.equal(reflectionTransform('horizontal', 20), 'translate(0 40) scale(1 -1)');
  assert.equal(centralTransform({ x: 30, y: 55 }), 'rotate(180 30 55)');
  assert.equal(rotationTransform({ x: 30, y: 55 }, 90), 'rotate(90 30 55)');
});

test('eraser hit-test measures distance to each drawn segment', () => {
  assert.equal(distanceToPolyline({ x: 5, y: 3 }, 'M0 0 L10 0'), 3);
  assert.equal(distanceToPolyline({ x: 13, y: 0 }, 'M0 0 L10 0'), 3);
  assert.equal(distanceToPolyline({ x: 5, y: 2 }, 'M0 0 L10 0 L10 10'), 2);
  assert.equal(distanceToPolyline({ x: 4, y: 7 }, 'M1 3'), 5);
  assert.equal(distanceToPolyline({ x: 4, y: 7 }, 'M1 3 L1 3'), 5);
});

test('each grade has ten distinct, answerable symmetry questions', () => {
  assert.equal(symmetryQuestionBanks.length, 6);
  for (const bank of symmetryQuestionBanks) {
    assert.equal(bank.length, 10);
    assert.equal(new Set(bank.map((item) => item.prompt)).size, 10);
    assert.ok(new Set(bank.map((item) => item.answer)).size > 1, 'correct-answer positions should vary within each grade');
    for (const item of bank) { assert.equal(item.choices.length, 3); assert.ok(item.answer >= 0 && item.answer < item.choices.length); assert.ok(item.explain.length > 10); }
  }
});
