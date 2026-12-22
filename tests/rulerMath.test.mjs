import test from 'node:test';
import assert from 'node:assert/strict';
import { coordinateToMillimeters, rulerTickMarks, scaleForPhysicalCalibration } from '../src/lib/rulerMath.ts';

test('centimeter ruler has 21 exact centimeter marks across 0–200 mm', () => {
  const ticks = rulerTickMarks('cm');
  assert.equal(ticks.length, 21);
  assert.deepEqual(ticks.map((tick) => tick.millimeters), Array.from({ length: 21 }, (_, i) => i * 10));
  assert.ok(ticks.every((tick) => tick.major && !tick.medium));
});

test('millimeter ruler has 201 evenly spaced marks with distinct 1/5/10 mm classes', () => {
  const ticks = rulerTickMarks('mm');
  assert.equal(ticks.length, 201);
  assert.equal(ticks[0].millimeters, 0);
  assert.equal(ticks.at(-1).millimeters, 200);
  assert.equal(ticks.filter((tick) => tick.major).length, 21);
  assert.equal(ticks.filter((tick) => tick.medium).length, 20);
  assert.ok(ticks.every((tick, index) => index === 0 || tick.millimeters - ticks[index - 1].millimeters === 1));
});

test('logical coordinates map to nearest millimeter and clamp at the endpoints', () => {
  assert.equal(coordinateToMillimeters(48, 48, 848), 0);
  assert.equal(coordinateToMillimeters(88, 48, 848), 10);
  assert.equal(coordinateToMillimeters(528, 48, 848), 120);
  assert.equal(coordinateToMillimeters(848, 48, 848), 200);
  assert.equal(coordinateToMillimeters(-50, 48, 848), 0);
  assert.equal(coordinateToMillimeters(999, 48, 848), 200);
  assert.equal(coordinateToMillimeters(20, 4, 4), 0);
});

test('physical calibration scales the appearance without changing logical divisions', () => {
  assert.equal(scaleForPhysicalCalibration(1, 160), 1.25);
  assert.equal(scaleForPhysicalCalibration(.8, 200), .8);
  assert.equal(scaleForPhysicalCalibration(1, 0), undefined);
  assert.equal(scaleForPhysicalCalibration(NaN, 200), undefined);
});
