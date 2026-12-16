// What sits under the engine cover, side view [x, z] in millimetres: battery, electric motor,
// engine, turbo, fuel tank, air duct. Drawn by windows.mjs. X runs back from the front axle.
// Rules: Issue 21 (19 Oct 2026). Where the rules give no shape, it's a simplified drawing.
import { curve, tube } from "./car-shapes.mjs";
import { inside } from "./rear-wing.mjs";
import { XC, XR } from "./rule-boxes.mjs";

export const XPU = XC + 360; // front face of the engine. At least 360 behind the cockpit (C2.3.6)
export const GEARBOX = XPU + 480; // the engine's rear studs (C5.4.17)
export const CRANK_Z = 90; // C5.4.5
const e = (x) => XPU + x;
/** All high-voltage parts stay in here: battery, control electronics, motor (RV-PU-ERS, C5.20.2). */
export const ERS = [[XC - 365, 1], [XC - 365, 170], [XC - 70, 380], [XPU, 380], [XPU, 1]];

// ---- battery: sloped front, because it sits under the driver's back -----------------
export const BATTERY = curve([[1546, 66, 1], [1546, 152, 1], [1560, 168, 1], [1806, 344, 1], [1830, 356, 1], [2056, 356, 1], [2070, 342, 1], [2070, 66, 1]]);
export const CELLS = Array.from({ length: 12 }, (_, i) => {
  const x = 1562 + i * 31, top = Math.min(338, 142 + (x - 1546) * 0.712);
  return { x, w: 24, z0: 80, z1: top };
});
export const ELECTRONICS = { x: 1942, w: 112, z0: 80, z1: 338 };
// ---- electric motor (MGU-K): parallel to the crankshaft, geared to its front end (C5.18) --
export const MOTOR = { x0: 2092, x1: 2214, z: 226, r: 80 };
export const MOTOR_OUTLINE = curve([[2092, 296, 1], [2100, 306, 1], [2206, 306, 1], [2214, 296, 1], [2214, 156, 1], [2206, 146, 1], [2100, 146, 1], [2092, 156, 1]]);
export const GEARS = curve([[2218, 262], [2226, 282], [2246, 286], [2262, 272], [2264, 226], [2264, 70], [2254, 48], [2230, 48], [2220, 66], [2218, 150]]);
// ---- engine: V6 from the side, so three cylinders. 101 mm apart (C5.4.2) ---------------
export const CYLINDERS = [0, 1, 2].map((i) => e(150) + i * 101);
export const BLOCK = curve([[e(26), 44, 1], [e(26), 250, 1], [e(50), 268, 1], [e(438), 268, 1], [e(478), 250, 1], [e(478), 30, 1], [e(440), 24, 1], [e(60), 24, 1]]);
export const HEAD = curve([[e(62), 270, 1], [e(62), 336, 1], [e(424), 336, 1], [e(424), 270, 1]]);
export const CAM_COVER = curve([[e(54), 340, 1], [e(58), 372], [e(78), 388], [e(408), 388], [e(430), 372], [e(434), 340, 1]]);
export const PLENUM = curve([[e(84), 430], [e(92), 480], [e(130), 506], [e(350), 506], [e(396), 484], [e(404), 440], [e(380), 418], [e(110), 416]]);
/** The exhausts: three pipes sweep back and up into the turbine. */
export const PIPES = CYLINDERS.map((x, i) => tube([[x, 298, 17], [x + 8, 252 - i * 4, 17], [x + 52, 196 + i * 18, 17], [(x + 52 + e(500)) / 2, 180 + i * 22, 17], [e(500), 206 + i * 16, 17], [e(560), 246 + i * 8, 17]]));
export const COLLECTOR = tube([[e(516), 224, 38], [e(560), 254, 33], [e(632), 312, 27]]);
// ---- turbo, behind the engine. Both wheels within 175 mm (C5.3.5) ----------------------
export const TURBO_Z = 350;
export const COMPRESSOR = { x: e(532), r: 54 }, TURBINE = { x: e(632), r: 48 };
export const COMP_CASE = curve([[e(502), 396, 1], [e(508), 440], [e(532), 452], [e(556), 440], [e(562), 396, 1], [e(562), 304, 1], [e(556), 262], [e(532), 250], [e(508), 262], [e(502), 304, 1]]);
export const TURB_CASE = curve([[e(600), 386, 1], [e(606), 424], [e(632), 434], [e(660), 422], [e(670), 386, 1], [e(670), 312, 1], [e(658), 276], [e(632), 266], [e(608), 276], [e(600), 312, 1]]);
export const SHAFT = [e(562), TURBO_Z - 30, 38, 60];
export const TAILPIPE = tube([[e(668), 350, 40], [e(740), 362, 50], [e(860), 404, 55], [e(980), 438, 56], [3360, 446, 56]]);
// ---- air: from the intake above the driver to the compressor ----------------------------
export const DUCT = tube([[1916, 880, 56], [2010, 884, 66], [2180, 858, 76], [2380, 790, 70], [2560, 694, 60], [2680, 580, 54], [e(496), 460, 48], [e(508), 372, 38]]);
export const FILTER = [[2112, 2126], [2226, 2248]];
// ---- fuel tank: ahead of the engine, above the battery (C6.1.2) --------------------------
export const TANK = curve([[1848, 392, 1], [1872, 470], [1912, 600], [1944, 690], [1986, 724], [2080, 716], [2190, 668], [2224, 630, 1], [2230, 600, 1], [2230, 392, 1]]);
export const GEARBOX_CASE = curve([[GEARBOX, 34, 1], [GEARBOX, 232, 1], [2940, 238], [3060, 300], [3180, 338], [3349, 344, 1], [3349, 110, 1], [3160, 70], [2960, 40]]);

export function checks() {
  const all = (name, shapes, box) => { const bad = shapes.flatMap((s) => s.pts).filter((p) => !inside(box, p, 1)); return { name, ok: !bad.length, detail: bad.slice(0, 3).map((p) => p.map(Math.round)).join(" | ") }; };
  const between = (name, shapes, a, b) => { const x = shapes.flatMap((s) => s.pts.map((p) => p[0])); return { name, ok: Math.min(...x) >= a - 0.5 && Math.max(...x) <= b + 0.5, detail: `${Math.min(...x).toFixed(0)} to ${Math.max(...x).toFixed(0)}` }; };
  return [
    all("battery inside the high-voltage zone", [BATTERY], ERS),
    all("electric motor inside the high-voltage zone", [MOTOR_OUTLINE], ERS),
    between("engine between its front and rear mounts", [BLOCK, HEAD, CAM_COVER, PLENUM], XPU, GEARBOX),
    between("motor gears meet the crankshaft within 100 mm of the front mount", [GEARS], XPU - 100, XPU + 100),
    between("fuel tank ahead of the engine", [TANK], XC - 365, XPU),
    { name: "turbo wheels at most 175 mm apart", ok: TURBINE.x - COMPRESSOR.x <= 175, detail: "" },
    { name: "turbo wheel sizes", ok: COMPRESSOR.r * 2 >= 100 && COMPRESSOR.r * 2 <= 110 && TURBINE.r * 2 >= 90 && TURBINE.r * 2 <= 100, detail: "" },
    { name: "gearbox ends ahead of the rear axle zone", ok: Math.max(...GEARBOX_CASE.pts.map((p) => p[0])) <= XR - 50, detail: "" },
  ];
}
