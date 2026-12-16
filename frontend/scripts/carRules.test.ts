/**
 * The car drawing must stay inside the FIA's 2026 limits, and its parts must fit together. Every shape
 * in src/car is compared with src/car/ruleBoxes.ts (Technical Regulations, Section C, Issue 20 and 21),
 * and parts that belong together are compared with each other (src/car/fit.ts). One test per check, so a
 * failure names the part.
 *
 * Run: `npm test` (node --test --experimental-strip-types).
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import { allChecks } from "../src/car/checks.ts";
import { svgSide, svgTop } from "../src/car/drawing.ts";
import { AXLES, SLIDES, poseFlaps } from "../src/car/flapMotion.ts";

for (const check of allChecks()) {
  test(`car rules: ${check.name}`, () => assert.ok(check.ok, check.detail));
}

test("car drawing: no broken numbers in the SVG", () => {
  assert.doesNotMatch(svgSide + svgTop, /NaN|undefined|Infinity/);
});

test("car drawing: the side view stands level, not tilted", () => {
  assert.doesNotMatch(svgSide, /<g transform="rotate/);
});

test("car drawing: each part appears once per view, so labels can find it", () => {
  for (const svg of [svgSide, svgTop]) {
    const parts = [...svg.matchAll(/data-part="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(parts, [...new Set(parts)]);
  }
});

test("flaps: everything the mode switch moves exists in the drawing", () => {
  for (const wing of Object.keys(AXLES)) {
    assert.ok(svgSide.includes(`data-flaps="${wing}"`), wing);
    assert.ok(svgSide.includes(`data-rod="${wing}"`), wing);
  }
  for (const flap of Object.keys(SLIDES)) assert.ok(svgTop.includes(`data-slide="${flap}"`), flap);
});

test("flaps: corner mode is the drawing as it stands, straight mode moves every flap", () => {
  const pose = (k: number) => {
    const set: Record<string, string> = {};
    const record = (selector: string) => [{ setAttribute: (_name: string, value: string) => { set[selector] = value; } }];
    poseFlaps({ querySelectorAll: record }, k, AXLES, SLIDES);
    return set;
  };
  const corner = pose(0), straight = pose(1);
  assert.equal(corner["[data-slide=rear-0]"], "matrix(1 0 0 1 0 0)");
  assert.match(corner["[data-flaps=rear]"], /^rotate\(0 /);
  for (const selector of Object.keys(corner)) assert.notEqual(straight[selector], corner[selector], selector);
});
