// Corner / Straight mode: turns the front and rear flaps together.
// `poseFlaps(root, 0)` is corner mode, `poseFlaps(root, 1)` straight mode, between them the move.
import type { Pt } from "./types.ts";
import { XR } from "./ruleBoxes.ts";
import * as F from "./frontWing.ts";
import * as W from "./rearWing.ts";

/** How long the move takes. The rules allow 0.4 s at most (C3.10.10, C3.11.6). */
export const MOVE_MS = 400;
export const AXLES = {
  front: { pivot: F.PIVOT, rod: F.ROD1, deg: F.STRAIGHT_DEG },
  rear: { pivot: W.PIVOT, rod: W.ROD1, deg: W.STRAIGHT_DEG },
};

/** How far each flap's front and back edge move when seen from above, in mm. */
const edges = (wing: typeof F | typeof W, flap: readonly Pt[], x0: number) => {
  const span = (deg: number) => { const x = flap.map((p) => wing.rot(p, deg)[0]); return [x0 + Math.min(...x), x0 + Math.max(...x)]; };
  return [span(0), span(wing.STRAIGHT_DEG)];
};
export const SLIDES: Record<string, number[][]> = {
  "front-0": edges(F, F.FLAP1, 0), "front-1": edges(F, F.FLAP2, 0),
  "rear-0": edges(W, W.FLAP1, XR), "rear-1": edges(W, W.FLAP2, XR),
};

/** Just the bit of the DOM this needs, so it type-checks in Node too. */
interface Root { querySelectorAll(selector: string): { forEach(fn: (el: { setAttribute(name: string, value: string): void }) => void): void } }

export function poseFlaps(root: Root, k: number, axles = AXLES, slides = SLIDES) {
  for (const [name, { pivot: [px, pz], rod, deg }] of Object.entries(axles)) {
    const a = (-k * deg * Math.PI) / 180, u = rod[0] - px, v = rod[1] - pz;
    root.querySelectorAll(`[data-flaps=${name}]`).forEach((g) => g.setAttribute("transform", `rotate(${k * deg} ${px} ${-pz})`));
    root.querySelectorAll(`[data-rod=${name}]`).forEach((l) => {
      l.setAttribute("x2", String(px + u * Math.cos(a) - v * Math.sin(a)));
      l.setAttribute("y2", String(-(pz + u * Math.sin(a) + v * Math.cos(a))));
    });
  }
  for (const [name, [[a0, b0], [a1, b1]]] of Object.entries(slides)) {
    // The front flaps are swept, so they only slide. The straight rear ones also change length.
    const size = name.startsWith("rear") ? 1 + k * ((b1 - a1) / (b0 - a0) - 1) : 1;
    const shift = name.startsWith("rear") ? a0 + k * (a1 - a0) - size * a0 : (k * (a1 - a0 + b1 - b0)) / 2;
    root.querySelectorAll(`[data-slide=${name}]`).forEach((g) => g.setAttribute("transform", `matrix(${size} 0 0 1 ${shift} 0)`));
  }
}
