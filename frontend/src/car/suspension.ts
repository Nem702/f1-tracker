// Suspension arms, front and rear, drawn from one list so the side and top views always agree.
// Limits: FIA 2026 Technical Regulations, Section C, Issue 21 (19 Oct 2026), C3.17 and C10.3.
// The rules leave the angles free: these are judged from photos. Push rods at both ends, like most teams.
import type { Check, Pt, Shape } from "./types.ts";
import { T, curve, tube } from "./shapes.ts";
import { WHEEL_Z, XR } from "./ruleBoxes.ts";
import { inside } from "./rearWing.ts";

/** One arm, from the car (`from`) to the wheel (`to`), as [x, y, z]. `chord` is its width
 *  seen from above and `thick` its height: arms are flat blades, like small wings. */
interface Arm { name: string; from: Pt; to: Pt; chord: number; thick: number; low?: boolean }
type Axle = "front" | "rear";
/** Top view draws them in this order, so the highest comes last. */
export const ARMS: Record<Axle, Arm[]> = {
  front: [
    { name: "lower front leg", from: [-262, 108, 250], to: [-40, 662, 254], chord: 74, thick: 23, low: true },
    { name: "lower rear leg", from: [412, 150, 262], to: [48, 662, 252], chord: 74, thick: 23, low: true },
    { name: "steering arm", from: [-140, 118, 334], to: [-112, 656, 308], chord: 52, thick: 18, low: true },
    { name: "push rod", from: [168, 150, 552], to: [22, 612, 284], chord: 56, thick: 20 },
    { name: "upper front leg", from: [-214, 116, 492], to: [-26, 650, 444], chord: 86, thick: 26 },
    { name: "upper rear leg", from: [404, 150, 524], to: [30, 650, 442], chord: 86, thick: 26 },
  ],
  rear: [
    { name: "lower front leg", from: [2960, 265.5, 322.1], to: [3352, 562, 264], chord: 78, thick: 24, low: true },
    { name: "lower rear leg", from: [3586, 96, 268], to: [3444, 562, 256], chord: 78, thick: 24, low: true },
    { name: "toe link", from: [3150, 180, 342], to: [3262, 562, 322], chord: 56, thick: 19, low: true },
    { name: "push rod", from: [3120, 150, 506], to: [3372, 540, 306], chord: 58, thick: 22 },
    { name: "upper front leg", from: [2966, 250.2, 492.9], to: [3366, 560, 452], chord: 94, thick: 28 },
    { name: "upper rear leg", from: [3552, 88, 462], to: [3434, 560, 450], chord: 94, thick: 28 },
  ],
};
export const DRIVESHAFT = { from: [XR, 96, 285], to: [XR, 562, 285], chord: 108, thick: 40 };
export const DRUM_R = 226;

const mix = (t: number, a: number, b: number) => a + (b - a) * t;
/** Where an arm comes out of the bodywork, as a share of its length. */
const exit = ({ from, to }: Arm, body: Shape) => {
  for (let t = 0; t < 1; t += 0.005) if (!inside(body.pts, [mix(t, from[0], to[0]), mix(t, from[1], to[1])], 0)) return t;
  return 1;
};
const sideOf = (arms: Arm[], body: Shape) => arms.map((a) => {
  const t = exit(a, body), x = mix(t, a.from[0], a.to[0]), z = mix(t, a.from[2], a.to[2]), h = a.thick / 2, [x1, , z1] = a.to;
  // `hole` is the opening it goes into. The back arms have none: they are bolted to the outside of the tail.
  // An arm is a wing: where it enters the bodywork you see its rounded section, as wide as the arm is from above.
  const back = (Math.sign(x - x1) * a.chord) / 2, p = (k: number, v: number): Pt => [x + back * k, z + h * v];
  const root = curve([[x1, z1 - h, 1], [x, z - h], p(0.55, -0.86), p(0.9, -0.36), p(1, 0.1), p(0.88, 0.5), p(0.5, 0.92), [x, z + h], [x1, z1 + h, 1]]);
  return { low: a.low, at: [x, z] as Pt, shape: root, hole: (t > 0 ? [Math.abs(back) + 9, h + 8] : undefined) as Pt | undefined, cut: tube([[x, z, h], [mix(0.5, x, x1), mix(0.5, z, z1), h], [x1, z1, h]]) };
});
/** A flat blade seen from above. It widens a little where it meets the wheel and the car. */
const blade = ({ from: [x0, y0], to: [x1, y1], chord }: { from: Pt; to: Pt; chord: number }) => {
  const h = chord / 2;
  return tube([[x0, y0, h], [mix(0.3, x0, x1), mix(0.3, y0, y1), h * 0.94], [mix(0.75, x0, x1), mix(0.75, y0, y1), h * 0.9], [x1, y1, h]]);
};
const topOf = (arms: Arm[]) => arms.map((a) => ({ low: a.low, shape: blade(a), ridge: curve([a.from.slice(0, 2), a.to.slice(0, 2)], false) }));

export const armsSide = { front: sideOf(ARMS.front, T.body), rear: sideOf(ARMS.rear, T.pods) };
export const armsTop = { front: topOf(ARMS.front), rear: topOf(ARMS.rear) };
export const shaftTop = blade(DRIVESHAFT);

export function checks(): Check[] {
  const names = (bad: Arm[]) => ({ ok: !bad.length, detail: bad.map((a) => a.name).join(", ") });
  const wheelX = { front: 0, rear: XR };
  return [
    ...(["front", "rear"] as const).flatMap((axle): Check[] => [
      { name: `${axle}: six members`, ok: ARMS[axle].length === 6, detail: String(ARMS[axle].length) },
      { name: `${axle}: at most 100 mm wide`, ...names(ARMS[axle].filter((a) => a.chord > 100)) },
      { name: `${axle}: at most 3.5 times as wide as thick`, ...names(ARMS[axle].filter((a) => a.chord / a.thick > 3.5)) },
      { name: `${axle}: arms reach the wheel inside the brake drum`, ...names(ARMS[axle].filter((a) => Math.hypot(a.to[0] - wheelX[axle], a.to[2] - WHEEL_Z[axle]) > DRUM_R)) },
    ]),
    { name: "rear: arms reach the wheel high enough", ...names(ARMS.rear.filter((a) => a.to[2] < WHEEL_Z.rear - 40)) },
    { name: "rear: arms end ahead of their rear limit", ...names(ARMS.rear.filter((a) => Math.max(a.from[0], a.to[0]) + a.chord / 2 > XR + 300)) },
    { name: "rear: driveshaft cover at most 150 mm wide", ok: DRIVESHAFT.chord <= 150, detail: String(DRIVESHAFT.chord) },
  ];
}
