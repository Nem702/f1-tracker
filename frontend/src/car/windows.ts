// The blueprint windows: what See-through shows inside both endplates and under the engine cover.
// Blue always means "you're looking inside". Yellow parts move.
import type { Check, Pt, Shape } from "./types.ts";
import * as F from "./frontWing.ts";
import * as W from "./rearWing.ts";
import * as P from "./powerUnit.ts";
import * as C from "./cooling.ts";
import * as G from "./gearbox.ts";
import { S, curve, tube } from "./shapes.ts";
import { FENCE, WALL } from "./rearCorner.ts";
import { CREASE, NOSE_LINE, TAIL_LINE } from "./details.ts";
import { DRUM_R } from "./suspension.ts";
import { WHEEL_Z, XR } from "./ruleBoxes.ts";
import { box, hollow, level, pipe, plate, upright, zAt } from "./machined.ts";
import { clear, joins, on, shown, straight, touch, tucked } from "./fit.ts";
const { smooth, path } = W, f = (v: number) => +v.toFixed(2), p = (cls: string, d: string) => `<path class="${cls}" d="${d}"/>`;
const many = <I,>(list: readonly I[], fn: (item: I, i: number) => string) => list.map(fn).join("");
const draw = (cls: string, ...shapes: readonly Shape[]) => many(shapes, (s) => p(cls, s.d));
const lines = (cls: string, list: readonly (readonly Pt[])[]) => p(cls, many(list, ([a, b]) => `M${f(a[0])} ${f(-a[1])}L${f(b[0])} ${f(-b[1])}`));
const sheet = (x: number, z: number, w: number, h: number) => `<rect class="sheet" x="${x}" y="${z}" width="${w}" height="${h}"/><rect x="${x}" y="${z}" width="${w}" height="${h}" fill="url(#grid)"/>`;
const pin = (c: string, r: number, [x, z]: Pt) => `<circle class="${c}" cx="${x}" cy="${-z}" r="${r}"/>`;

/** The lever on a flap, with an eye for the push rod. It grows out of the flap's top surface, so
 *  flap and lever are one piece: the fill reaches into the flap and only the two sides get a line. */
function lever(flap: readonly Pt[], [x, z]: Pt, r: number, x0: number, x1: number) {
  const top = (v: number) => zAt({ pts: flap }, v)[1], n = (...v: number[]) => v.map((q, i) => f(i % 2 ? -q : q)).join(" ");
  // Each side leaves the flap along its surface and reaches the eye going straight up.
  const bend = (foot: number, side: number) => { const at = foot + (side - foot) * 0.6; return [at, top(foot) + ((top(foot + 2) - top(foot - 2)) / 4) * (at - foot), side, z - (z - top(foot)) * 0.62]; };
  const [a, b, c, d] = bend(x0, x - r), [e, g, h, k] = bend(x1, x + r);
  const sides = `C${n(a, b, c, d, x - r, z)}A${r} ${r} 0 0 1 ${n(x + r, z)}C${n(h, k, e, g, x1, top(x1))}`;
  return { feet: [[x0, top(x0)], [x1, top(x1)]] as Pt[], d: p("mv bare", `M${n(x0, top(x0))}${sides}L${n(x1, top(x1) - 3)}L${n(x0, top(x0) - 3)}Z`) + p("mvline", `M${n(x0, top(x0))}${sides}`) };
}
const rod = (wing: string, [x0, z0]: Pt, [x1, z1]: Pt) => `<line class="rod" data-rod="${wing}" x1="${x0}" y1="${-z0}" x2="${x1}" y2="${-z1}"/>`;
/** A straight-line actuator on one centre line: end plate, cylinder, head, and the eye for the rod. */
const actuator = ([x, z]: Pt, long: number) => [box(x - long, x - long + 5, z - 15, z + 15), box(x - long + 5, x - 41, z - 12, z + 12), plate([[x - 41, z - 16], [x - 41, z + 16], [x - 13, z + 16, 8], [x - 13, z - 16, 8]]), plate([[x - 13, z - 7], [x - 13, z + 7], [x + 7, z + 7, 6.9], [x + 7, z - 7, 6.9]])];

