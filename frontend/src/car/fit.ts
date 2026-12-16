// Do the parts fit together? The rulebook checks only compare one part with the FIA's limits, so
// they pass even when two parts that belong together don't meet. These look at the parts themselves.
import type { Check, Pt, Shape } from "./types.ts";
import { inside } from "./rearWing.ts";

type Outline = { pts: readonly Pt[] };
/** How far apart two parts may be and still count as touching, in mm. Less than half a pixel up close. */
const TOUCH = 0.5;
/** An outline with a point at least every 3 mm, so long straight edges count too. */
const fine = ({ pts }: Outline) => pts.flatMap((a, i): Pt[] => {
  const b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
  return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
});
/** From a point to the nearest bit of an outline. */
const away = ([x, z]: Pt, { pts }: Outline) => pts.reduce((best, a, i) => {
  const b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l));
  return Math.min(best, Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz));
}, Infinity);
const apart = (a: Outline, b: Outline) => Math.min(...fine(a).map((p) => away(p, b)));
/** How deep one part reaches into the other. 0 when they only touch. */
const deep = (a: Outline, b: Outline) => Math.max(0, ...[[a, b], [b, a]].flatMap(([p, q]) => fine(p).filter((v) => inside(q.pts, v, 0)).map((v) => away(v, q))));
const mm = (v: number) => `${v.toFixed(1)} mm`;

/** Two parts share a face: no gap, and neither reaches into the other. */
export const touch = (name: string, a: Outline, b: Outline): Check => {
  const gap = apart(a, b), over = deep(a, b);
  return { name: `${name} meet`, ok: gap <= TOUCH && over <= TOUCH, detail: over > TOUCH ? `overlap by ${mm(over)}` : `${mm(gap)} apart` };
};
/** A part ends inside another one, which is drawn on top and hides the end. */
export const joins = (name: string, a: Outline, b: Outline): Check => ({ name: `${name} join`, ok: deep(a, b) > TOUCH, detail: `${mm(apart(a, b))} apart` });
/** Both corners of a pipe's end sit inside the part that hides them, so none pokes out. A pipe's last two edges are its ends. */
export const tucked = (name: string, pipe: Pick<Shape, "edges">, end: "start" | "end", into: Outline): Check => {
  const corners = pipe.edges[pipe.edges.length - (end === "start" ? 1 : 2)], bad = corners.filter((p) => !inside(into.pts, p, 0));
  return { name: `${name} hidden`, ok: !bad.length, detail: bad.map((p) => p.map(Math.round).join(",")).join(" | ") };
};
/** Two parts that have nothing to do with each other keep their distance. */
export const clear = (name: string, a: Outline, b: Outline, min = 5): Check => {
  const gap = apart(a, b), over = deep(a, b);
  return { name: `${name} stay apart`, ok: gap >= min && !over, detail: over ? `overlap by ${mm(over)}` : mm(gap) };
};
/** These points lie on the outline of a part. */
export const on = (name: string, points: readonly Pt[], part: Outline): Check => {
  const off = Math.max(...points.map((p) => away(p, part)));
  return { name, ok: off <= TOUCH, detail: `${mm(off)} off` };
};
/** A part stays inside its window, unless something in front hides the place where it's cut. */
export const shown = (name: string, part: Outline, windows: readonly Outline[], hidden: readonly Outline[] = []): Check => {
  const bad = fine(part).filter((p) => ![...windows, ...hidden].some((w) => inside(w.pts, p, 1)));
  return { name: `${name} not cut off by its window`, ok: !bad.length, detail: bad.slice(0, 3).map((p) => p.slice(0, 2).map(Math.round).join(",")).join(" | ") };
};
/** A straight edge that is nearly level or upright must be exactly that: 1 degree off looks like a mistake. */
export const straight = (name: string, parts: Record<string, Pick<Shape, "edges">>): Check => {
  const bad = Object.entries(parts).flatMap(([part, { edges }]) => edges.filter(([a, b]) => {
    const dx = Math.abs(b[0] - a[0]), dz = Math.abs(b[1] - a[1]), small = Math.min(dx, dz);
    return small > 0.05 && Math.atan2(small, Math.max(dx, dz)) < (1.5 * Math.PI) / 180;
  }).map(([a, b]) => `${part} ${a.slice(0, 2).map(Math.round).join(",")} to ${b.slice(0, 2).map(Math.round).join(",")}`));
  return { name, ok: !bad.length, detail: bad.join(" | ") };
};
/** Small parts stay inside the case they belong in. */
export const enclosed = (name: string, parts: readonly Outline[], box: Outline): Check => {
  const bad = parts.flatMap((s) => s.pts).filter((p) => !inside(box.pts, p, 0));
  return { name: `${name} inside`, ok: !bad.length, detail: bad.slice(0, 3).map((p) => p.slice(0, 2).map(Math.round).join(",")).join(" | ") };
};
