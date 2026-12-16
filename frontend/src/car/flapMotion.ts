// Corner / Straight mode: the numbers that turn the front and rear flaps together.
// `poseFlaps` in `pose.ts` uses them. Importing this file runs the rear wing's gap solver (about 1.5 s),
// so the page never does: `scripts/car-build.ts` writes these numbers at build time.
import type { Pt } from "./types.ts";
import type { Axle, Slides } from "./pose.ts";
import { XR } from "./ruleBoxes.ts";
import * as F from "./frontWing.ts";
import * as W from "./rearWing.ts";

export { MOVE_MS, poseFlaps } from "./pose.ts";

export const AXLES: Record<"front" | "rear", Axle> = {
  front: { pivot: F.PIVOT, rod: F.ROD1, deg: F.STRAIGHT_DEG },
  rear: { pivot: W.PIVOT, rod: W.ROD1, deg: W.STRAIGHT_DEG },
};

/** How far each flap's front and back edge move when seen from above, in mm. */
const edges = (wing: typeof F | typeof W, flap: readonly Pt[], x0: number) => {
  const span = (deg: number) => { const x = flap.map((p) => wing.rot(p, deg)[0]); return [x0 + Math.min(...x), x0 + Math.max(...x)]; };
  return [span(0), span(wing.STRAIGHT_DEG)];
};
export const SLIDES: Slides = {
  "front-0": edges(F, F.FLAP1, 0), "front-1": edges(F, F.FLAP2, 0),
  "rear-0": edges(W, W.FLAP1, XR), "rear-1": edges(W, W.FLAP2, XR),
};