/** A hollow wing section: carbon skin, cavity, and the spars inside. */
const section = (wing: readonly Pt[], spars: readonly number[]) => { const h = hollow(wing, 3.4, spars); return p("cutaway", smooth(wing)) + p("bl", path(h.cavity.pts)) + draw("spar", ...h.spars); };
/** A bracket across the slot, so both flaps turn as one: from flap 1's top surface to flap 2's underside. */
const strap = (one: readonly Pt[], two: readonly Pt[], [a, b, c, d]: readonly number[]) => plate([[a, zAt({ pts: one }, a)[1] - 2], [b, zAt({ pts: one }, b)[1] - 2], [c, zAt({ pts: two }, c)[0] + 2], [d, zAt({ pts: two }, d)[0] + 2]]);

// ---- front wing: main plane, the two flaps on one axis, and the push rod from the nose ----------------
const frontActuator = actuator(F.ROD0, 120), frontLever = lever(F.FLAP1, F.ROD1, 7, -746, -698), frontStrap = strap(F.FLAP1, F.FLAP2, [-669, -645, -622, -642]);
/** Inside the nose: the rail the actuator hangs from, between two frames, and the two hydraulic lines that work it. */
const FRAMES = [-900, -600], rail = box(FRAMES[0], FRAMES[1], 287, 294), hangers = [-826, -784].map((x) => box(x - 5, x + 5, 274, 287));
const frontLines = [[-811, 320], [-799, 308]].map(([x, z]) => pipe([[x, 274, 0, 2.6], [x, z, 8], [-360, z]]));
export const front = () => `<g class="x blue" clip-path="url(#cFront)">${sheet(-1060, -400, 720, 340)}
${p("noseline", S.body.d)}${p("thin", NOSE_LINE.d)}${p("thin2", many(FRAMES, (x) => upright(S.body, x)))}
${draw("bl", ...frontLines, rail, ...hangers)}<g class="bl">${many(frontActuator, (s) => p("", s.d))}</g>${p("thin", `M${F.ROD0[0] - 115} ${-F.ROD0[1]}H${F.ROD0[0] - 13}`)}
${section(F.MAIN, [0.24, 0.5])}
${rod("front", F.ROD0, F.ROD1)}
<g data-flaps="front">${draw("mv", frontStrap)}${p("mv", smooth(F.FLAP1))}${frontLever.d}${p("mv", smooth(F.FLAP2))}${pin("pin", 3.4, F.ROD1)}</g>
${pin("pin", 4, F.ROD0)}${pin("pin", 4.6, F.PIVOT)}</g>${p("rim x", S.endplate.d)}`;

// ---- rear wing: the window is the endplate and the pod above it, because the actuator sits in the pod.
// X runs from the rear axle inside the moved group.
const { ROD0, ROD1 } = W, POD = { pts: S.wingPod.pts.map(([x, z]): Pt => [x - XR, z]) };
const rearActuator = actuator(ROD0, 128), rearFoot = box(272, 318, W.NECK_TOP, ROD0[1] - 12), rearLever = lever(W.FLAP1, ROD1, 8, 440, 496), rearStrap = strap(W.FLAP1, W.FLAP2, [509, 532, 553, 534]);
/** The hydraulic line from the gearbox, up inside the pylon and the neck to the actuator's foot. */
const riser = tube([[286, W.NECK_TOP, 5], [284, 800, 5], [275, 728, 5], [245, 672, 5], [199, 605, 5], [158, 504, 5], [140, 432, 5]]);
/** The light in the endplate's back edge, and its wire down to the lower brace. */
const lamp = box(717, 739, 738, 862, 3), wireZ = zAt({ pts: W.BRACE }, 480).reduce((a, b) => a + b) / 2, lampWire = pipe([[728, 738, 0, 2], [728, 642, 40], [626, wireZ, 14], [480, wireZ]]);
export const rear = () => `${p("rim2 x", smooth(S.wingPod.pts))}<path class="rim2 x" transform="translate(3400 0)" d="${path(W.ENDPLATE)}"/><g class="x blue" clip-path="url(#cRear)">${sheet(3520, -960, 660, 740)}
${p("bl", S.exhaust.d)}${p("thin", upright(S.exhaust, 3770))}${p("bl", S.tail.d)}${p("thin", many([3700, 3765, 3830, 3895, 3960, 4025], (x) => upright(S.tail, x)))}${p("thin", TAIL_LINE)}
<g transform="translate(3400 0)">${p("cutaway", path(W.PYLON))}${p("cutaway", path(W.NECK))}${draw("bl", lampWire)}${section(W.BRACE, [0.3, 0.62])}${section(W.MAIN, [0.2, 0.46, 0.68])}${draw("bl", riser)}
<g class="bl">${p("", rearFoot.d)}${many(rearActuator, (s) => p("", s.d))}</g>${p("thin", `M${ROD0[0] - 123} ${-ROD0[1]}H${ROD0[0] - 13}`)}
${draw("bl", lamp)}${many([0, 1, 2, 3, 4, 5, 6, 7], (i) => draw("cell", box(722, 734, 744 + i * 14.3, 754.5 + i * 14.3, 2)))}
${rod("rear", ROD0, ROD1)}
<g data-flaps="rear">${draw("mv", rearStrap)}${p("mv", smooth(W.FLAP1))}${rearLever.d}${p("mv", smooth(W.FLAP2))}${pin("pin", 4.2, ROD1)}</g>${pin("pin", 4, ROD0)}${pin("pin", 5, W.PIVOT)}</g>
<g class="near" clip-path="url(#cEnd)">${p("", CREASE)}</g></g>`;

