import { test } from "node:test";
import assert from "node:assert/strict";
import { paceDomain, quantile, wholeSecondTicks } from "../src/lib/paceDomain.ts";

/** `n` laps spread evenly from `from` to `to`. */
const spread = (n: number, from: number, to: number) =>
  Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));

test("quantile interpolates between neighbours", () => {
  assert.equal(quantile([0, 10], 0.5), 5);
  assert.equal(quantile([0, 10, 20], 0.25), 5);
});

test("only the slowest 2% of the laps fall outside", () => {
  const pool = spread(100, 82, 86);
  const { lo, hi } = paceDomain(pool);
  assert.deepEqual(pool.filter((t) => t < lo || t > hi), []);

  const withSlow = [...spread(98, 82, 86), 99, 101];
  const range = paceDomain(withSlow);
  assert.deepEqual(withSlow.filter((t) => t < range.lo || t > range.hi), [99, 101]);
  assert.ok(range.hi < 87, `two slow laps stretched the top to ${range.hi}`);
});

test("wet laps stay on the chart", () => {
  // A third of the race 10s slower than the rest, which the range used to
  // write off as a safety car.
  const wet = spread(40, 86, 92);
  const { lo, hi } = paceDomain([...spread(80, 75, 78), ...wet]);
  const shown = wet.filter((t) => t >= lo && t <= hi).length;
  assert.ok(shown >= 38, `only ${shown} of 40 wet laps shown`);
});

test("a pool too small for 2% to be a lap loses none", () => {
  const pool = [90.1, 91.4, 92.0, 104.2];
  const { lo, hi } = paceDomain(pool);
  assert.ok(pool.every((t) => t >= lo && t <= hi));
});

test("near-identical laps still get a range that holds two labels", () => {
  for (const pool of [[82], [82, 82.1], Array.from({ length: 40 }, () => 82.4)]) {
    const { lo, hi } = paceDomain(pool);
    assert.ok(hi - lo >= 2 - 1e-9);
    assert.ok(wholeSecondTicks(lo, hi).length >= 2);
  }
});

test("axis labels sit on whole seconds inside the range", () => {
  assert.deepEqual(wholeSecondTicks(87.6, 91.4), [88, 89, 90, 91]);
  assert.deepEqual(wholeSecondTicks(74.3, 91.2), [75, 80, 85, 90]);
  for (const [lo, hi] of [[60.01, 62.01], [71.2, 77.9], [80, 110], [90.5, 131.5]]) {
    const ticks = wholeSecondTicks(lo, hi);
    assert.ok(ticks.length >= 2 && ticks.length <= 6, `${ticks.length} labels for ${lo}–${hi}`);
    assert.ok(ticks.every((t) => Number.isInteger(t) && t >= lo && t <= hi));
  }
});
