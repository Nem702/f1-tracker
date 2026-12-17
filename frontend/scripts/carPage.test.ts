/**
 * The /car page (src/car/page) shows the drawing that scripts/car-build.ts writes at build time.
 * Building it in the browser would take about 1.5 s, so the page must never import the drawing code,
 * and the drawing's CSS must stay inside `.car`, where its short class names can't reach the site's.
 *
 * Run: `npm test` (node --test --experimental-strip-types).
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { css } from "../src/car/drawing.ts";
import { SCOPE, scoped } from "./car-build.ts";

const imports = (url: URL) => [...readFileSync(fileURLToPath(url), "utf8").matchAll(/^import[^"]*"([^"]+)"/gm)].map((m) => m[1]);

test("car page: imports no drawing code, only the build-time drawing and pose.ts", () => {
  const dir = new URL("../src/car/page/", import.meta.url);
  for (const file of readdirSync(dir).filter((f) => /\.tsx?$/.test(f) && !f.endsWith(".d.ts"))) {
    for (const spec of imports(new URL(file, dir))) {
      if (spec.startsWith("../") && !spec.startsWith("../../")) assert.match(spec, /^\.\.\/pose(\.ts)?$/, `${file} imports ${spec}`);
    }
  }
});

test("car page: pose.ts imports nothing, so it can't pull in the wing solver", () => {
  assert.deepEqual(imports(new URL("../src/car/pose.ts", import.meta.url)), []);
});

test("car page: every rule of the drawing's CSS sits inside .car or a copy of a view", () => {
  // Split on the commas between selectors, not the ones inside :where(...).
  const selectors = [...scoped(css).matchAll(/(?:^|})([^{}]+)\{/g)].flatMap((m) => m[1].split(/,(?![^(]*\))/).map((s) => s.trim()));
  assert.ok(selectors.length > 100);
  for (const s of selectors) assert.match(s, /^(\.car(?![\w-])|:where\(\.car( svg)?, #carSide, #carTop\) )/, s);
  assert.ok(scoped(css).includes(`${SCOPE} .carbon{`), ".carbon is a class of its own, not .car");
  assert.ok(scoped(css).includes(".car.see{"), "the See-through switch still sets --x on .car");
});
