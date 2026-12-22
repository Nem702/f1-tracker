/** What counts as a racing lap (src/lib/racingLaps.ts). */

import { test } from "node:test";
import assert from "node:assert/strict";
import { lapStatuses } from "../src/lib/racingLaps.ts";
import type { Lap, PitStop, RaceControlRow } from "../src/api/types.ts";

const A = 1;
const B = 2;
const T0 = Date.parse("2026-07-26T13:00:00+00:00");
/** Start of lap `n` when every lap takes 80s. */
const at = (n: number) => new Date(T0 + (n - 1) * 80_000).toISOString();

function lap(driver: number, n: number, over: Partial<Lap> = {}): Lap {
  return {
    session_key: 1,
    driver_number: driver,
    lap_number: n,
    date_start: at(n),
    lap_duration: 80,
    duration_sector_1: null,
    duration_sector_2: null,
    duration_sector_3: null,
    i1_speed: null,
    i2_speed: null,
    st_speed: null,
    is_pit_out_lap: false,
    ...over,
  };
}

const race = (over: Record<number, Partial<Lap>> = {}) =>
  [A, B].flatMap((d) =>
    Array.from({ length: 12 }, (_, i) => lap(d, i + 1, d === A ? over[i + 1] : undefined)),
  );

const stop = (n: number, over: Partial<PitStop> = {}): PitStop => ({
  session_key: 1,
  driver_number: A,
  lap_number: n,
  pit_duration: 22,
  date: null,
  ...over,
});

const flag = (date: string, message: string, session = 1): RaceControlRow => ({
  id: 0,
  session_key: session,
  date,
  category: "SafetyCar",
  flag: null,
  scope: null,
  sector: null,
  driver_number: null,
  message,
});

/** Lap numbers of driver A that aren't racing laps, with the reason. */
function left(laps: Lap[], pit: PitStop[] = [], rc: RaceControlRow[] = []) {
  const mine = lapStatuses(laps, pit, rc, A, B).get(A) ?? new Map();
  return Object.fromEntries([...mine].filter(([, status]) => status !== "racing"));
}

test("lap 1 is the only lap left out of a clean race", () => {
  assert.deepEqual(left(race()), { 1: "start" });
});

test("laps into and out of the pits are left out", () => {
  assert.deepEqual(left(race({ 6: { is_pit_out_lap: true } }), [stop(5)]), {
    1: "start",
    5: "pit",
    6: "pit",
  });
});

test("either source alone is enough to spot a stop", () => {
  // No `pit` row (Budapest, lap 39)…
  assert.deepEqual(left(race({ 6: { is_pit_out_lap: true } })), { 1: "start", 5: "pit", 6: "pit" });
  // …and a stop with no out-lap after it.
  assert.deepEqual(left(race(), [stop(12)]), { 1: "start", 12: "pit" });
});

test("a stop only counts for the driver who made it", () => {
  const statuses = lapStatuses(race(), [stop(5)], [], A, B);
  assert.equal(statuses.get(A)?.get(5), "pit");
  assert.equal(statuses.get(B)?.get(5), "racing");
});

test("laps touched by a safety car are left out", () => {
  const rc = [flag(at(4), "SAFETY CAR DEPLOYED"), flag(at(6), "SAFETY CAR IN THIS LAP")];
  assert.deepEqual(left(race(), [], rc), { 1: "start", 4: "safetyCar", 5: "safetyCar" });
});

test("1.25 times the pair's median is the limit", () => {
  const over = { 7: { lap_duration: 100 }, 8: { lap_duration: 100.1 } };
  assert.deepEqual(left(race(over)), { 1: "start", 8: "slow" });
});

test("a lap without a time has no status; one without a start time is still judged", () => {
  const laps = race({ 3: { lap_duration: null }, 4: { date_start: null } });
  const mine = lapStatuses(laps, [], [flag(at(9), "VSC DEPLOYED"), flag(at(10), "VSC ENDING")], A, B);
  assert.equal(mine.get(A)?.has(3), false);
  assert.equal(mine.get(A)?.get(4), "racing");
});

test("rows held from another race are ignored", () => {
  const rc = [flag(at(4), "SAFETY CAR DEPLOYED", 2), flag(at(6), "SAFETY CAR IN THIS LAP", 2)];
  assert.deepEqual(left(race(), [stop(5, { session_key: 2 })], rc), { 1: "start" });
});
