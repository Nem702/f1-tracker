// Front wing of a generic 2026 F1 car, cut through at Y = 550 mm (just inside the endplate).
// Millimetres, X back from the FRONT axle, Z up from the FIA reference plane.
// Limits: FIA 2026 Technical Regulations, Section C, Issue 21 (19 Oct 2026), C3.10 and
// Appendix C2 Art. 21-22. Both flaps move together, like most teams (Ferrari, Haas, McLaren):
// Mercedes and Aston Martin started the year moving only the last one. Nothing is traced.
import type { Check, Pt } from "./types.ts";
import { aerofoil, bez, dense, setGap, gap, inside } from "./rearWing.ts";

export const CUT_Y = 550;
/** RV-FW-PROFILES at one distance from the centre line, as a side-view box. */
export const boxAt = (y: number): Pt[] => {
  const front = -1250 + (225 * (y - 100)) / 600, rear = Math.min(-475, -750 + 0.625 * y);
  const low = y <= 100 ? 60 : 60 + (55 * (y - 100)) / 575, high = y <= 400 ? 200 + y / 4 : 300 - (25 * (y - 400)) / 275;
  return [[front, low], [rear, low], [rear, high], [front, high]];
};
// The main plane starts just behind the endplate's front edge, so the window shows all of it.
const MAIN_C = [[-1006, 137], [-940, 109], [-872, 112], [-792, 152]];
const F1_C = [[-812, 168], [-772, 163], [-690, 180], [-636, 214]];
const F2_C = [[-653, 228], [-616, 229], [-548, 246], [-499, 273]];
const TH = [23, 14, 11];
const f1c = setGap(dense(MAIN_C, TH[0]), F1_C, TH[1], 10);
const f2c = setGap(dense(f1c, TH[1]), F2_C, TH[2], 10);
export const MAIN = aerofoil(MAIN_C, TH[0]).pts;
export const FLAP1 = aerofoil(f1c, TH[1]).pts;
export const FLAP2 = aerofoil(f2c, TH[2]).pts;

/** The axis sits inside flap 1, at most 25 mm behind its front edge (C3.10.10). */
export const PIVOT = ((p: { x: number; z: number }): Pt => [+p.x.toFixed(1), +p.z.toFixed(1)])(bez(f1c, 0.145));
export const STRAIGHT_DEG = 17; // how far the back edge drops. Estimate, from photos
export const rot = ([x, z]: Pt, deg: number): Pt => {
  const a = (-deg * Math.PI) / 180, dx = x - PIVOT[0], dz = z - PIVOT[1];
  return [PIVOT[0] + dx * Math.cos(a) - dz * Math.sin(a), PIVOT[1] + dx * Math.sin(a) + dz * Math.cos(a)];
};
// Push rod from the actuator in the nose (where most teams put it) to a lever on flap 1.
export const ROD0 = [-722, 262], ROD1 = [-722, 214];

export function checks(): Check[] {
  const M = dense(MAIN_C, TH[0]), A = dense(f1c, TH[1]), B = dense(f2c, TH[2]), box = boxAt(CUT_Y);
  const x = (p: readonly Pt[]) => p.map((q) => q[0]), lo = (p: readonly Pt[]) => Math.min(...x(p)), hi = (p: readonly Pt[]) => Math.max(...x(p));
  const turn = (p: readonly Pt[]) => p.map((q) => rot(q, STRAIGHT_DEG)), A2 = turn(A), B2 = turn(B);
  const fits = (name: string, p: readonly Pt[]) => { const bad = p.filter((q) => !inside(box, q)); return { name: `${name} inside the limit`, ok: !bad.length, detail: bad.slice(0, 2).map((q) => q.map(Math.round)).join(" | ") }; };
  const between = (name: string, v: number, a: number, b: number) => ({ name, ok: v >= a && v <= b, detail: v.toFixed(1) });
  return [
    fits("main plane", M), fits("flap 1, corner mode", A), fits("flap 2, corner mode", B),
    fits("flap 1, straight mode", A2), fits("flap 2, straight mode", B2),
    between("slot 1, 5 to 15 mm", gap(M, A), 5, 15), between("slot 2, 5 to 15 mm", gap(A, B), 5, 15),
    between("slot 1 stays open in straight mode", gap(M, A2), 3, 25),
    { name: "main plane's back edge hidden from above", ok: lo(A) < hi(M), detail: "" },
    { name: "flap 1's back edge hidden from above", ok: lo(B) < hi(A), detail: "" },
    { name: "axis inside flap 1", ok: inside(A, PIVOT, 0), detail: PIVOT.join(", ") },
    between("axis within 25 mm of flap 1's front edge", Math.hypot(PIVOT[0] - lo(A), PIVOT[1] - A.find((q) => q[0] === lo(A))![1]), 0, 25),
  ];
}
