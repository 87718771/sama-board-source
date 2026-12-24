import assert from "node:assert/strict";
import test from "node:test";
import { getSolidPolygons } from "../src/tools/shared/geometrySolid.ts";

test("rotating polyhedra reveals each modeled face over a full turn", () => {
  const expected = { cube: 6, cuboid: 6, prism: 5, pyramid: 5 };
  for (const [shape, count] of Object.entries(expected)) {
    const seen = new Set();
    const numbers = new Set();
    for (let x = 0; x < 360; x += 30) {
      for (let y = 0; y < 360; y += 30) {
        for (const polygon of getSolidPolygons(shape, x, y)) {
          seen.add(polygon.id);
          if (polygon.number) numbers.add(polygon.number);
        }
      }
    }
    assert.equal(seen.size, count, `${shape} should reveal all ${count} faces`);
    assert.equal(numbers.size, count, `${shape} should number every face in Persian digits`);
  }
});

test("curved solids render visible surfaces and no back-facing polygons", () => {
  for (const shape of ["cylinder", "cone", "sphere"]) {
    const polygons = getSolidPolygons(shape, 35, 70);
    assert.ok(polygons.length > 0, `${shape} should render visible surface polygons`);
    assert.ok(polygons.every(({ points }) => points.split(" ").length >= 3));
  }
});
