// What sits under the engine cover, side view [x, z] in millimetres: battery, electric motor,
// engine, turbo, exhaust, gearbox, fuel tank, air duct. Drawn by windows.ts. X runs back from the front axle.
// Rules: Issue 21 (19 Oct 2026). Where the rules give no shape, it's a simplified drawing.
//
// Parts that touch share a constant from `JOIN`, so moving one moves the other. The checks at the
// bottom fail if they stop meeting.
import type { Check, Pt, Shape } from "./types.ts";
import { S, TAIL_FACE } from "./shapes.ts";
import { box, pipe, plate } from "./machined.ts";
import { clear, joins, on, straight, touch } from "./fit.ts";
import { inside } from "./rearWing.ts";
import { XC, XR } from "./ruleBoxes.ts";

export const XPU = XC + 360; // front face of the engine. At least 360 behind the cockpit (C2.3.6)
export const GEARBOX = XPU + 480; // the engine's rear studs (C5.4.17)
export const CRANK_Z = 90; // C5.4.5
/** All high-voltage parts stay in here: battery, control electronics, motor (RV-PU-ERS, C5.20.2). */
export const ERS: Pt[] = [[XC - 365, 1], [XC - 365, 170], [XC - 70, 380], [XPU, 380], [XPU, 1]];

/** Where one part ends and the next begins. */
const JOIN = {
  motorGears: 2214, gearsBlock: 2266, blockGearbox: GEARBOX, // along the car
  deck: 268, headCover: 338, coverRunner: 388, runnerPlenum: 420, // upwards through the engine
  batteryBack: 2070, motorTop: 306, cable: 333,
  ports: 286, merge: 2696, collector: 2752, // exhaust: pipes, merge, single pipe
  compressor: [2772, 2832], turbine: [2868, 2938], // front and back face of each housing
  tailpipe: 3300,
};
const J = JOIN;

// ---- engine: V6 from the side, so three cylinders. 101 mm apart (C5.4.2) ---------------
export const CYLINDERS = [2390, 2491, 2592];
const MID = CYLINDERS[1], wide = (half: number, z0: number, z1: number, r: number) => box(MID - half, MID + half, z0, z1, r);
export const BLOCK = plate([[J.gearsBlock, 58], [J.gearsBlock, J.deck], [J.blockGearbox, J.deck], [J.blockGearbox, 24], [2300, 24]]);
export const HEAD = wide(168, J.deck, J.headCover, 0);
export const CAM_COVER = plate([[MID - 172, J.headCover], [MID - 172, J.coverRunner, 20], [MID + 172, J.coverRunner, 20], [MID + 172, J.headCover]]);
export const RUNNERS = CYLINDERS.map((x) => box(x - 22, x + 22, J.coverRunner, J.runnerPlenum));
export const PLENUM = plate([[MID - 158, J.runnerPlenum, 12], [MID - 158, 500, 30], [MID + 158, 500, 30], [MID + 158, J.runnerPlenum, 12]]);
export const COILS = CYLINDERS.map((x) => box(x - 15, x + 15, 352, 376, 5));
export const COVER_BOLTS = [-151.5, -50.5, 50.5, 151.5].map((x): Pt => [MID + x, 364]);

// ---- electric motor (MGU-K): beside the crankshaft and geared to its front end (C5.18).
// Both turn around a line along the car, so from here the gears are seen edge on: as bars.
export const MOTOR = box(2092, J.motorGears, 146, J.motorTop, 10);
export const MOTOR_Z = (146 + J.motorTop) / 2;
export const COILS_MOTOR = Array.from({ length: 7 }, (_, i) => (2092 + J.motorGears) / 2 + (i - 3) * 14.5);
export const GEARCASE = box(J.motorGears, J.gearsBlock, 34, 262, 10);
const gear = (z0: number, z1: number) => box(2226, 2254, z0, z1, 2);
/** Motor gear, middle gear, crankshaft gear. Each runs on the next: 226, 168 and 90 mm up. */
export const GEARS = [gear(202, 250), gear(134, 202), gear(CRANK_Z - 44, 134)];
export const SHAFTS = [box(J.motorGears, 2226, MOTOR_Z - 8, MOTOR_Z + 8), box(2254, J.gearsBlock, CRANK_Z - 11, CRANK_Z + 11)];
export const CRANK = box(J.gearsBlock, J.blockGearbox, CRANK_Z - 11, CRANK_Z + 11);

