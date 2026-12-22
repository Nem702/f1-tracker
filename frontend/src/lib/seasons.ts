// The season picker's pure parts: which seasons exist, which one is shown,
// how it rides in the URL, and the Last race recap for a season that isn't
// the newest. DOM-free like selectableRaces.ts, so node --test reaches it.

import type { OfficialResult, PreviousRaceRecap, Race, RaceWeekend } from "../api/types";

/** Seasons with at least one selectable race, newest first. Derived from the
 *  one /api/races fetch (every season) rather than /api/seasons, so the
 *  picker can't offer a season whose races aren't loaded, and the page
 *  doesn't wait on a second request before it knows which races to show.
 *  `races` should already be filterSelectableRaces output: a season holding
 *  only cancelled rounds (no laps) is not offered. */
export function seasonsFromRaces(races: Race[]): number[] {
  const years = new Set<number>();
  for (const r of races) if (r.year != null) years.add(r.year);
  return [...years].sort((a, b) => b - a);
}

/** The season to show: the one asked for when it exists, otherwise the
 *  newest (which always has a finished race, see seasonsFromRaces). Null
 *  only while there are no seasons at all. */
export function resolveSeason(requested: number | null, seasons: number[]): number | null {
  if (requested !== null && seasons.includes(requested)) return requested;
  return seasons[0] ?? null;
}

/** Whether a season has no races left, so its standings are final. Null while
 *  the race-weekend payload that says so is missing. */
export function isSeasonOver(
  season: number,
  weekend: Pick<RaceWeekend, "standings_season" | "season_complete"> | null,
): boolean | null {
  if (weekend === null || weekend.standings_season === null) return null;
  if (season !== weekend.standings_season) return season < weekend.standings_season;
  return weekend.season_complete;
}

/** `?season=2026` → 2026. Anything else (missing, "abc", "20x6") → null. */
export function readSeasonParam(search: string): number | null {
  const raw = new URLSearchParams(search).get("season");
  if (raw === null || !/^\d{4}$/.test(raw)) return null;
  return Number(raw);
}

/** The same URL with ?season= set, every other part (other params, the
 *  #section hash) kept. */
export function withSeasonParam(href: string, season: number): string {
  const url = new URL(href);
  url.searchParams.set("season", String(season));
  return url.toString();
}

/** The Last race header's podium + fastest lap, built from a race's official
 *  result. /api/race-weekend's previous_race only ever describes the newest
 *  race overall, so a past season's last race needs this instead. */
export function recapFromResult(result: OfficialResult, date: string): PreviousRaceRecap {
  const classified = result.race.filter((r) => r.position != null);
  return {
    season: result.season,
    round: result.round,
    race_name: result.race_name,
    date,
    top3: classified.slice(0, 3),
    fastest_lap: result.race.find((r) => r.fastest_lap_rank === 1) ?? null,
    sprint_top3: result.sprint ? result.sprint.slice(0, 3) : null,
  };
}
