// Machined parts: straight edges, true arcs, pipes of constant width. Use these for anything a
// machine would make (engine, gearbox, pipes). `curve()` in shapes.ts is for bodywork: it bulges
// past its own points, which suits a sidepod and makes an engine block look lumpy.
import type { Pt, Shape } from "./types.ts";

const f = (v: number) => +v.toFixed(2), STEPS = 12;
const xy = ([x, z]: Pt) => `${f(x)} ${f(-z)}`;
const unit = (a: Pt, b: Pt): [number, number, number] => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; };

/** The arc that rounds corner `c` between `p` and `q`. `left`: the line turns left there. */
interface Arc { from: Pt; to: Pt; mid: Pt; r: number; cut: number; left: boolean }
function arc(p: Pt, c: Pt, q: Pt, r: number): Arc {
  const a = unit(c, p), b = unit(c, q), left = a[1] * b[0] - a[0] * b[1] > 0;
  const half = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 2;
  if (!r || half > Math.PI / 2 - 1e-6) return { from: c, to: c, mid: c, r: 0, cut: 0, left };
  const cut = r / Math.tan(half), far = r / Math.sin(half), m = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...m);
  return { from: [c[0] + a[0] * cut, c[1] + a[1] * cut], to: [c[0] + b[0] * cut, c[1] + b[1] * cut], mid: [c[0] + (m[0] / l) * far, c[1] + (m[1] / l) * far], r, cut, left };
}
/** Points along an arc, both ends included, at `r` from its middle. */
const along = ({ from, to, mid, r: own }: Arc, r = own): Pt[] => {
  if (!own) return [from];
  const a = Math.atan2(from[1] - mid[1], from[0] - mid[0]); let b = Math.atan2(to[1] - mid[1], to[0] - mid[0]) - a;
  if (b > Math.PI) b -= 2 * Math.PI; if (b < -Math.PI) b += 2 * Math.PI;
  return Array.from({ length: STEPS + 1 }, (_, i) => [mid[0] + r * Math.cos(a + (b * i) / STEPS), mid[1] + r * Math.sin(a + (b * i) / STEPS)]);
};
/** Corners must fit: a radius that is too big would quietly change the shape, so it stops here. */
const fits = (arcs: Arc[], line: readonly Pt[], closed: boolean) => line.forEach((c, i) => {
  const next = closed ? (i + 1) % line.length : i + 1;
  if (next < line.length && arcs[i].cut + arcs[next].cut > unit(c, line[next])[2] + 0.01) throw new Error(`corner radius too big near ${c.slice(0, 2).join(", ")}`);
});

/** A closed outline with straight edges. Each corner is [x, z, radius]; no radius means sharp. */
export function plate(line: readonly Pt[]): Shape {
  const n = line.length, arcs = line.map((c, i) => arc(line[(i + n - 1) % n], c, line[(i + 1) % n], c[2] ?? 0));
  fits(arcs, line, true);
  const d = arcs.map((a, i) => `${i ? "L" : "M"}${xy(a.from)}${a.r ? `A${f(a.r)} ${f(a.r)} 0 0 ${a.left ? 0 : 1} ${xy(a.to)}` : ""}`).join("") + "Z";
  return { d, pts: arcs.flatMap((a) => along(a)), edges: arcs.map((a, i) => [a.to, arcs[(i + 1) % n].from]) };
}
/** A level box, from x0 to x1 and z0 to z1. */
export const box = (x0: number, x1: number, z0: number, z1: number, r = 0) => plate([[x0, z0, r], [x0, z1, r], [x1, z1, r], [x1, z0, r]]);

/** A pipe along straight lines and true bends: [x, z, bend radius, half width]. Its two walls stay
 *  parallel. The half width carries on if it's left out. Where it changes, it does so on a straight,
 *  in a smooth S, so there is no kink. `walls` is the pipe without its ends, for one that opens into another part. */