// ---- battery: sloped front, because it sits under the driver's back. It stands on the chassis floor --
const SLOPE = 210 / 295, FRONT = 1546, FOOT = 92, ROOF = 356, RIM = 16;
export const BATTERY = plate([[FRONT, FOOT, 8], [FRONT, 160, 12], [FRONT + (ROOF - 160) / SLOPE, ROOF, 12], [J.batteryBack, ROOF, 12], [J.batteryBack, FOOT, 8]]);
export const CELLS = Array.from({ length: 12 }, (_, i) => {
  const x = FRONT + RIM + i * 31, under = 160 + (x - FRONT) * SLOPE - RIM * Math.hypot(1, SLOPE);
  return box(x, x + 24, FOOT + RIM, Math.min(ROOF - RIM, under), 3);
});
export const ELECTRONICS = box(1943, J.batteryBack - RIM, FOOT + RIM, ROOF - RIM, 5);
export const MODULES = [box(1957, 1993, 236, 326, 3), box(2004, 2040, 236, 326, 3)];
export const FINS = [0, 1, 2, 3, 4].map((i): Pt => [1957, 2040, 126 + i * 20]);
/** The high-voltage cable, with a plug at both ends. It stays inside the zone above. */
export const PLUGS = [box(J.batteryBack, 2082, J.cable - 11, J.cable + 11, 2), box(2142, 2164, J.motorTop, 318, 2)];
export const CABLE = pipe([[2082, J.cable, 0, 6], [2153, J.cable, 14], [2153, 318]]);

// ---- turbo, behind the engine, its shaft level (C5.3.3). Both wheels within 175 mm (C5.3.5) --------
export const TURBO_Z = 350, TURBO_X = [J.compressor[0], J.turbine[1]];
export const COMP_CASE = box(J.compressor[0], J.compressor[1], 250, 450, 26);
export const TURB_CASE = box(J.turbine[0], J.turbine[1], 266, 434, 18);
export const SHAFT = box(J.compressor[1], J.turbine[0], TURBO_Z - 30, TURBO_Z + 30);
/** The wheels inside, edge on: [front, back, half height]. */
export const COMP_WHEEL = [2786, 2818, 54], TURB_WHEEL = [2886, 2922, 48];
export const WHEELS = [COMP_WHEEL, TURB_WHEEL].map(([a, b, r]) => box(a, b, TURBO_Z - r, TURBO_Z + r, 3));

// ---- exhaust: three pipes nest into one, which passes under the compressor and rises into the turbine --
const W = 17, LANES = [174, 208, 242];
export const PORTS = CYLINDERS.map((x) => box(x - 24, x + 24, J.ports, J.ports + 22, 4));
export const PIPES = CYLINDERS.map((x, i) => pipe([[x, J.ports, 0, W], [x, LANES[i], 58 - i * 12], [J.merge, LANES[i]]]));
export const MERGE = plate([[J.merge, LANES[0] - W], [J.merge, LANES[2] + W], [J.collector, 235], [J.collector, 181]]);
export const COLLECTOR = pipe([[J.collector, 208, 0, 27], [2903, 208, 56], [2903, 290]]);
export const TAILPIPE = pipe([[J.turbine[1], TURBO_Z, 0, 40], [2992, TURBO_Z, 150, 40], [3220, 446, 150, 56], [J.tailpipe, 446]]);

// ---- air: from the intake above the driver, down behind the engine, into the compressor's front face --
export const MOUTH = { z: 874, half: 64 };
export const DUCT = pipe([[1870, MOUTH.z, 0, MOUTH.half], [2716, MOUTH.z, 454, 36], [2716, TURBO_Z, 44], [J.compressor[0], TURBO_Z]]);
export const FILTER = [2112, 2126, 2228, 2242];
// ---- fuel tank: ahead of the engine, above the battery (C6.1.2) --------------------------
export const TANK = plate([[1852, 392, 10], [1944, 716, 50], [2110, 716, 60], [2232, 640, 40], [2232, 392, 10]]);
// ---- gearbox: bolted to the engine's back face (studs from 25 to 360 mm up, C5.4.17) and to the tail --
export const GEARBOX_CASE = plate([[GEARBOX, 24], [GEARBOX, 372], [3150, 372, 60], [TAIL_FACE.x, 344], [TAIL_FACE.x, 150], [2776, 24, 60]]);
export const RIBS = [2940, 3060, 3180];

/** Everything above, by name, for the checks. */
export const PARTS = {
  block: BLOCK, head: HEAD, camCover: CAM_COVER, plenum: PLENUM, motor: MOTOR, gearcase: GEARCASE, crank: CRANK, battery: BATTERY,
  electronics: ELECTRONICS, cable: CABLE, compressor: COMP_CASE, turbine: TURB_CASE, shaft: SHAFT, merge: MERGE, collector: COLLECTOR,
  tailpipe: TAILPIPE, duct: DUCT, tank: TANK, gearbox: GEARBOX_CASE,
} satisfies Record<string, Shape>;

