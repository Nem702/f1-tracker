/** Linearly-interpolated quantile of an already-sorted array. */
export function quantile(sorted: number[], p: number): number {
  const i = (sorted.length - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
}

/** The share of racing laps allowed off the top of the chart. */
const CLIP = 0.02;

/** Seconds. Two of them always hold two whole-second labels. */
const MIN_SPAN = 2;

/** LapTimeChart's Y range, from the pair's racing laps (lib/racingLaps.ts).
 *
 *  Every racing lap fits except the slowest 2%, so one lap lost to a mistake
 *  can't flatten the rest. The laps that aren't racing must be left out by the
 *  caller: guessing them from lap times alone, as this used to, can't tell a
 *  safety car from rain, and hid 42% of the laps in a wet São Paulo race. */
export function paceDomain(racing: number[]): { lo: number; hi: number } {
  const s = [...racing].sort((a, b) => a - b);
  const fastest = s[0];
  const slowest = s[s.length - 1 - Math.round(s.length * CLIP)];
  const span = slowest - fastest;
  const pad = Math.max(0.04 * span, (MIN_SPAN - span) / 2);
  return { lo: fastest - pad, hi: slowest + pad };
}

/** Whole-second axis labels inside [lo, hi], at most `max` of them. */
export function wholeSecondTicks(lo: number, hi: number, max = 6): number[] {
  for (const step of [1, 2, 5, 10, 15, 30, 60, 300, 600]) {
    const first = Math.ceil(lo / step) * step;
    const count = Math.floor((hi - first) / step) + 1;
    if (count <= max) return Array.from({ length: count }, (_, i) => first + i * step);
  }
  return [];
}