// ---- under the engine cover ---------------------------------------------------------------------------
/** The window follows the cover and the sidepod behind its panel gap, runs along the bottom of the floor,
 *  and at the back goes around the diffuser, which stays in front. */
const FLOOR_Z = 2, WINDOW_X = 1512;
/** Along the top of the sidepod it is the sidepod's own line, so the two can't drift apart. */
const podRoof = ((pts: Pt[]): Pt[] => { const i = pts.findIndex((q) => q[0] > WINDOW_X), [a, b] = [pts[i - 1], pts[i]]; return [[WINDOW_X, a[1] + ((b[1] - a[1]) * (WINDOW_X - a[0])) / (b[0] - a[0])], ...pts.slice(i).filter((q) => q[0] < 1842)]; })(S.podTop.pts);
// It starts one point early, so it leaves the sidepod's line without a kink.
const roof = curve([...podRoof.slice(-2), [1862, 564], [1880, 585], [1886, 612, 1], [1886, 770, 1], [1884, 800], [1885, 850], [1892, 908], [1906, 948], [1930, 968, 1], [2100, 968, 1], [2260, 957], [2480, 908], [2740, 826], [2990, 720], [3200, 634], [3349, 586, 1]], false);
const wallTop = WALL.pts.slice(0, WALL.pts.findIndex((q) => q[0] > 3349)).reverse();
export const WINDOW: Shape = ((pts: Pt[]) => ({ d: path(pts), pts, edges: [[[WINDOW_X, FLOOR_Z], [WALL.pts[0][0], FLOOR_Z]], [[WINDOW_X, FLOOR_Z], podRoof[0]]] as [Pt, Pt][] }))(
  [...podRoof.slice(0, -2), ...roof.pts, ...wallTop, [WALL.pts[0][0], FLOOR_Z], [WINDOW_X, FLOOR_Z]]);