export function checks(): Check[] {
  const all = (name: string, shapes: Shape[], zone: readonly Pt[]) => { const bad = shapes.flatMap((s) => s.pts).filter((p) => !inside(zone, p, 1)); return { name, ok: !bad.length, detail: bad.slice(0, 3).map((p) => p.map(Math.round)).join(" | ") }; };
  const between = (name: string, shapes: Shape[], a: number, b: number) => { const x = shapes.flatMap((s) => s.pts.map((p) => p[0])); return { name, ok: Math.min(...x) >= a - 0.5 && Math.max(...x) <= b + 0.5, detail: `${Math.min(...x).toFixed(0)} to ${Math.max(...x).toFixed(0)}` }; };
  const size = (name: string, r: number, a: number, b: number) => ({ name, ok: r * 2 >= a && r * 2 <= b, detail: String(r * 2) });
  return [
    all("battery inside the high-voltage zone", [BATTERY], ERS),
    all("electric motor and its cable inside the high-voltage zone", [MOTOR, CABLE, ...PLUGS], ERS),
    between("engine between its front and rear mounts", [BLOCK, HEAD, CAM_COVER, PLENUM], XPU, GEARBOX),
    between("motor gears meet the crankshaft within 100 mm of the front mount", [GEARCASE], XPU - 100, XPU + 100),
    between("fuel tank ahead of the engine", [TANK], XC - 365, XPU),
    { name: "turbo wheels at most 175 mm apart", ok: TURB_WHEEL[0] - COMP_WHEEL[1] <= 175, detail: "" },
    size("compressor wheel size", COMP_WHEEL[2], 100, 110), size("turbine wheel size", TURB_WHEEL[2], 90, 100),
    { name: "gearbox ends where the tail may begin", ok: TAIL_FACE.x >= XR - 110, detail: String(TAIL_FACE.x) },

    touch("electric motor and gears", MOTOR, GEARCASE), touch("gears and engine block", GEARCASE, BLOCK),
    touch("motor gear and middle gear", GEARS[0], GEARS[1]), touch("middle gear and crankshaft gear", GEARS[1], GEARS[2]),
    touch("crankshaft gear and crankshaft", GEARS[2], SHAFTS[1]), touch("motor shaft and motor gear", SHAFTS[0], GEARS[0]),
    touch("engine block and cylinder head", BLOCK, HEAD), touch("cylinder head and cam cover", HEAD, CAM_COVER),
    ...RUNNERS.flatMap((r, i) => [touch(`cam cover and intake pipe ${i + 1}`, CAM_COVER, r), touch(`intake pipe ${i + 1} and intake box`, r, PLENUM)]),
    touch("engine block and gearbox", BLOCK, GEARBOX_CASE), on("gearbox ends on the tail's front face", GEARBOX_CASE.pts.filter((p) => p[0] > TAIL_FACE.x - 1), S.tail),
    touch("battery and cable plug", BATTERY, PLUGS[0]), touch("plug and cable", PLUGS[0], CABLE),
    touch("cable and motor plug", CABLE, PLUGS[1]), touch("motor plug and motor", PLUGS[1], MOTOR),
    touch("compressor and turbo shaft", COMP_CASE, SHAFT), touch("turbo shaft and turbine", SHAFT, TURB_CASE),
    touch("air duct and compressor", DUCT, COMP_CASE),
    on("air duct centred on the compressor", [[J.compressor[0], TURBO_Z - 36], [J.compressor[0], TURBO_Z + 36]], DUCT),
    ...PIPES.flatMap((p, i) => [touch(`exhaust pipe ${i + 1} and its flange`, p, PORTS[i]), touch(`exhaust pipe ${i + 1} and the merge`, p, MERGE)]),
    touch("merge and collector", MERGE, COLLECTOR), joins("collector and turbine", COLLECTOR, TURB_CASE),
    touch("turbine and tailpipe", TURB_CASE, TAILPIPE), touch("tailpipe and exhaust", TAILPIPE, S.exhaust),

    clear("collector and compressor", COLLECTOR, COMP_CASE, 10), clear("merge and compressor", MERGE, COMP_CASE, 10),
    clear("air duct and cam cover", DUCT, CAM_COVER, 10), clear("air duct and intake box", DUCT, PLENUM, 10),
    clear("air duct and fuel tank", DUCT, TANK, 20), clear("fuel tank and battery", TANK, BATTERY, 20),
    clear("fuel tank and intake box", TANK, PLENUM, 20), clear("battery and electric motor", BATTERY, MOTOR, 10),
    clear("compressor and turbine", COMP_CASE, TURB_CASE, 10),
    straight("engine parts: edges are level or clearly sloped", PARTS),
  ];
}
