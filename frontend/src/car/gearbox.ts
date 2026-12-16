// Gearbox and what is bolted to it, side view [x, z] in millimetres: clutch, gears, hydraulics, the mounts for the rear
// suspension and its rocker. Drawn by windows.ts. The rear tyre hides everything behind X 3060.
// Rules: C9.5.1 (where the shafts go), C9.6 (eight gears), C3.17 (suspension), read in Issue 17. The case, rocker and
// mounts are studied from a Mercedes photo.
import type { Check, Pt, Shape } from "./types.ts";
import { S, TAIL_FACE } from "./shapes.ts";
import { box, pipe, plate } from "./machined.ts";
import { clear, enclosed, joins, on, touch } from "./fit.ts";
import { BLOCK, COLLECTOR, CRANK_Z, GEARBOX, JOURNALS, TAILPIPE, TURB_CASE } from "./powerUnit.ts";
import { XR } from "./ruleBoxes.ts";
import { ARMS, armsSide } from "./suspension.ts";

/** Bolted to the engine's back face (studs from 25 to 360 mm up, C5.4.17) and to the tail. Its floor rises with the diffuser. */
export const GEARBOX_CASE = plate([[GEARBOX, 24], [GEARBOX, 372], [3150, 372, 60], [TAIL_FACE.x, 344], [TAIL_FACE.x, 150], [3230, 52, 30], [3050, 52, 8], [2994, 24, 8]]);
/** The walls inside the case that carry the shafts. */
export const RIBS = [2940, 3190];

// ---- from the crankshaft: clutch, then straight on into the lower shaft. Eight pairs of gears link it to the upper one -----
// From the side every gear is edge on, so it's a bar.
const LOW = CRANK_Z, HIGH = LOW + 100, round = (x0: number, x1: number, z: number, half: number, r = 0) => box(x0, x1, z - half, z + half, r);
export const CLUTCH = round(2734, 2774, CRANK_Z, 48, 4);
export const CLUTCH_PLATES = [0, 1, 2, 3, 4].map((i) => 2742 + i * 6);
export const SHAFTS = [round(GEARBOX, 2734, CRANK_Z, 11), round(2774, RIBS[1], LOW, 9), round(RIBS[0], 3230, HIGH, 9)];
export const PAIRS = Array.from({ length: 8 }, (_, i) => {
  const x = 2956 + i * 28, big = 58 + (i * 18) / 7;
  return [round(x, x + 14, LOW, HIGH - LOW - big, 2), round(x, x + 14, HIGH, big, 2)];
});
/** The rings that lock one gear of a pair to its shaft. */
export const DOGS = [0, 1, 2, 3].map((i) => round(2973 + i * 56, 2981 + i * 56, HIGH, 20, 1));
/** The barrel turns to change gear. Its grooves push the forks, and each fork slides one ring. */
const BARREL_Z = HIGH + 98;
export const BARREL = round(2946, 3184, BARREL_Z, 11, 3);
export const FORKS = [0, 1, 2, 3].map((i) => box(2975 + i * 56, 2979 + i * 56, HIGH + 20, BARREL_Z - 11));
export const GROOVES = [0, 1, 2, 3].map((i) => `M${2971 + i * 56} ${-BARREL_Z - 11}l6 8v6l6 8`).join("");
export const BEARINGS = RIBS.flatMap((x) => [LOW, HIGH].map((z) => round(x - 6, x + 6, z, 17, 2)));

// ---- hydraulics: one block of valves works clutch, gearshift and both wings -----------------------------------
export const VALVES = box(2838, 2908, 106, 160, 4);
export const VALVE_TOPS = [0, 1, 2].map((i) => box(2846 + i * 20, 2858 + i * 20, 160, 171));
/** To the clutch. */
export const PRESSURE = pipe([[2838, 126, 0, 3.5], [2774, 126]]);