export function pipe(line: readonly Pt[]): Shape & { walls: string } {
  const w: number[] = []; line.forEach((p, i) => w.push(p[3] ?? w[i - 1]));
  const last = line.length - 1, arcs = line.map((c, i) => (i && i < last ? arc(line[i - 1], c, line[i + 1], c[2] ?? 0) : arc(c, c, c, 0)));
  fits(arcs, line, false);
  // One wall as steps from point to point. `go` and `back` draw a step in either direction.
  interface Step { a: Pt; b: Pt; go: string; back: string; pts: Pt[]; flat: boolean }
  const wall = (s: 1 | -1) => {
    const steps: Step[] = []; let at: Pt | undefined;
    const off = (p: Pt, u: Pt, h: number): Pt => [p[0] - u[1] * h * s, p[1] + u[0] * h * s];
    arcs.forEach((c, i) => {
      const u = i ? unit(line[i - 1], line[i]) : unit(line[0], line[1]), a = at, b = off(c.from, u, w[i]);
      if (a && w[i] === w[i - 1]) steps.push({ a, b, go: `L${xy(b)}`, back: `L${xy(a)}`, pts: [a], flat: true });
      else if (a) {
        const h = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, p = [a[0] + u[0] * h, a[1] + u[1] * h], q = [b[0] - u[0] * h, b[1] - u[1] * h];
        const pts = Array.from({ length: STEPS }, (_, k): Pt => { const t = k / STEPS, v = 1 - t; return [0, 1].map((j) => v ** 3 * a[j] + 3 * v * v * t * p[j] + 3 * v * t * t * q[j] + t ** 3 * b[j]); });
        steps.push({ a, b, go: `C${xy(p)} ${xy(q)} ${xy(b)}`, back: `C${xy(q)} ${xy(p)} ${xy(a)}`, pts, flat: false });
      }
      at = b;
      if (!c.r) return;
      const r = c.r + (c.left === (s === 1) ? -w[i] : w[i]);
      if (r <= 0) throw new Error(`bend too tight for this width near ${line[i].slice(0, 2).join(", ")}`);
      const pts = along(c, r), turn = c.left ? 0 : 1;
      at = pts[STEPS]; steps.push({ a: pts[0], b: at, go: `A${f(r)} ${f(r)} 0 0 ${turn} ${xy(at)}`, back: `A${f(r)} ${f(r)} 0 0 ${1 - turn} ${xy(pts[0])}`, pts: pts.slice(0, -1), flat: false });
    });
    return steps;
  };
  const l = wall(1), r = wall(-1), end = (s: Step[]) => s[s.length - 1].b;
  const points = (s: Step[]) => [...s.flatMap((q) => q.pts), end(s)], go = (s: Step[]) => `M${xy(s[0].a)}${s.map((q) => q.go).join("")}`;
  return {
    d: `${go(l)}L${xy(end(r))}${r.slice().reverse().map((q) => q.back).join("")}Z`, walls: go(l) + go(r),
    pts: [...points(l), ...points(r).reverse()],
    edges: [...[...l, ...r].filter((q) => q.flat).map((q): [Pt, Pt] => [q.a, q.b]), [end(l), end(r)], [r[0].a, l[0].a]],
  };
}

const crossing = ({ pts }: { pts: readonly Pt[] }, k: 0 | 1, v: number): [number, number] => {
  const hit: number[] = [];
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if (a[k] <= v !== b[k] <= v) hit.push(a[1 - k] + ((v - a[k]) / (b[k] - a[k])) * (b[1 - k] - a[1 - k])); });
  if (!hit.length) throw new Error(`nothing to meet at ${v}`);
  return [Math.min(...hit), Math.max(...hit)];
};
/** Where an outline starts and ends at one x (its lowest and highest z), or at one height.
 *  Lines inside a part are drawn between these, so they always reach its edges. */
export const zAt = (s: { pts: readonly Pt[] }, x: number) => crossing(s, 0, x);
export const xAt = (s: { pts: readonly Pt[] }, z: number) => crossing(s, 1, z);
export const upright = (s: { pts: readonly Pt[] }, x: number) => { const [a, b] = zAt(s, x); return `M${f(x)} ${f(-b)}V${f(-a)}`; };
export const level = (s: { pts: readonly Pt[] }, z: number) => { const [a, b] = xAt(s, z); return `M${f(a)} ${f(-z)}H${f(b)}`; };

/** The inside of a hollow wing section: the cavity within a skin of constant thickness, and the spars across it. */
export function hollow(wing: readonly Pt[], skin: number, spars: readonly number[], wide = 5) {
  const s = { pts: wing }, xs = wing.map((p) => p[0]), a = Math.min(...xs), b = Math.max(...xs);
  const room = Array.from({ length: 81 }, (_, i) => a + 0.5 + ((b - a - 1) * i) / 80).filter((x) => { const [lo, hi] = zAt(s, x); return hi - lo > skin * 2 + 3; });
  const low = room.map((x): Pt => [x, zAt(s, x)[0] + skin]), high = room.map((x): Pt => [x, zAt(s, x)[1] - skin]);
  const inside = { pts: [...high, ...low.reverse()] };
  return { cavity: inside, spars: spars.map((t) => { const x = a + (b - a) * t, [l0, h0] = zAt(inside, x - wide / 2), [l1, h1] = zAt(inside, x + wide / 2); return plate([[x - wide / 2, l0], [x - wide / 2, h0], [x + wide / 2, h1], [x + wide / 2, l1]]); }) };
}
