import { test } from "node:test";
import assert from "node:assert/strict";

import {
  isSeasonOver,
  readSeasonParam,
  recapFromResult,
  resolveSeason,
  seasonsFromRaces,
  withSeasonParam,
} from "../src/lib/seasons.ts";
import type { OfficialResult, Race, RaceResultRow } from "../src/api/types.ts";

function race(session_key: number, year: number | null): Race {
  return {
    session_key,
    location: "Somewhere",
    country_name: null,
    circuit_short_name: null,
    date_start: `${year ?? 2026}-05-01T13:00:00Z`,
    date_end: null,
    year,
    has_laps: true,
  };
}

test("seasons are distinct years, newest first, nulls skipped", () => {
  const races = [race(1, 2025), race(2, 2026), race(3, 2025), race(4, null), race(5, 2024)];
  assert.deepEqual(seasonsFromRaces(races), [2026, 2025, 2024]);
});

test("no races means no seasons", () => {
  assert.deepEqual(seasonsFromRaces([]), []);
});

test("a requested season that exists is kept", () => {
  assert.equal(resolveSeason(2025, [2026, 2025]), 2025);
});

test("no request, or an unknown season, falls back to the newest", () => {
  assert.equal(resolveSeason(null, [2026, 2025]), 2026);
  assert.equal(resolveSeason(1999, [2026, 2025]), 2026);
  assert.equal(resolveSeason(2026, []), null);
});

test("season param parses four digits only", () => {
  assert.equal(readSeasonParam("?season=2025"), 2025);
  assert.equal(readSeasonParam("?x=1&season=2026"), 2026);
  assert.equal(readSeasonParam(""), null);
  assert.equal(readSeasonParam("?season=abc"), null);
  assert.equal(readSeasonParam("?season=20256"), null);
  assert.equal(readSeasonParam("?season="), null);
});

test("setting the season keeps other params and the hash", () => {
  assert.equal(
    withSeasonParam("https://f1-tracker.dev/?x=1#compare", 2025),
    "https://f1-tracker.dev/?x=1&season=2025#compare",
  );
  assert.equal(
    withSeasonParam("https://f1-tracker.dev/?season=2026", 2025),
    "https://f1-tracker.dev/?season=2025",
  );
});

function row(position: number | null, code: string, fastest: number | null = null): RaceResultRow {
  return {
    position,
    position_text: position == null ? "R" : String(position),
    points: null,
    driver_code: code,
    driver_name: code,
    constructor_name: null,
    grid: null,
    laps: null,
    status: null,
    time: null,
    fastest_lap_rank: fastest,
    fastest_lap_time: fastest === 1 ? "1:20.000" : null,
  };
}

test("recap takes the classified top three and the fastest lap", () => {
  const result: OfficialResult = {
    season: 2025,
    round: 24,
    race_name: "Abu Dhabi Grand Prix",
    has_sprint: false,
    qualifying: [],
    race: [row(1, "AAA"), row(2, "BBB"), row(3, "CCC", 1), row(4, "DDD")],
    sprint: null,
  };
  const recap = recapFromResult(result, "2025-12-07T13:00:00Z");
  assert.equal(recap.race_name, "Abu Dhabi Grand Prix");
  assert.deepEqual(recap.top3.map((r) => r.driver_code), ["AAA", "BBB", "CCC"]);
  assert.equal(recap.fastest_lap?.driver_code, "CCC");
  assert.equal(recap.sprint_top3, null);
});

test("a season is over once it has no races left, or a later one has standings", () => {
  const running = { standings_season: 2026, season_complete: false };
  assert.equal(isSeasonOver(2026, running), false);
  assert.equal(isSeasonOver(2026, { ...running, season_complete: true }), true);
  assert.equal(isSeasonOver(2025, running), true);
  // A new season's first race can be listed before its standings are.
  assert.equal(isSeasonOver(2027, { standings_season: 2026, season_complete: true }), false);
});

test("without the race-weekend payload it isn't known whether a season is over", () => {
  assert.equal(isSeasonOver(2026, null), null);
  assert.equal(isSeasonOver(2026, { standings_season: null, season_complete: false }), null);
});