// ---- rear suspension, inside the bodywork: the two front legs go on to a joint on the case ------------------------
const inner = (name: string) => { const i = ARMS.rear.findIndex((a) => a.name === name), { from, to, thick } = ARMS.rear[i]; return { joint: [from[0], from[2]] as Pt, at: armsSide.rear[i].at, to: [to[0], to[2]] as Pt, thick }; };
const UP = inner("upper front leg"), DOWN = inner("lower front leg"), ROD = inner("push rod");
/** A leg from its joint to where the outside drawing takes over, with a narrower metal end. */
const leg = ({ joint: [x, z], at, to, thick }: typeof UP): Shape => {
  const l = Math.hypot(to[0] - x, to[1] - z), u = [(to[0] - x) / l, (to[1] - z) / l], end = Math.hypot(at[0] - x, at[1] - z) + 2;
  const p = (s: number, h: number): Pt => [x + u[0] * s - u[1] * h, z + u[1] * s + u[0] * h], h = thick / 2;
  return plate([p(0, -6), p(0, 6), p(19, 6), p(27, h), p(end, h), p(end, -h), p(27, -h), p(19, -6)]);
};
export const LEGS = [leg(UP), leg(DOWN)];
export const JOINTS = [UP.joint, DOWN.joint];
/** The near edge of the case's top. It passes in front of the exhaust and carries the tower and the spring. */
export const SHELF = box(2950, 3140, 360, 372);
/** The upper joint stands on a tower on top of the case, the lower one sits in a bracket on its side. */
export const TOWER = plate([[3004, 372], [2950, 478], [2954, 508, 10], [2982, 508, 10], [3052, 372]]);
export const TOWER_HOLE = plate([[3014, 384, 3], [2984, 444, 4], [2994, 446, 4], [3030, 384, 3]]);
export const BRACKET = box(DOWN.joint[0] - 15, DOWN.joint[0] + 15, DOWN.joint[1] - 30, DOWN.joint[1] + 30, 5);
export const BRACKET_BOLTS = [-21, 21].map((d): Pt => [DOWN.joint[0], DOWN.joint[1] + d]);
/** The push rod turns a rocker, which twists an upright bar: that is the spring. */
export const SPRING = box(3068, 3094, 372, ROD.joint[1] - 8, 0);
export const ROCKER = plate([[3052, ROD.joint[1] - 8, 4], [3052, ROD.joint[1] + 8, 4], [3136, ROD.joint[1] + 8, 7], [3136, ROD.joint[1] - 8, 7]]);
export const ROCKER_CAP = box(3071, 3091, ROD.joint[1] + 8, ROD.joint[1] + 30, 0);
export const ROCKER_EYE = ROD.joint;
export const PUSH_ROD = leg({ ...ROD, at: [3240, 411] });

export const PARTS = {
  gearbox: GEARBOX_CASE, clutch: CLUTCH, shaftLow: SHAFTS[1], shaftHigh: SHAFTS[2], barrel: BARREL, valves: VALVES, pressureLine: PRESSURE,
  upperLeg: LEGS[0], lowerLeg: LEGS[1], tower: TOWER, bracket: BRACKET, spring: SPRING, rocker: ROCKER, rockerCap: ROCKER_CAP, shelf: SHELF,
} satisfies Record<string, Shape>;

