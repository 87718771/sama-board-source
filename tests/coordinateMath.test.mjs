import test from "node:test";
import assert from "node:assert/strict";
import {
  coordinatePictures,
  coordinateQuizQuestions,
  normalizeDigits,
  parsePositiveCoordinate,
  sameCoordinate,
} from "../src/tools/shared/coordinateMath.ts";

test("coordinate inputs accept Persian, Arabic, and Latin digits without leaving the positive quadrant", () => {
  assert.deepEqual(parsePositiveCoordinate("۴", "۳"), { x: 4, y: 3 });
  assert.deepEqual(parsePositiveCoordinate("٤", "٣"), { x: 4, y: 3 });
  assert.deepEqual(parsePositiveCoordinate("4", "3"), { x: 4, y: 3 });
  assert.deepEqual(parsePositiveCoordinate("۰", "۰"), { x: 0, y: 0 });
  assert.equal(parsePositiveCoordinate("-1", "3"), null);
  assert.equal(parsePositiveCoordinate("3", "11"), null);
  assert.equal(parsePositiveCoordinate("2.5", "3"), null);
  assert.equal(parsePositiveCoordinate("", "3"), null);
});

test("digit normalization supports common Persian separators", () => {
  assert.equal(normalizeDigits("(۴،۳)"), "(4,3)");
  assert.equal(normalizeDigits("٤؛٣"), "4,3");
});

test("the assessment contains at least forty explained, answerable questions", () => {
  assert.equal(coordinateQuizQuestions.length, 40);
  for (const question of coordinateQuizQuestions) {
    assert.ok(question.prompt.length > 10);
    assert.equal(question.choices.length, 4);
    assert.ok(question.answer >= 0 && question.answer < question.choices.length);
    assert.ok(question.explain.length > 10);
  }
});

test("coordinate drawing activities stay within the first quadrant grid", () => {
  assert.equal(coordinatePictures.length, 8);
  for (const picture of coordinatePictures) {
    assert.ok(picture.points.length >= 5, picture.title);
    for (const point of picture.points) {
      assert.ok(Number.isInteger(point.x) && point.x >= 0 && point.x <= 10, `${picture.title}: x=${point.x}`);
      assert.ok(Number.isInteger(point.y) && point.y >= 0 && point.y <= 10, `${picture.title}: y=${point.y}`);
    }
  }
});

test("ordered-pair comparison checks x and y in order", () => {
  assert.equal(sameCoordinate({ x: 2, y: 5 }, { x: 2, y: 5 }), true);
  assert.equal(sameCoordinate({ x: 2, y: 5 }, { x: 5, y: 2 }), false);
});