/** Everything under the cover. What sits nearer to us comes later, so it covers what's behind it. */
export const engine = () => `<g class="x blue" clip-path="url(#cEngine)">${sheet(1490, -1000, 1900, 1000)}
${draw("ghost", S.podTop)}${p("ghost", path(S.podLow.pts.filter((q) => q[0] < 1930), false) + "M1490 -74H2940M1490 -52H2940" + C.CHASSIS_BACK)}
<g data-inside="tank">${draw("bl", P.TANK)}${draw("thin2", C.TANK_SKIN)}${p("thin", upright(C.TANK_SKIN, 1970) + upright(C.TANK_SKIN, 2070) + level(C.TANK_SKIN, 640))}${draw("bl", C.POT, C.LIFT_PUMP)}${p("thin", level(C.LIFT_PUMP, 436))}${draw("bl", C.FUEL_LINE)}</g>
<g data-inside="gearbox">${draw("bl", G.GEARBOX_CASE)}${p("thin", many(G.RIBS, (x) => upright(G.GEARBOX_CASE, x)))}${draw("bl", ...G.SHAFTS, ...G.BEARINGS)}${draw("gear", ...G.PAIRS.flat())}${draw("bl", ...G.DOGS, ...G.FORKS, G.BARREL, G.CLUTCH)}${p("thin", G.GROOVES)}${p("thin", many(G.CLUTCH_PLATES, (x) => upright(G.CLUTCH, x)))}${draw("bl", G.PRESSURE, G.VALVES, ...G.VALVE_TOPS)}${many([2852, 2872, 2892], (x) => pin("bl", 5, [x, 144]))}${p("thin", level(G.VALVES, 122))}</g>
<g data-inside="air">${draw("bl", C.EAR_DUCT)}${p("bl bare", P.DUCT.d)}${p("blline", P.DUCT.walls)}${p("thin", many(P.FILTER, (x) => upright(P.DUCT, x)))}${draw("bl", S.earInlet, C.CHARGE)}</g>
<g data-inside="engine">${draw("cutaway", P.BLOCK)}${draw("bl", P.CRANKCASE, ...P.BORES, ...P.JOURNALS, ...P.RODS, ...P.PINS)}${draw("gear", ...P.WEBS, ...P.PISTONS)}${p("thin", many(P.RINGS, ([x, z]) => `M${x - 38} ${f(-z)}h76`))}${draw("bl", P.PLENUM, ...P.RUNNERS, P.HEAD, P.CAM_COVER, ...P.COILS, C.FUEL_PUMP)}${many(P.COVER_BOLTS, (b) => pin("bl", 3.5, b))}
${p("thin", level(P.HEAD, 303) + level(P.PLENUM, 478))}</g>
<g data-inside="cooler">${draw("bl", C.DOWN, C.COOLER, ...C.COOLER_ENDS)}${p("fine", many(C.COOLER_FINS, (x) => upright(C.COOLER, x)))}${p("thin", level(C.COOLER, 600) + level(C.COOLER, 680))}</g>
<g data-inside="motor">${draw("bl", C.WATER_PUMP)}${p("thin", many([2182, 2200], (x) => upright(C.WATER_PUMP, x)))}${draw("bl", P.GEARCASE, ...P.SHAFTS)}${draw("gear", ...P.GEARS)}${draw("motor", P.MOTOR)}${many(P.COILS_MOTOR, (x) => p("coil", `M${x} ${-P.MOTOR_Z - 70}V${-P.MOTOR_Z + 70}`))}</g>
<g data-inside="battery">${draw("bl strong", P.BATTERY)}${draw("cell", ...P.CELLS)}${draw("bl", P.ELECTRONICS, ...P.MODULES)}${p("thin", many(P.FINS, ([a, b, z]) => `M${a} ${-z}H${b}`))}${draw("bl", P.CABLE, ...P.PLUGS)}</g>
<g data-inside="turbo">${draw("bl", P.TAILPIPE)}${draw("pipe", ...P.PIPES, P.MERGE, P.COLLECTOR)}${draw("bl", ...P.PORTS, P.SHAFT, P.TURB_CASE, P.COMP_CASE)}${draw("gear", ...P.WHEELS)}${draw("bl", ...P.CLAMPS)}${p("thin", `M${P.TURBO_X[0]} ${-P.TURBO_Z}H${P.TURBO_X[1]}`)}</g>
<g data-inside="radiator">${draw("bl", C.COLD, C.HOT, C.CORE)}${lines("fine", C.CORE_FINS)}${lines("thin", C.CORE_ROWS)}${draw("bl", ...C.ENDS)}</g>
<g data-inside="rear-mounts">${draw("bl", G.SHELF, G.SPRING)}${p("thin", many([3074, 3081, 3088], (x) => upright(G.SPRING, x)))}${draw("bl", G.TOWER)}${draw("thin2", G.TOWER_HOLE)}${draw("bl", G.BRACKET, ...G.LEGS, G.PUSH_ROD, G.ROCKER, G.ROCKER_CAP)}${many([...G.JOINTS, G.ROCKER_EYE], (j) => pin("bl", 11, j) + pin("pin", 4.5, j))}${many(G.BRACKET_BOLTS, (b) => pin("bl", 3, b))}</g>
</g>${p("rim x", WINDOW.d)}`;

