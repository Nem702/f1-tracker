import type { Lap, PitStop, RaceControlRow } from "../api/types";
import { buildScIntervals, lapIsNeutralised } from "./heroRace.ts";
import { quantile } from "./paceDomain.ts";

/** "racing", or the reason a lap doesn't count as one. */
export type LapStatus = "racing" | "start" | "pit" | "safetyCar" | "slow";

/** driver number → lap number → status. A lap without a recorded time has no
 *  entry. */
export type LapStatuses = Map<number, Map<number, LapStatus>>;

/** Slower than this multiple of the pair's median isn't racing: a red flag,
 *  a spin, a car nursed home. Wet laps in a mixed race stay under it. */
const SLOW_FACTOR = 1.25;

/**
 * The one rule for what counts as a racing lap, shared by the pace sentence,
 * its tile and the lap-time chart. Left out: lap 1, laps into and out of the
 * pits, laps under a safety car (virtual ones included), and laps slower than
 * SLOW_FACTOR times the pair's median.
 *
 * Pit laps come from two places because neither is complete: some stops have
 * no `pit` row, and at Melbourne the row carries the out-lap's number, not
 * the in-lap's.
 *
 * `pit` and `raceControl` arrive on their own fetches and hold the previous
 * race's rows until then, so rows from another session are ignored.
 */
export function lapStatuses(
  laps: Lap[],
  pit: PitStop[],
  raceControl: RaceControlRow[],
  aNumber: number | null,
  bNumber: number | null,
): LapStatuses {
  const statuses: LapStatuses = new Map();
  const timed = laps.filter(
    (l) =>
      l.lap_duration !== null && (l.driver_number === aNumber || l.driver_number === bNumber),
  );
  if (timed.length === 0) return statuses;

  const session = timed[0].session_key;
  const { intervals } = buildScIntervals(raceControl.filter((r) => r.session_key === session));
  const slow =
    SLOW_FACTOR *
    quantile(
      timed.map((l) => l.lap_duration as number).sort((x, y) => x - y),
      0.5,
    );

  for (const driver of [aNumber, bNumber]) {
    if (driver === null) continue;
    const pitLaps = new Set<number>();
    for (const p of pit) {
      if (p.session_key === session && p.driver_number === driver) pitLaps.add(p.lap_number);
    }
    for (const l of laps) {
      if (l.driver_number !== driver || !l.is_pit_out_lap) continue;
      pitLaps.add(l.lap_number);
      pitLaps.add(l.lap_number - 1);
    }

    const mine = new Map<number, LapStatus>();
    for (const l of timed) {
      if (l.driver_number !== driver) continue;
      const seconds = l.lap_duration as number;
      const start = l.date_start ? Date.parse(l.date_start) : NaN;
      let status: LapStatus = "racing";
      if (l.lap_number === 1) status = "start";
      else if (pitLaps.has(l.lap_number)) status = "pit";
      else if (lapIsNeutralised(start, start + seconds * 1000, intervals)) status = "safetyCar";
      else if (seconds > slow) status = "slow";
      mine.set(l.lap_number, status);
    }
    statuses.set(driver, mine);
  }
  return statuses;
}
