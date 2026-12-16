// Rear wing of a generic 2026 F1 car, in millimetres.
// X = distance behind the rear axle (XR), Z = height above the FIA reference
// plane, Y = distance from the centreline. Limits come from FIA 2026 Technical
// Regulations, Section C, Issue 20 (5 Aug 2026), Appendix C2. Nothing is traced.

import type { Check, Pt } from "./types.ts";

const D = Math.PI / 180;
export const bez = (p: readonly Pt[], t: number) => {
  const u = 1 - t;
  const b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  const d = [-3 * u * u, 3 * u * u - 6 * u * t, 6 * u * t - 3 * t * t, 3 * t * t];
  const s = (w: Pt, k: number) => w.reduce((a, v, i) => a + v * p[i][k], 0);
  return { x: s(b, 0), z: s(b, 1), dx: s(d, 0), dz: s(d, 1) };
};

/** Inverted aerofoil: a cubic camber line with a NACA-style thickness on it. */
export function aerofoil(camber: readonly Pt[], thick: number, { te = 2, n = 26 } = {}) {
  const top: Pt[] = [], bot: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (1 - Math.cos((Math.PI * i) / n)) / 2;
    const c = bez(camber, t);
    const L = Math.hypot(c.dx, c.dz) || 1;
    const nx = -c.dz / L, nz = c.dx / L;
    const h = thick * 5 * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4) + (te / 2) * t;
    top.push([c.x + nx * h, c.z + nz * h]);
    bot.push([c.x - nx * h, c.z - nz * h]);
  }
  return { top, bot, pts: [...top, ...bot.reverse().slice(0, -1)] };
}

export const STRAIGHT_DEG = 29; // how far the flaps lay back

const MAIN_C = [[172, 764], [232, 734], [330, 728], [436, 745]];
const F1_C = [[423, 767], [456, 768], [502, 785], [541, 815]];
const F2_C = [[527, 829], [557, 833], [594, 851], [621, 877]];

const shift = (c: readonly Pt[], dx: number, dz: number): Pt[] => c.map(([x, z]) => [x + dx, z + dz]);
export const gap = (a: readonly Pt[], b: readonly Pt[]) => {
  let m = 1e9;
  for (const [x, z] of a) for (const [u, v] of b) m = Math.min(m, Math.hypot(x - u, z - v));
  return m;
};
export const dense = (c: readonly Pt[], th: number) => aerofoil(c, th, { n: 300 }).pts;
/** Slide a flap vertically until its slot gap is exactly `want` mm. */
export function setGap(fixed: readonly Pt[], c: readonly Pt[], th: number, want: number) {
  let lo = -40, hi = 40;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (gap(fixed, dense(shift(c, 0, mid), th)) < want) lo = mid; else hi = mid;
  }
  return shift(c, 0, hi);
}
const mainD = dense(MAIN_C, 25);
const f1c = setGap(mainD, F1_C, 13, 10);
const f2c = setGap(dense(f1c, 13), F2_C, 11, 10);

// Pivot sits on flap 2's own camber line, in the rear half of the flap pair.
export const PIVOT = ((p: { x: number; z: number }): Pt => [+p.x.toFixed(1), +p.z.toFixed(1)])(bez(f2c, 0.66));

export const MAIN = aerofoil(MAIN_C, 25).pts;
export const FLAP1 = aerofoil(f1c, 13).pts;
export const FLAP2 = aerofoil(f2c, 11).pts;

export const rot = ([x, z]: Pt, deg: number): Pt => {
  // Positive = leading edge lifts (straight mode).
  const a = -deg * D, dx = x - PIVOT[0], dz = z - PIVOT[1];
  return [PIVOT[0] + dx * Math.cos(a) - dz * Math.sin(a), PIVOT[1] + dx * Math.sin(a) + dz * Math.cos(a)];
};

// ---- FIA boxes, side view [x, z] -------------------------------------------
export const BOX = {
  profiles: [[165, 725], [630, 725], [630, 880], [165, 880]],
  endplate: [[150, 721], [375, 250], [450, 250], [641.7, 297.9], [750, 625], [750, 880], [150, 880]],
  endplateMin: [[250, 870], [740, 870], [625, 310], [375, 310], [165, 700], [165, 800]],
  pylon: [[0, 300], [0, 450], [200, 825], [450, 825], [360, 300]],
  fairing: [[165, 725], [630, 725], [630, 1000], [165, 1000]],
  brace: [[375, 310], [625, 310], [625, 350], [375, 350]],
};

export const inside = (poly: readonly Pt[], [x, z]: Pt, tol = 0.6) => {
  let odd = false, near = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) odd = !odd;
    const L2 = (xj - xi) ** 2 + (zj - zi) ** 2;
    const t = Math.max(0, Math.min(1, ((x - xi) * (xj - xi) + (z - zi) * (zj - zi)) / L2));
    if (Math.hypot(x - xi - t * (xj - xi), z - zi - t * (zj - zi)) < tol) near = true;
  }
  return odd || near;
};

