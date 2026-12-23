import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { generateRouteIndexes, getStaticRoutes } from "../scripts/build-pages-routes.mjs";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const [registrySource, toolsSource] = await Promise.all([
  readFile(path.join(projectRoot, "src/tools/registry.tsx"), "utf8"),
  readFile(path.join(projectRoot, "src/data/tools.ts"), "utf8"),
]);

const routes = getStaticRoutes(registrySource, toolsSource);

test("static route manifest covers board aliases, every registered tool, and grade-specific tools", () => {
  for (const route of [
    "/board",
    "/samasarv",
    "/tool/coordinate-plane",
    "/tool/number-line-common",
    "/tool/symmetry-lab",
    "/tool/geometry-shapes",
    "/grade/6/tool/coordinate-plane",
    "/grade/1/tool/number-line-common",
  ]) {
    assert.ok(routes.includes(route), `missing static route ${route}`);
  }

  const registryIds = [...registrySource.matchAll(/^\s*(?:"([a-z0-9-]+)"|([a-zA-Z_$][\w$]*))\s*:/gm)]
    .map((entry) => entry[1] ?? entry[2]);
  for (const id of registryIds) assert.ok(routes.includes(`/tool/${id}`));
  assert.ok(routes.some((route) => route.startsWith("/grade/")));
});

test("route index generator writes deployable index.html files from the built entry point", async () => {
  const distDir = await mkdtemp(path.join(os.tmpdir(), "pages-routes-"));
  const html = '<!doctype html><html><script type="module" src="/sama-board-source/assets/app.js"></script></html>';
  try {
    await writeFile(path.join(distDir, "index.html"), html);
    const count = await generateRouteIndexes(distDir, [
      "/board",
      "/tool/coordinate-plane",
      "/grade/6/tool/coordinate-plane",
    ]);
    assert.equal(count, 3);
    for (const route of ["board", "tool/coordinate-plane", "grade/6/tool/coordinate-plane"]) {
      assert.equal(await readFile(path.join(distDir, route, "index.html"), "utf8"), html);
    }
  } finally {
    await rm(distDir, { recursive: true, force: true });
  }
});