export function checks(): Check[] {
  const eye = ([x, z]: Pt, r: number) => ({ pts: Array.from({ length: 16 }, (_, i): Pt => [x + r * Math.cos((i * Math.PI) / 8), z + r * Math.sin((i * Math.PI) / 8)]) });
  const spread = PAIRS.flatMap((p) => p.map((g) => g.pts.map((q) => q[0]))).map((x) => Math.max(...x) - Math.min(...x));
  const first = Math.min(...PAIRS[0][0].pts.map((q) => q[0])), last = Math.max(...PAIRS[7][0].pts.map((q) => q[0]));
  const mid = (s: Shape) => { const z = s.pts.map((q) => q[1]); return Math.round((Math.min(...z) + Math.max(...z)) / 2); };
  return [
    touch("engine block and gearbox", BLOCK, GEARBOX_CASE), on("gearbox ends on the tail's front face", GEARBOX_CASE.pts.filter((p) => p[0] > TAIL_FACE.x - 1), S.tail),
    touch("crankshaft and clutch shaft", JOURNALS[JOURNALS.length - 1], SHAFTS[0]), touch("clutch shaft and clutch", SHAFTS[0], CLUTCH), touch("clutch and lower shaft", CLUTCH, SHAFTS[1]),
    ...PAIRS.map(([a, b], i) => touch(`gear pair ${8 - i}`, a, b)),
    { name: "eight gear pairs, at least 12 mm wide (C9.6)", ok: PAIRS.length === 8 && Math.min(...spread) >= 12, detail: `${PAIRS.length} pairs, ${Math.min(...spread)} mm` },
    { name: "lower shaft in line with the crankshaft, upper one 90 to 110 mm above it, barrel above both (C9.5.1)", ok: mid(SHAFTS[1]) === CRANK_Z && mid(SHAFTS[2]) - CRANK_Z >= 90 && mid(SHAFTS[2]) - CRANK_Z <= 110 && mid(BARREL) > mid(SHAFTS[2]), detail: [SHAFTS[1], SHAFTS[2], BARREL].map(mid).join(", ") },
    { name: "gears at least 175 mm long in total, starting 390 to 450 mm ahead of the rear axle (C9.5.1)", ok: last - first >= 175 && XR - first >= 390 && XR - first <= 450, detail: `${last - first} mm long, ${XR - first} mm ahead` },
    ...FORKS.flatMap((k, i) => [touch(`fork ${i + 1} and the barrel`, k, BARREL), touch(`fork ${i + 1} and its ring`, k, DOGS[i]), clear(`fork ${i + 1} and the gear in front`, k, PAIRS[i * 2][1], 4), clear(`fork ${i + 1} and the gear behind`, k, PAIRS[i * 2 + 1][1], 4)]),
    clear("barrel and gears", BARREL, PAIRS[7][1], 8), clear("barrel and tailpipe", BARREL, TAILPIPE, 5),
    enclosed("gears, clutch and hydraulics: everything", [CLUTCH, ...PAIRS.flat(), ...SHAFTS.slice(1), ...BEARINGS, ...DOGS, BARREL, VALVES, ...VALVE_TOPS, PRESSURE], GEARBOX_CASE),
    touch("valve block and pressure line", VALVES, PRESSURE), ...VALVE_TOPS.map((v, i) => touch(`valve ${i + 1} and its block`, v, VALVES)), touch("pressure line and clutch", PRESSURE, CLUTCH), clear("valve block and lower shaft", VALVES, SHAFTS[1], 5), clear("valves and exhaust collector", VALVE_TOPS[2], COLLECTOR, 5),
    joins("upper leg and its tower", eye(UP.joint, 11), TOWER), joins("lower leg and its bracket", eye(DOWN.joint, 11), BRACKET), touch("tower and shelf", TOWER, SHELF), on("tower stands flat on the shelf", TOWER.pts.filter((p) => p[1] < 400), SHELF), on("shelf runs along the top of the case", [[2950, 372], [3140, 372]], GEARBOX_CASE),
    clear("tower and turbine", TOWER, TURB_CASE, 8), clear("bracket and turbine", BRACKET, TURB_CASE, 5), clear("bracket and shelf", BRACKET, SHELF, 5), clear("shelf and turbine", SHELF, TURB_CASE, 8), clear("bracket and collector", BRACKET, COLLECTOR, 10),
    touch("spring and shelf", SPRING, SHELF), touch("spring and rocker", SPRING, ROCKER), touch("rocker and its cap", ROCKER, ROCKER_CAP), joins("push rod and rocker", PUSH_ROD, ROCKER),
  ];
}
