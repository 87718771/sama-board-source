import test from 'node:test';
import assert from 'node:assert/strict';
import { isBoardScene } from '../src/lib/boardScene.ts';
const scene = () => ({ version: 1, drawing: 'data:image/png;base64,test', images: [{ id: 'image-1', src: 'data:image/png;base64,test', x: 10, y: 20, width: 30, height: 40, aspectRatio: 2 }], instruments: [{ id: 'triangle-1', kind: 'triangle', x: 50, y: 50, scale: 1, rotation: 360, compassAngle: 60 }] });
test('versioned scene retains images, geometry and full-turn rotation', () => assert.equal(isBoardScene(scene()), true));
test('empty boards are valid backups', () => assert.equal(isBoardScene({version:1,drawing:'data:image/png;base64,test',images:[],instruments:[]}), true));
test('unsupported versions and incomplete scenes are rejected', () => {
  for (const invalid of [null, [], {}, {...scene(),version:2}, {...scene(),drawing:'invalid'}, {...scene(),images:null}]) assert.equal(isBoardScene(invalid), false);
});
test('infinite dimensions, non-local images and unknown tools are rejected', () => {
  const invalidImage = scene(); invalidImage.images[0].width = Infinity; assert.equal(isBoardScene(invalidImage), false);
  const remoteImage = scene(); remoteImage.images[0].src = 'https://example.com/image.png'; assert.equal(isBoardScene(remoteImage), false);
  const invalidTool = scene(); invalidTool.instruments[0].kind = 'unknown'; assert.equal(isBoardScene(invalidTool), false);
});
test('independent base-ten decompositions remain valid', () => {
  const valid = scene(); valid.instruments[0].kind='cuisenaire'; valid.instruments[0].cuisenaireBlocks=[100,100,10,10,1]; assert.equal(isBoardScene(valid),true);
  valid.instruments[0].cuisenaireBlocks=[100,42]; assert.equal(isBoardScene(valid),false);
});

test('fraction tools and seconds-based clocks are valid saved instruments', () => {
  const valid = scene();
  valid.instruments = [
    { id: 'fraction-1', kind: 'fraction', x: 50, y: 50, scale: 1, rotation: 0, compassAngle: 60, fractionModel: 'circle', fractionNumerator: 2, fractionDenominator: 8, fractionFilled: [0, 1], fractionColor: '#6b58c9', fractionOrientation: 'horizontal' },
    { id: 'clock-1', kind: 'clock', x: 40, y: 40, scale: 1, rotation: 0, compassAngle: 60, clockHour: 3, clockMinute: 45, clockSecond: 7, clockRunning: false },
  ];
  assert.equal(isBoardScene(valid), true);
  valid.instruments[0].fractionFilled = [8];
  assert.equal(isBoardScene(valid), false);
});

test('both precision rulers and bounded interactive/calibration state persist in a scene', () => {
  const valid = scene();
  valid.instruments = [
    { id: 'cm-1', kind: 'rulerCm', x: 25, y: 40, scale: 1.25, rotation: 0, compassAngle: 60, rulerOrientation: 'horizontal', rulerLocked: true, rulerVisible: true, rulerCalibrationScale: 1.25, rulerCalibrationWidth: 1440, rulerCalibrationHeight: 1000, rulerCalibrationMeasuredMm: 160, rulerCalibrationOrientation: 'horizontal' },
    { id: 'mm-1', kind: 'rulerMm', x: 70, y: 55, scale: .85, rotation: 90, compassAngle: 60, rulerOrientation: 'vertical', rulerLocked: false, rulerVisible: false },
    { id: 'legacy-ruler-1', kind: 'ruler', x: 50, y: 50, scale: 1, rotation: 0, compassAngle: 60 },
  ];
  assert.equal(isBoardScene(valid), true);
  valid.instruments[0].rulerCalibrationMeasuredMm = 0;
  assert.equal(isBoardScene(valid), false);
  valid.instruments[0].rulerCalibrationMeasuredMm = 160;
  valid.instruments[1].rulerOrientation = 'diagonal';
  assert.equal(isBoardScene(valid), false);
  valid.instruments[1].rulerOrientation = 'vertical';
  valid.instruments[2].rulerVisible = false;
  assert.equal(isBoardScene(valid), false);
});
