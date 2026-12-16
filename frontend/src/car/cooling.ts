// Cooling, air and fuel under the engine cover, side view [x, z] in millimetres. Drawn by windows.ts.
// Two paths run through here. Water: radiator, pump, engine, back to the radiator. Air: compressor,
// charge cooler, intake box. The rules give no shapes for these: simplified, placed after photos of
// the Red Bull (cooler above the engine) and Mercedes.
import type { Check, Pt, Shape } from "./types.ts";
import { S } from "./shapes.ts";
import { box, pipe, plate } from "./machined.ts";
import { clear, joins, touch, tucked } from "./fit.ts";
import { BATTERY, CABLE, CAM_COVER, COMP_CASE, DUCT, GEARCASE, HEAD, MOTOR, PLENUM, PLUGS, RUNNERS, TANK } from "./powerUnit.ts";

// ---- radiator: lies in the sidepod, at the same slope as the battery below it ---------------------
const FOOT = [1578, 262], SLOPE = Math.atan2(210, 295), DEEP = 62, LONG = 250, END = 26;
const along = (s: number, t: number): Pt => [FOOT[0] + s * Math.cos(SLOPE) - t * Math.sin(SLOPE), FOOT[1] + s * Math.sin(SLOPE) + t * Math.cos(SLOPE)];
const slab = (a: number, b: number, r = 0, over = 0) => plate([[...along(a, -over), r], [...along(a, DEEP + over), r], [...along(b, DEEP + over), r], [...along(b, -over), r]]);
export const CORE = slab(0, LONG);
/** The tanks at both ends, where the pipes go in. They stand out a little from the core. */
export const ENDS = [slab(-END, 0, 6, 4), slab(LONG, LONG + END, 6, 4)];
export const CORE_FINS = Array.from({ length: 24 }, (_, i) => [along((i + 1) * 10, 5), along((i + 1) * 10, DEEP - 5)]);
export const CORE_ROWS = [DEEP / 3, (DEEP * 2) / 3].map((t) => [along(0, t), along(LONG, t)]);

/** Driven by the gears that also drive the crankshaft end of the motor. */
export const WATER_PUMP = box(2168, 2214, 50, 122, 6);
export const COLD = pipe([[1531, 295.4, 0, 8], [1531, 68, 28], [2168, 68]]);
/** Back from the engine, through the gap between battery and fuel tank. */
export const HOT = pipe([[1780, 432, 0, 8], [1828, 432, 16], [1828, 374, 16], [2296, 374, 16], [2296, 312, 16], [2323, 312]]);

// ---- charge cooler: above the engine, behind the roll hoop. It cools the air the turbo has squeezed ---
export const COOLER = plate([[2296, 552], [2296, 760], [2392, 760, 30], [2568, 628, 16], [2568, 552]]);
export const COOLER_ENDS = [box(2272, 2296, 552, 760, 6), box(2568, 2592, 552, 628, 6)];
export const COOLER_FINS = Array.from({ length: 22 }, (_, i) => 2308 + i * 11.7);
export const CHARGE = pipe([[2592, 590, 0, 18], [2802, 590, 40], [2802, 424]]);
export const DOWN = box(2424, 2500, 500, 552);
/** From the small opening beside the roll hoop (`earInlet`) to the cooler. */
export const EAR_DUCT = pipe([[2030, 795, 0, 14], [2140, 795, 50, 20], [2200, 732, 50], [2272, 732]]);

// ---- fuel: a pot at the bottom of the tank feeds the pump on the engine ------------------------------
export const TANK_SKIN = plate([[1869, 404, 8], [1955, 704, 42], [2106, 704, 52], [2220, 633, 32], [2220, 404, 8]]);
export const POT = box(2128, 2210, 404, 498, 5);
export const LIFT_PUMP = box(2154, 2184, 404, 450, 3);
export const FUEL_PUMP = box(2340, 2363, 388, 414, 3);
export const FUEL_LINE = pipe([[2232, 408, 0, 4], [2340, 408]]);
/** The back of the chassis: the tank sits inside it, the engine is bolted to it. */
export const CHASSIS_BACK = "M1886 -738H2122L2250 -660V-388";

export const PARTS = {
  radiator: CORE, radiatorFoot: ENDS[0], radiatorTop: ENDS[1], waterPump: WATER_PUMP, coldPipe: COLD, hotPipe: HOT, cooler: COOLER,
  coolerFront: COOLER_ENDS[0], coolerBack: COOLER_ENDS[1], chargePipe: CHARGE, coolerOutlet: DOWN, earDuct: EAR_DUCT, fuelPot: POT, fuelPump: FUEL_PUMP, fuelLine: FUEL_LINE,
} satisfies Record<string, Shape>;

export function checks(): Check[] {
  return [
    touch("radiator and its lower tank", CORE, ENDS[0]), touch("radiator and its upper tank", CORE, ENDS[1]),
    joins("cold pipe and radiator", COLD, ENDS[0]), touch("cold pipe and water pump", COLD, WATER_PUMP), touch("water pump and its gears", WATER_PUMP, GEARCASE),
    joins("hot pipe and radiator", HOT, ENDS[1]), touch("hot pipe and cylinder head", HOT, HEAD),
    tucked("cold pipe's end in the radiator", COLD, "start", ENDS[0]), tucked("hot pipe's end in the radiator", HOT, "start", ENDS[1]), tucked("ear duct's end in its opening", EAR_DUCT, "start", S.earInlet), tucked("charge pipe's end in the compressor", CHARGE, "end", COMP_CASE),
    touch("charge cooler and its front tank", COOLER, COOLER_ENDS[0]), touch("charge cooler and its back tank", COOLER, COOLER_ENDS[1]),
    joins("charge pipe and compressor", CHARGE, COMP_CASE), touch("charge pipe and charge cooler", CHARGE, COOLER_ENDS[1]),
    touch("charge cooler and its outlet", COOLER, DOWN), touch("cooler outlet and intake box", DOWN, PLENUM), touch("ear duct and charge cooler", EAR_DUCT, COOLER_ENDS[0]),
    touch("fuel line and tank", FUEL_LINE, TANK), touch("fuel line and fuel pump", FUEL_LINE, FUEL_PUMP), touch("fuel pump and cam cover", FUEL_PUMP, CAM_COVER),

    clear("radiator and battery", CORE, BATTERY, 30), clear("radiator and fuel tank", ENDS[1], TANK, 20), clear("cold pipe and battery", COLD, BATTERY, 5),
    clear("hot pipe and battery", HOT, BATTERY, 8), clear("hot pipe and fuel tank", HOT, TANK, 8), clear("hot pipe and cam cover", HOT, CAM_COVER, 8), clear("hot pipe and high-voltage cable", HOT, CABLE, 20),
    clear("hot pipe and motor plug", HOT, PLUGS[1], 20), clear("water pump and motor", WATER_PUMP, MOTOR, 10), clear("charge cooler and air duct", COOLER, DUCT, 20), clear("cooler's back tank and air duct", COOLER_ENDS[1], DUCT, 15),
    clear("charge cooler and fuel tank", COOLER_ENDS[0], TANK, 20), clear("ear duct and air duct", EAR_DUCT, DUCT, 5), clear("ear duct and fuel tank", EAR_DUCT, TANK, 20),
    clear("fuel line and hot pipe", FUEL_LINE, HOT, 10), clear("fuel pump and intake pipe", FUEL_PUMP, RUNNERS[0], 4), clear("fuel pump and intake box", FUEL_PUMP, PLENUM, 5),
  ];
}
