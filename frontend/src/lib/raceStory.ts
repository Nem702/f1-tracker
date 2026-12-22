import type { Lap, PitStop, RaceControlRow } from "../api/types";
import type { DriverPair } from "../teams";
import type { PairDelta } from "./delta";
import { fmtLapTime } from "../format.ts";
import { lapStatuses } from "./racingLaps.ts";

/** Everything the #compare header insight and the stat tiles display,
 *  derived in one place from one set of inputs — so the sentence and the
 *  tiles can never disagree. Telemetry.tsx computes this from an atomic
 *  per-race snapshot (label + data captured together once every fetch for
 *  the race has landed). */
export interface RaceSummary {
  fastestLap: { driver: number; duration: number } | null;
  /** Last name of whoever set fastestLap, resolved against the pair. */
  fastestDriverName: string | null;
  lapsCompleted: number;
  pitStopCount: number;
  /** The pair's average gap per lap, over the laps that were racing laps for
   *  both (lib/racingLaps.ts). Signed before averaging, so laps won by one
   *  driver cancel laps won by the other. Null when they share no such lap. */
  avgGap: number | null;
  /** Last name of whoever was faster by avgGap; null when dead even. */
  fasterDriverName: string | null;
  sameTeam: boolean;
  /** The woven one-sentence race story. */
  story: string;
}

export function summarizeRace(
  laps: Lap[],
  pit: PitStop[],
  raceControl: RaceControlRow[],
  delta: PairDelta[],
  pair: DriverPair | null,
): RaceSummary {
  const aNumber = pair?.[0].number ?? null;
  const bNumber = pair?.[1].number ?? null;
  const isTracked = (n: number) => n === aNumber || n === bNumber;
  const sameTeam = pair !== null && pair[0].teamSlug === pair[1].teamSlug;

  let fastestLap: { driver: number; duration: number } | null = null;
  for (const lap of laps) {
    if (lap.lap_duration == null) continue;
    if (!isTracked(lap.driver_number)) continue;
    if (!fastestLap || lap.lap_duration < fastestLap.duration) {
      fastestLap = { driver: lap.driver_number, duration: lap.lap_duration };
    }
  }

  const fastestDriverName =
    fastestLap === null || pair === null
      ? null
      : fastestLap.driver === aNumber
        ? pair[0].lastName
        : pair[1].lastName;

  let lapsCompleted = 0;
  for (const lap of laps) {
    if (!isTracked(lap.driver_number)) continue;
    if (lap.lap_number > lapsCompleted) lapsCompleted = lap.lap_number;
  }

  const pitStopCount = pit.filter(
    (p) => p.pit_duration !== null && isTracked(p.driver_number),
  ).length;

  const statuses = lapStatuses(laps, pit, raceControl, aNumber, bNumber);
  const isRacing = (driver: number | null, lap: number) =>
    driver !== null && statuses.get(driver)?.get(lap) === "racing";
  const racing = delta.filter(
    (d) => isRacing(aNumber, d.lap_number) && isRacing(bNumber, d.lap_number),
  );
  // delta = b_duration - a_duration (lib/delta.ts), so a positive mean says A
  // averaged shorter laps.
  const meanDelta =
    racing.length === 0 ? null : racing.reduce((acc, d) => acc + d.delta, 0) / racing.length;
  const avgGap = meanDelta === null ? null : Math.abs(meanDelta);
  const fasterDriverName =
    pair === null || meanDelta === null || Math.abs(meanDelta) < 0.0005
      ? null
      : pair[meanDelta > 0 ? 0 : 1].lastName;

  return {
    fastestLap,
    fastestDriverName,
    lapsCompleted,
    pitStopCount,
    avgGap,
    fasterDriverName,
    sameTeam,
    story: buildStory({
      pair,
      sameTeam,
      fastestLap,
      fastestDriverName,
      lapsCompleted,
      pitStopCount,
      avgGap,
      fasterDriverName,
    }),
  };
}

interface StoryInputs {
  pair: DriverPair | null;
  sameTeam: boolean;
  fastestLap: { driver: number; duration: number } | null;
  fastestDriverName: string | null;
  lapsCompleted: number;
  pitStopCount: number;
  avgGap: number | null;
  fasterDriverName: string | null;
}

/** A short race-weekend story, not just a number: pace gap + who set the
 *  pair's fastest lap + how many laps/stops it took, woven into one
 *  sentence rather than left as four disconnected tiles. */
function buildStory({
  pair,
  sameTeam,
  fastestLap,
  fastestDriverName,
  lapsCompleted,
  pitStopCount,
  avgGap,
  fasterDriverName,
}: StoryInputs): string {
  if (!pair) {
    return "Select a driver pair to see the story of their race weekend.";
  }
  const [a, b] = pair;
  if (lapsCompleted === 0) {
    return `No lap data yet for ${a.lastName} and ${b.lastName} this weekend.`;
  }

  const paceClause =
    avgGap === null
      ? `${a.lastName} and ${b.lastName} haven't gone head-to-head on track yet`
      : fasterDriverName === null
        ? `${a.lastName} and ${b.lastName} were dead even on average pace`
        : `${fasterDriverName} outpaced ${fasterDriverName === a.lastName ? b.lastName : a.lastName} by ${avgGap.toFixed(3)}s/lap on average${sameTeam ? " as teammates" : ""}`;

  const fastestClause = fastestLap
    ? `, with ${fastestDriverName} setting the pair's fastest lap at ${fmtLapTime(fastestLap.duration)}`
    : "";

  const lapWord = lapsCompleted === 1 ? "lap" : "laps";
  const stopWord = pitStopCount === 1 ? "stop" : "stops";

  return `${paceClause}${fastestClause}, across ${lapsCompleted} ${lapWord} and ${pitStopCount} pit ${stopWord} between them.`;
}
