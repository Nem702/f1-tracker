// Moves the flaps for Corner / Straight mode. Kept apart from `flapMotion.ts`, which works out the
// numbers: importing that runs the rear wing's gap solver, so the page gets the numbers at build time
// (`scripts/car-build.ts`) and imports only this file.
// `poseFlaps(root, 0, …)` is corner mode, `poseFlaps(root, 1, …)` straight mode, between them the move.

/** How long the move takes. The rules allow 0.4 s at most (C3.10.10, C3.11.6). */
export const MOVE_MS = 400;

/** Where a wing's flaps turn (pivot, in mm, side view), where the rod that moves them meets them,
 *  and how far they turn in straight mode. */
export interface Axle { pivot: readonly number[]; rod: readonly number[]; deg: number }
/** Per flap seen from above: its front and back edge in corner mode, then in straight mode. */
export type Slides = Record<string, number[][]>;

/** Just the bit of the DOM this needs, so it type-checks in Node too. */
interface Root { querySelectorAll(selector: string): { forEach(fn: (el: { setAttribute(name: string, value: string): void }) => void): void } }

export function poseFlaps(root: Root, k: number, axles: Record<string, Axle>, slides: Slides) {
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