// ---- checks ---------------------------------------------------------------------------------------------
export function checks(): Check[] {
  const turned = (wing: typeof F | typeof W, pts: readonly Pt[]) => ({ pts: pts.map((q) => wing.rot(q, wing.STRAIGHT_DEG)) });
  const eye = ([x, z]: Pt, r: number) => ({ pts: Array.from({ length: 16 }, (_, i): Pt => [x + r * Math.cos((i * Math.PI) / 8), z + r * Math.sin((i * Math.PI) / 8)]) });
  const end = { pts: W.ENDPLATE }, rearWindow = [end, POD], frontWindow = [S.endplate];
  // With the wheel off, the brake drum and the fence hide the back of the gearbox. The floor and the diffuser hide its belly.
  const intake = [Math.min(...S.airbox.pts.map((q) => q[1])), Math.max(...S.airbox.pts.map((q) => q[1]))];
  const around = eye([XR, WHEEL_Z.rear], DRUM_R), hidden = [around, FENCE, WALL, S.floorEdge, S.underfloor];
  return [
    ...Object.entries({ ...P.PARTS, ...C.PARTS, ...G.PARTS }).filter(([name]) => name !== "duct").map(([name, s]) => shown(`engine window: ${name}`, s, [WINDOW], hidden)),
    // The duct starts ahead of the window on purpose: the window's edge is the rim of the intake.
    shown("engine window: air duct", { pts: P.DUCT.pts.map(([x, z]): Pt => [Math.max(x, 1904), z]) }, [WINDOW]),
    { name: "air duct is as tall as the intake", ok: [P.MOUTH.z - P.MOUTH.half - intake[0], intake[1] - P.MOUTH.z - P.MOUTH.half].every((v) => v >= 0 && v <= 6), detail: intake.map(Math.round).join(" to ") },
    shown("front window: main plane", { pts: F.MAIN }, frontWindow), shown("front window: actuator", { pts: frontActuator.flatMap((s) => s.pts) }, frontWindow),
    shown("rear window: main plane", { pts: W.MAIN }, rearWindow), shown("rear window: actuator", { pts: rearActuator.flatMap((s) => s.pts) }, rearWindow),
    ...([["front", F, frontWindow, 7], ["rear", W, rearWindow, 8]] as const).flatMap(([name, wing, win, r]) => [["flap 1", { pts: wing.FLAP1 }], ["flap 2", { pts: wing.FLAP2 }], ["lever", eye(wing.ROD1, r)]].flatMap(([part, s]) => [
      shown(`${name} window, corner mode: ${part}`, s as { pts: Pt[] }, win), shown(`${name} window, straight mode: ${part}`, turned(wing, (s as { pts: Pt[] }).pts), win)])),
    ...([["front", frontActuator, F.ROD0], ["rear", rearActuator, ROD0]] as const).flatMap(([name, a, rod0]) => [touch(`${name} actuator cylinder and head`, a[1], a[2]), touch(`${name} actuator head and eye`, a[2], a[3]), joins(`${name} push rod and actuator`, eye(rod0, 4), a[3])]),
    ...([["front", frontStrap, F], ["rear", rearStrap, W]] as const).flatMap(([name, s, wing]) => [joins(`${name} flap bracket and flap 1`, s, { pts: wing.FLAP1 }), joins(`${name} flap bracket and flap 2`, s, { pts: wing.FLAP2 })]),
    ...hangers.flatMap((h, i) => [touch(`front actuator and hanger ${i + 1}`, frontActuator[1], h), touch(`hanger ${i + 1} and rail`, h, rail)]), ...frontLines.map((l, i) => touch(`front actuator and hydraulic line ${i + 1}`, frontActuator[1], l)),
    touch("rear light and its wire", lamp, lampWire), joins("light wire and lower brace", lampWire, { pts: W.BRACE }), tucked("light wire's end in the brace", lampWire, "end", { pts: W.BRACE }), shown("rear window: light", lamp, rearWindow), shown("rear window: light wire", lampWire, rearWindow),
    on("engine window follows the sidepod", podRoof, { pts: S.podTop.pts }), touch("hydraulic line and the rear actuator's foot", riser, rearFoot),
    on("front lever stands on its flap", frontLever.feet, { pts: F.FLAP1 }), on("rear lever stands on its flap", rearLever.feet, { pts: W.FLAP1 }),
    touch("rear actuator and its foot", rearActuator[1], rearFoot), touch("rear actuator's foot and the neck", rearFoot, { pts: W.NECK }), joins("rear neck and main plane", { pts: W.NECK }, { pts: W.MAIN }), joins("rear pylon and main plane", { pts: W.PYLON }, { pts: W.MAIN }),
    clear("rear flap 1 in straight mode and the pod", turned(W, W.FLAP1), POD, 8), clear("rear lever in straight mode and the pod", turned(W, eye(ROD1, 8).pts), POD, 8),
    joins("rear neck and pod", { pts: W.NECK }, POD),
    straight("windows: edges are level or clearly sloped", { engine: WINDOW, ...C.PARTS, ...G.PARTS }),
  ];
}

