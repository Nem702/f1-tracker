/**
 * Top speeds on the /car page: the shape of the data `scripts/car-speeds.ts` writes into
 * `speedData.ts`, and the little the page works out from it. `scripts/carSpeeds.test.ts` checks both.
 */
import type { TeamSlug } from "../../teams";

export const YEARS = [2025, 2026] as const;
export type Year = (typeof YEARS)[number];

/** A team's fastest moment of the race: the speed, and which car and lap it came from. */
export interface TopSpeed {
  kmh: number;
  /** Family name, as the race's official result gives it. */
  driver: string;
  lap: number;
}

export interface SpeedRow {
  team: TeamSlug;
  /** null: the team wasn't in that race (Cadillac in 2025), or none of its cars started. */
  speed: Record<Year, TopSpeed | null>;
}

export interface SpeedCircuit {
  /** Jolpica's circuit id, the same in both seasons. */
  id: string;
  /** Where the race is, as OpenF1 names it: the name the rest of the site uses. */
  location: string;
  /** OpenF1's session of each race, for checking a number by hand. */
  sessions: Record<Year, number>;
  /** Teams that were in a race but whose cars didn't start it. */
  didNotStart: { team: TeamSlug; year: Year }[];
  /** In the site's team order, so a team keeps its row from circuit to circuit. */
  rows: SpeedRow[];
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** The typical team's top speed: the middle of the teams' speeds that year, to the km/h. */
export const typical = (c: SpeedCircuit, year: Year) =>
  Math.round(median(c.rows.flatMap((r) => (r.speed[year] ? [r.speed[year].kmh] : []))));

/** Every circuit's scale is this many km/h wide, so a gap of 10 km/h looks the same at all of them. */
export const SCALE_SPAN = 60;
/** Room kept between a dot and either end of the scale, in km/h. */
export const SCALE_MARGIN = 2;

/** The circuit's scale: SCALE_SPAN wide around its speeds, from a multiple of 10, ticks every 10. */
export function scale(c: SpeedCircuit) {
  const all = c.rows.flatMap((r) => YEARS.flatMap((y) => (r.speed[y] ? [r.speed[y].kmh] : [])));
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  let from = Math.round(((lo + hi) / 2 - SCALE_SPAN / 2) / 10) * 10;
  if (lo - from < SCALE_MARGIN) from -= 10;
  if (from + SCALE_SPAN - hi < SCALE_MARGIN) from += 10;
  const to = from + SCALE_SPAN;
  const ticks = Array.from({ length: SCALE_SPAN / 10 + 1 }, (_, i) => from + 10 * i);
  return { from, to, ticks, at: (kmh: number) => (100 * (kmh - from)) / SCALE_SPAN };
}

/** How many circuits the typical team was faster and slower at, in the later year. */
export function changes(circuits: SpeedCircuit[]) {
  const [a, b] = YEARS;
  const diff = circuits.map((c) => typical(c, b) - typical(c, a));
  return { faster: diff.filter((d) => d > 0).length, slower: diff.filter((d) => d < 0).length, total: circuits.length };
}
