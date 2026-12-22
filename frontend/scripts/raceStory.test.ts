/**
 * The pace sentence, against two real races of 2026. Averaging the size of
 * each gap instead of the gap itself put Abu Dhabi at 0.515s and São Paulo at
 * 0.543s, so the figures below are the regression to watch.
 *
 * fixtures/race-pace-2026.json holds the pair's laps, their pit stops and
 * every race control row that mentions a safety car or a clear track, as the
 * API returned them.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { deriveDelta } from "../src/lib/delta.ts";
import { paceDomain } from "../src/lib/paceDomain.ts";
import { lapStatuses } from "../src/lib/racingLaps.ts";
import { summarizeRace } from "../src/lib/raceStory.ts";
import type { Lap, PitStop, RaceControlRow } from "../src/api/types.ts";
import type { DriverPair, DriverRef, TeamSlug } from "../src/teams.ts";

interface RawRace {
  session_key: number;
  laps: [number, number, string | null, number | null, boolean | null][];
  pit: [number, number, number | null][];
  raceControl: [string, string][];
}

const fixture = JSON.parse(
  readFileSync(new URL("./fixtures/race-pace-2026.json", import.meta.url), "utf8"),
) as { abuDhabi: RawRace; saoPaulo: RawRace };

function rows({ session_key, laps, pit, raceControl }: RawRace) {
  return {
    laps: laps.map(
      ([driver_number, lap_number, date_start, lap_duration, is_pit_out_lap]): Lap => ({
        session_key,
        driver_number,
        lap_number,
        date_start,
        lap_duration,
        is_pit_out_lap,
        duration_sector_1: null,
        duration_sector_2: null,
        duration_sector_3: null,
        i1_speed: null,
        i2_speed: null,
        st_speed: null,
      }),
    ),
    pit: pit.map(
      ([driver_number, lap_number, pit_duration]): PitStop => ({
        session_key,
        driver_number,
        lap_number,
        pit_duration,
        date: null,
      }),
    ),
    raceControl: raceControl.map(
      ([date, message], id): RaceControlRow => ({
        id,
        session_key,
        date,
        message,
        category: null,
        flag: null,
        scope: null,
        sector: null,
        driver_number: null,
      }),
    ),
  };
}

const driver = (number: number, lastName: string, teamSlug: TeamSlug, slot: 0 | 1): DriverRef => ({
  number,
  lastName,
  fullName: lastName,
  acronym: lastName.slice(0, 3).toUpperCase(),
  teamSlug,
  slot,
});

function summarize(raw: RawRace, pair: DriverPair) {
  const { laps, pit, raceControl } = rows(raw);
  const delta = deriveDelta(laps, pair[0].number, pair[1].number);
  return summarizeRace(laps, pit, raceControl, delta, pair);
}

const FERRARI: DriverPair = [driver(16, "Leclerc", "ferrari", 0), driver(44, "Hamilton", "ferrari", 1)];
const RED_BULL: DriverPair = [driver(3, "Verstappen", "redbull", 0), driver(6, "Hadjar", "redbull", 1)];

test("Abu Dhabi: Hamilton 0.131s a lap over Leclerc", () => {
  const summary = summarize(fixture.abuDhabi, FERRARI);
  assert.equal(summary.avgGap?.toFixed(3), "0.131");
  assert.equal(summary.fasterDriverName, "Hamilton");
  assert.match(summary.story, /^Hamilton outpaced Leclerc by 0\.131s\/lap on average/);
});

test("São Paulo: Verstappen 0.100s a lap over Hadjar", () => {
  const summary = summarize(fixture.saoPaulo, RED_BULL);
  assert.equal(summary.avgGap?.toFixed(3), "0.100");
  assert.equal(summary.fasterDriverName, "Verstappen");
  assert.match(summary.story, /^Verstappen outpaced Hadjar by 0\.100s\/lap on average/);
});

test("the pair's order doesn't change who was faster", () => {
  const summary = summarize(fixture.abuDhabi, [FERRARI[1], FERRARI[0]]);
  assert.equal(summary.avgGap?.toFixed(3), "0.131");
  assert.equal(summary.fasterDriverName, "Hamilton");
});

test("São Paulo's wet laps stay on the lap-time chart", () => {
  const { laps, pit, raceControl } = rows(fixture.saoPaulo);
  const statuses = lapStatuses(laps, pit, raceControl, 3, 6);
  const racing = laps.filter(
    (l) => statuses.get(l.driver_number)?.get(l.lap_number) === "racing",
  );
  const { lo, hi } = paceDomain(racing.map((l) => l.lap_duration as number));

  const wet = laps.filter(
    (l) =>
      l.driver_number === 3 &&
      ((l.lap_number >= 2 && l.lap_number <= 16) || (l.lap_number >= 64 && l.lap_number <= 71)),
  );
  const shown = wet.filter((l) => l.lap_duration! >= lo && l.lap_duration! <= hi);
  assert.equal(wet.length, 23);
  assert.ok(shown.length >= 22, `only ${shown.length} of ${wet.length} wet laps shown`);
});