export const defs = `<clipPath id="cEngine"><path d="${WINDOW.d}"/></clipPath><clipPath id="cFront"><path d="${S.endplate.d}"/></clipPath><clipPath id="cRear"><path transform="translate(3400 0)" d="${path(W.ENDPLATE)}"/><path d="${smooth(S.wingPod.pts)}"/></clipPath>
<pattern id="hatch" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="13" height="13" fill="#15489c"/><path d="M0 0V13" stroke="#fff" stroke-width="2.4" opacity=".8"/></pattern>
<pattern id="grid" width="46" height="46" patternUnits="userSpaceOnUse"><path d="M0 0H46M0 0V46" stroke="#fff" stroke-width="1.6" opacity=".16" fill="none"/></pattern>`;
export const css = `.car{--x:0}.car.see{--x:1}.x{opacity:var(--x);transition:opacity .3s}.sheet{fill:#15489c}.blue .noseline{fill:none;stroke:#fff;stroke-width:.9;opacity:.6}.blue .bl,.blue .bl path{fill:#15489c;stroke:#fff;stroke-width:1;stroke-opacity:.75}.blue .blline{fill:none;stroke:#fff;stroke-width:1;stroke-opacity:.75}.blue .cutaway{fill:url(#hatch);stroke:#fff;stroke-width:1.3}.blue .mv{fill:#ffd24a;stroke:#fff;stroke-width:1.1}.blue .mvline{fill:none;stroke:#fff;stroke-width:1.1}.blue .bare{stroke:none}.blue .rod{stroke:#fff;stroke-width:2.2;stroke-linecap:round}.blue .pin{fill:#15489c;stroke:#fff;stroke-width:1.1}.blue .strong{stroke-width:1.6;stroke-opacity:1}.blue .cell{fill:#fff;fill-opacity:.2;stroke:#fff;stroke-width:.9;stroke-opacity:.85}.blue .motor{fill:#15489c;stroke:#fff;stroke-width:1.6}.blue .coil{fill:none;stroke:#fff;stroke-width:3;opacity:.55}.blue .pipe{fill:#2358b0;stroke:#fff;stroke-width:1}.blue .thin2{fill:none;stroke:#fff;stroke-width:.9;opacity:.6}.blue .gear{fill:#4f7dc9;stroke:#fff;stroke-width:.9;stroke-opacity:.9}.blue .spar{fill:#fff;fill-opacity:.75;stroke:none}.blue .fine{fill:none;stroke:#fff;stroke-width:.6;opacity:.45}.blue .ghost{fill:none;stroke:#fff;stroke-width:.9;stroke-dasharray:5 4;opacity:.5}.blue .thin{fill:none;stroke:#fff;stroke-width:.7;opacity:.5}.near path{fill:none;stroke:#fff;stroke-width:.9;stroke-dasharray:5 4;opacity:.6}.rim{fill:none;stroke:#fff;stroke-width:1.8}.rim2{fill:none;stroke:#fff;stroke-width:3.4}`;