/** Polygon with a rounded corner per vertex: [x, z, radius]. */
export function rounded(pts: readonly Pt[], steps = 10): Pt[] {
  const out: Pt[] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [px, pz] = pts[(i + n - 1) % n], [x, z, r = 0] = pts[i], [qx, qz] = pts[(i + 1) % n];
    const a = [px - x, pz - z], b = [qx - x, qz - z];
    const la = Math.hypot(...a), lb = Math.hypot(...b);
    const ang = Math.acos((a[0] * b[0] + a[1] * b[1]) / (la * lb));
    const d = Math.min(r / Math.tan(ang / 2), la * 0.49, lb * 0.49);
    if (!r) { out.push([x, z]); continue; }
    const p = [x + (a[0] / la) * d, z + (a[1] / la) * d], q = [x + (b[0] / lb) * d, z + (b[1] / lb) * d];
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, u = 1 - t;
      out.push([u * u * p[0] + 2 * u * t * x + t * t * q[0], u * u * p[1] + 2 * u * t * z + t * t * q[1]]);
    }
  }
  return out;
}

// ---- parts, side view -------------------------------------------------------
export const ENDPLATE = rounded([
  [152, 724, 70], [152, 806, 34], [236, 878, 60], [747, 878, 7], [747, 632, 90],
  [639, 301, 12], [585, 287, 40], [450, 253, 40], [392, 253, 20],
]);
const line = (p: readonly Pt[], n = 24): Pt[] => Array.from({ length: n + 1 }, (_, i) => bez(p, i / n)).map((q) => [q.x, q.z]);
export const PYLON = [
  ...line([[84, 430], [100, 520], [152, 650], [236, 734]]),
  ...line([[360, 732], [292, 690], [226, 590], [196, 430]]),
];
/** The neck from the main plane up into the pod, where the flap actuator stands on it. */
export const NECK_TOP = 870;
export const NECK = [
  ...line([[242, NECK_TOP], [252, 828], [240, 776], [208, 750]]),
  ...line([[360, 738], [328, 776], [314, 828], [330, NECK_TOP]]),
];
/** Where the flap actuator ends and where its rod holds the flaps. */
export const ROD0 = [390, 897], ROD1 = [470, 800];
export const BRACE = aerofoil([[398, 331], [430, 323], [465, 323], [498, 334]], 22).pts;

export const path = (pts: readonly Pt[], close = true) =>
  pts.map(([x, z], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${(-z).toFixed(1)}`).join("") + (close ? "Z" : "");

/** Same outline as cubic curves (Catmull-Rom), for a small file and smooth zoom. */
export const smooth = (pts: readonly Pt[]) => {
  const n = pts.length, g = (i: number) => pts[(i + n) % n], f = (v: number) => +v.toFixed(1);
  let d = `M${f(pts[0][0])} ${f(-pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(-(b[1] + (c[1] - a[1]) / 6))} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(-(c[1] - (e[1] - b[1]) / 6))} ${f(c[0])} ${f(-c[1])}`;
  }
  return d + "Z";
};

// ---- checks -----------------------------------------------------------------
export function checks(): Check[] {
  const M = dense(MAIN_C, 25), A = dense(f1c, 13), B = dense(f2c, 11);
  const x = (p: readonly Pt[]) => p.map((q) => q[0]);
  const rowsIn = (name: string, pts: readonly Pt[], box: readonly Pt[]) => {
    const bad = pts.filter((p) => !inside(box, p));
    return { name, ok: !bad.length, detail: bad.length ? `${bad.length} out, e.g. ${bad[0].map((v: number) => v.toFixed(0))}` : "inside" };
  };
  return [
    rowsIn("mainplane in RV-RW-PROFILES", M, BOX.profiles),
    rowsIn("flap 1 in RV-RW-PROFILES", A, BOX.profiles),
    rowsIn("flap 2 in RV-RW-PROFILES", B, BOX.profiles),
    rowsIn("endplate in RV-RWEP-BODY", ENDPLATE, BOX.endplate),
    { name: "endplate covers RS-RWEP", ok: BOX.endplateMin.every((p) => inside(ENDPLATE, p)), detail: BOX.endplateMin.filter((p) => !inside(ENDPLATE, p)).join(" | ") || "covered" },
    rowsIn("pylon in RV-RW-PYLON", PYLON.filter((p) => p[1] > 450), BOX.pylon),
    { name: "slot gap 1 (8-12 mm)", ok: gap(M, A) >= 8 && gap(M, A) <= 12, detail: gap(M, A).toFixed(1) },
    { name: "slot gap 2 (8-12 mm)", ok: gap(A, B) >= 8 && gap(A, B) <= 12, detail: gap(A, B).toFixed(1) },
    { name: "pivot inside flap 2", ok: inside(B, PIVOT, 0), detail: PIVOT.join(", ") },
    { name: "pivot in rear half of flaps", ok: PIVOT[0] > (Math.min(...x(A)) + Math.max(...x(B))) / 2, detail: "" },
  ];
}
