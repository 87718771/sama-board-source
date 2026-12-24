import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isPolygonReflectionSymmetric,
  perpendicularDistanceToLine,
  projectPointToLine,
  reflectionMatrixTransform,
  reflectAcrossXAxis,
  reflectAcrossYAxis,
  reflectPointAcrossLine,
  reflectPointsAcrossLine,
  regularPolygonReflectionAxes,
  regularPolygonVertices,
  toFirstQuadrant,
} from '../src/lib/symmetryAdvancedMath.ts';

const close = (actual, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} was not within ${tolerance} of ${expected}`);
const closePoint = (actual, expected, tolerance = 1e-9) => {
  close(actual.x, expected.x, tolerance);
  close(actual.y, expected.y, tolerance);
};

test('arbitrary-line reflection, projection, and perpendicular distance use board angles', () => {
  // A 45° line runs visually down-right in board coordinates.
  const axisPoint = { x: 10, y: 20 };
  const point = { x: 13, y: 21 };
  closePoint(reflectPointAcrossLine(point, axisPoint, 45), { x: 11, y: 23 });
  closePoint(projectPointToLine(point, axisPoint, 45), { x: 12, y: 22 });
  close(perpendicularDistanceToLine(point, axisPoint, 45), Math.sqrt(2));
});

test('line reflection is an involution and array reflection preserves input order', () => {
  const axisPoint = { x: -2, y: 5 };
  const points = [{ x: 7, y: -3 }, { x: 2, y: 2 }, axisPoint];
  const once = reflectPointsAcrossLine(points, axisPoint, 123.5);
  const twice = reflectPointsAcrossLine(once, axisPoint, 123.5);
  twice.forEach((point, index) => closePoint(point, points[index]));
  closePoint(once[2], axisPoint);
});

test('SVG reflection matrix matches exact point reflection for arbitrary axes', () => {
  for (const angle of [0, 17, 45, 90, 137.5, 180]) {
    const linePoint = { x: 31, y: -12 };
    const point = { x: 82.5, y: 44 };
    const matrix = reflectionMatrixTransform(linePoint, angle).match(/-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gi).map(Number);
    const [a, b, c, d, e, f] = matrix;
    const svgImage = { x: a * point.x + c * point.y + e, y: b * point.x + d * point.y + f };
    closePoint(svgImage, reflectPointAcrossLine(point, linePoint, angle), 1e-8);
  }
});

test('regular polygon vertices and reflection tests honor board-coordinate rotation', () => {
  const triangle = regularPolygonVertices({ x: 4, y: 7 }, 3, 2, 0);
  closePoint(triangle[0], { x: 6, y: 7 });
  closePoint(triangle[1], { x: 3, y: 7 + Math.sqrt(3) });
  assert.equal(isPolygonReflectionSymmetric(triangle, { x: 4, y: 7 }, 0), true);
  assert.equal(isPolygonReflectionSymmetric(triangle, { x: 4, y: 7 }, 90), false);

  const square = regularPolygonVertices({ x: 0, y: 0 }, 4, 10, 23);
  for (const axis of regularPolygonReflectionAxes({ x: 0, y: 0 }, 4, 10, 23)) {
    assert.equal(isPolygonReflectionSymmetric(square, { x: 0, y: 0 }, axis.angleDegrees, 1e-8), true);
  }
});

test('regular polygon axes have the correct even/odd directions and boundary endpoints', () => {
  const center = { x: 100, y: 80 };
  const radius = 12;
  const squareAxes = regularPolygonReflectionAxes(center, 4, radius);
  assert.equal(squareAxes.length, 4);
  squareAxes.forEach((axis, index) => {
    close(axis.angleDegrees, index * 45);
    const halfLength = index % 2 === 0 ? radius : radius * Math.cos(Math.PI / 4);
    close(Math.hypot(axis.start.x - center.x, axis.start.y - center.y), halfLength);
    close(Math.hypot(axis.end.x - center.x, axis.end.y - center.y), halfLength);
  });

  const n = 5;
  const pentagonAxes = regularPolygonReflectionAxes(center, n, radius, 17);
  assert.equal(pentagonAxes.length, n);
  pentagonAxes.forEach((axis, index) => {
    close(axis.angleDegrees, 17 + (360 * index) / n);
    // start is the opposite side midpoint; end is the vertex on the axis.
    close(Math.hypot(axis.start.x - center.x, axis.start.y - center.y), radius * Math.cos(Math.PI / n));
    close(Math.hypot(axis.end.x - center.x, axis.end.y - center.y), radius);
    const vertices = regularPolygonVertices(center, n, radius, 17);
    assert.equal(isPolygonReflectionSymmetric(vertices, center, axis.angleDegrees, 1e-8), true);
  });
});

test('polygon symmetry matches vertices as an unordered one-to-one set', () => {
  const rectangle = [{ x: -3, y: -2 }, { x: 3, y: -2 }, { x: 3, y: 2 }, { x: -3, y: 2 }];
  assert.equal(isPolygonReflectionSymmetric(rectangle, { x: 0, y: 0 }, 0), true);
  assert.equal(isPolygonReflectionSymmetric(rectangle, { x: 0, y: 0 }, 90), true);
  assert.equal(isPolygonReflectionSymmetric(rectangle, { x: 0, y: 0 }, 45), false);
  assert.equal(isPolygonReflectionSymmetric([{ x: 0, y: 0 }, { x: 0, y: 0 }], { x: 0, y: 0 }, 17), true);
  assert.equal(isPolygonReflectionSymmetric([], { x: 0, y: 0 }, 0), false);
});

test('first-quadrant folding and x/y axis reflections use Cartesian axis definitions', () => {
  const point = { x: -4, y: 9 };
  assert.deepEqual(toFirstQuadrant(point), { x: 4, y: 9 });
  assert.deepEqual(reflectAcrossXAxis(point), { x: -4, y: -9 });
  assert.deepEqual(reflectAcrossYAxis(point), { x: 4, y: 9 });
  assert.deepEqual(toFirstQuadrant({ x: 0, y: -0 }), { x: 0, y: 0 });
});

test('invalid numeric geometry is rejected defensively', () => {
  assert.throws(() => reflectPointAcrossLine({ x: Infinity, y: 0 }, { x: 0, y: 0 }, 0), TypeError);
  assert.throws(() => projectPointToLine({ x: 0, y: 0 }, { x: 0, y: 0 }, NaN), TypeError);
  assert.throws(() => regularPolygonVertices({ x: 0, y: 0 }, 2, 1), RangeError);
  assert.throws(() => regularPolygonVertices({ x: 0, y: 0 }, 3.5, 1), RangeError);
  assert.throws(() => regularPolygonVertices({ x: 0, y: 0 }, 3, 0), RangeError);
  assert.throws(() => regularPolygonReflectionAxes({ x: 0, y: 0 }, 3, Infinity), RangeError);
  assert.throws(() => isPolygonReflectionSymmetric([{ x: 0, y: 0 }], { x: 0, y: 0 }, 0, -1), RangeError);
});
