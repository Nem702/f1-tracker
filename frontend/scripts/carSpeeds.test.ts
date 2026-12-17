/**
 * The /car page's top speeds (src/car/page/speedData.ts, written by scripts/car-speeds.ts): the data
 * is whole and in order, every gap is explained, every circuit fits its scale, the lead's counts
 * match the data, and five figures checked by hand against the raw OpenF1 and Jolpica data on
 * 2026-12-16 haven't moved.
 *
 * Run: `npm test` (node --test --experimental-strip-types).
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import { TEAM_ORDER } from "../src/teams.ts";
import { SPEED_LEAD } from "../src/car/page/facts.ts";
import { SPEED_CIRCUITS } from "../src/car/page/speedData.ts";
import { SCALE_MARGIN, SCALE_SPAN, YEARS, changes, scale, typical } from "../src/car/page/speeds.ts";

const byId = (id: string) => SPEED_CIRCUITS.find((c) => c.id === id)!;
const speed = (id: string, team: string, year: 2025 | 2026) => byId(id).rows.find((r) => r.team === team)!.speed[year];

test("car speeds: 21 circuits, each team once, in the site's team order", () => {
  assert.equal(SPEED_CIRCUITS.length, 21);
  assert.equal(new Set(SPEED_CIRCUITS.map((c) => c.id)).size, 21);
  for (const c of SPEED_CIRCUITS) {
    const teams = c.rows.map((r) => r.team);
    assert.deepEqual(teams, TEAM_ORDER.filter((t) => teams.includes(t)), c.id);
    assert.ok(c.location.length > 0, c.id);
  }
});

test("car speeds: every missing figure is explained", () => {
  for (const c of SPEED_CIRCUITS) {
    for (const r of c.rows) {
      for (const y of YEARS) {
        if (r.speed[y]) continue;
        const reason = (r.team === "cadillac" && y === 2025) || c.didNotStart.some((d) => d.team === r.team && d.year === y);
        assert.ok(reason, `${c.id}: ${r.team} has no ${y} figure and no reason`);
      }
    }
    // Ten teams in 2025, eleven in 2026, less any that didn't start.
    for (const y of YEARS) {
      const teams = c.rows.filter((r) => r.speed[y]).length;
      assert.equal(teams, (y === 2025 ? 10 : 11) - c.didNotStart.filter((d) => d.year === y).length, `${c.id} ${y}`);
    }
  }
  assert.deepEqual(byId("shanghai").didNotStart, [{ team: "mclaren", year: 2026 }]);
});

test("car speeds: every figure is a believable race top speed", () => {
  for (const c of SPEED_CIRCUITS) {
    for (const r of c.rows) {
      for (const y of YEARS) {
        const s = r.speed[y];
        if (!s) continue;
        assert.ok(Number.isInteger(s.kmh) && s.kmh >= 250 && s.kmh <= 380, `${c.id} ${r.team} ${y}: ${s.kmh} km/h`);
        assert.ok(Number.isInteger(s.lap) && s.lap >= 1 && s.lap <= 90, `${c.id} ${r.team} ${y}: lap ${s.lap}`);
        assert.ok(s.driver.length > 1, `${c.id} ${r.team} ${y}: no driver`);
      }
    }
  }
});

test("car speeds: every circuit's scale is the same width and holds all its dots", () => {
  for (const c of SPEED_CIRCUITS) {
    const s = scale(c);
    assert.equal(s.to - s.from, SCALE_SPAN, c.id);
    assert.equal(s.from % 10, 0, c.id);
    assert.deepEqual(s.ticks, Array.from({ length: SCALE_SPAN / 10 + 1 }, (_, i) => s.from + 10 * i), c.id);
    for (const r of c.rows) {
      for (const y of YEARS) {
        const v = r.speed[y]?.kmh;
        if (v === undefined) continue;
        assert.ok(v >= s.from + SCALE_MARGIN && v <= s.to - SCALE_MARGIN, `${c.id} ${r.team} ${y}: ${v} outside ${s.from}-${s.to}`);
      }
    }
  }
});

test("car speeds: the lead's counts match the data", () => {
  const lead = SPEED_LEAD.filter((p) => typeof p === "string").join("");
  const { faster, slower, total } = changes(SPEED_CIRCUITS);
  assert.match(lead, new RegExp(`at the ${total} circuits`));
  assert.match(lead, new RegExp(`faster at ${faster} of them and slower at ${slower}\\.`));
});

test("car speeds: the typical team is the middle one", () => {
  // Monza by hand. 2025, ten teams: 350 354 356 358 358 | 359 361 363 363 365, so 358.5, shown as 359.
  // 2026, eleven: 327 337 338 340 341 | 344 | 347 350 350 351 351.
  assert.equal(typical(byId("monza"), 2025), 359);
  assert.equal(typical(byId("monza"), 2026), 344);
});

test("car speeds: five figures checked by hand against the raw data still match", () => {
  // Each one: the car's own fastest sample in its race laps (OpenF1 car_data), the lap it falls in
  // (OpenF1 laps), the teammate never faster, and the team in Jolpica's result of that race.
  assert.deepEqual(speed("monza", "ferrari", 2025), { kmh: 365, driver: "Hamilton", lap: 5 });
  assert.deepEqual(speed("monza", "astonmartin", 2026), { kmh: 327, driver: "Stroll", lap: 3 });
  assert.deepEqual(speed("hungaroring", "audi", 2025), { kmh: 331, driver: "Hülkenberg", lap: 4 });
  assert.deepEqual(speed("hungaroring", "williams", 2026), { kmh: 357, driver: "Sainz", lap: 68 });
  assert.deepEqual(speed("shanghai", "cadillac", 2026), { kmh: 352, driver: "Pérez", lap: 15 });
});
