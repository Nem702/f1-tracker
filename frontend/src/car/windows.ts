// The blueprint windows: what See-through shows inside both endplates and under the engine cover.
// Blue always means "you're looking inside". Yellow parts move.
import type { Check, Pt, Shape } from "./types.ts";
import * as F from "./frontWing.ts";
import * as W from "./rearWing.ts";
import * as P from "./powerUnit.ts";
import { S, curve } from "./shapes.ts";
import { FENCE, WALL } from "./rearCorner.ts";
import { CREASE, NOSE_LINE, TAIL_LINE } from "./details.ts";
import { DRUM_R } from "./suspension.ts";
import { WHEEL_Z, XR } from "./ruleBoxes.ts";
import { box, level, plate, upright, zAt } from "./machined.ts";
import { clear, joins, on, shown, straight, touch } from "./fit.ts";
const { smooth, path } = W, f = (v: number) => +v.toFixed(2), p = (cls: string, d: string) => `<path class="${cls}" d="${d}"/>`;
const many = <I,>(list: readonly I[], fn: (item: I, i: number) => string) => list.map(fn).join("");
const draw = (cls: string, ...shapes: readonly Shape[]) => many(shapes, (s) => p(cls, s.d));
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

// ---- front wing: main plane, the two flaps on one axis, and the push rod from the nose ----------------
const frontActuator = actuator(F.ROD0, 120), frontLever = lever(F.FLAP1, F.ROD1, 7, -746, -698);
export const front = () => `<g class="x blue" clip-path="url(#cFront)">${sheet(-1060, -400, 720, 340)}
${p("noseline", S.body.d)}${p("thin", NOSE_LINE.d)}
<g class="bl">${many(frontActuator, (s) => p("", s.d))}</g>${p("thin", `M${F.ROD0[0] - 115} ${-F.ROD0[1]}H${F.ROD0[0] - 13}`)}
${p("cutaway", smooth(F.MAIN))}
${rod("front", F.ROD0, F.ROD1)}
<g data-flaps="front">${p("mv", smooth(F.FLAP1))}${frontLever.d}${p("mv", smooth(F.FLAP2))}${pin("pin", 3.4, F.ROD1)}</g>
${pin("pin", 4, F.ROD0)}${pin("pin", 4.6, F.PIVOT)}</g>${p("rim x", S.endplate.d)}`;

// ---- rear wing: the window is the endplate and the pod above it, because the actuator sits in the pod.
// X runs from the rear axle inside the moved group.
const { ROD0, ROD1 } = W, POD = { pts: S.wingPod.pts.map(([x, z]): Pt => [x - XR, z]) };
const rearActuator = actuator(ROD0, 128), rearFoot = box(272, 318, W.NECK_TOP, ROD0[1] - 12), rearLever = lever(W.FLAP1, ROD1, 8, 440, 496);
export const rear = () => `${p("rim2 x", smooth(S.wingPod.pts))}<path class="rim2 x" transform="translate(3400 0)" d="${path(W.ENDPLATE)}"/><g class="x blue" clip-path="url(#cRear)">${sheet(3520, -960, 660, 740)}
${p("bl", S.exhaust.d)}${p("bl", S.tail.d)}${p("thin", TAIL_LINE)}
<g transform="translate(3400 0)">${p("cutaway", path(W.PYLON))}${p("cutaway", path(W.NECK))}${p("cutaway", smooth(W.BRACE))}${p("cutaway", smooth(W.MAIN))}
<g class="bl">${p("", rearFoot.d)}${many(rearActuator, (s) => p("", s.d))}</g>${p("thin", `M${ROD0[0] - 123} ${-ROD0[1]}H${ROD0[0] - 13}`)}
${rod("rear", ROD0, ROD1)}
<g data-flaps="rear">${p("mv", smooth(W.FLAP1))}${rearLever.d}${p("mv", smooth(W.FLAP2))}${pin("pin", 4.2, ROD1)}</g>${pin("pin", 4, ROD0)}${pin("pin", 5, W.PIVOT)}</g>
<g class="near" clip-path="url(#cEnd)">${p("", CREASE)}</g></g>`;

// ---- under the engine cover ---------------------------------------------------------------------------
/** The window follows the cover and the sidepod behind its panel gap, runs along the bottom of the floor,
 *  and at the back goes around the diffuser, which stays in front. */
const FLOOR_Z = 2, WINDOW_X = 1512;
const roof = curve([[1700, 576], [1830, 566], [1872, 576], [1886, 612, 1], [1886, 770, 1], [1884, 800], [1885, 850], [1892, 908], [1906, 948], [1930, 968, 1], [2100, 968, 1], [2260, 957], [2480, 908], [2740, 826], [2990, 720], [3200, 634], [3349, 586, 1]], false);
const podRoof = curve([[WINDOW_X, 589, 1], [1700, 576]], false);
const wallTop = WALL.pts.slice(0, WALL.pts.findIndex((q) => q[0] > 3349)).reverse();
export const WINDOW: Shape = ((pts: Pt[]) => ({ d: path(pts), pts, edges: [[[WINDOW_X, FLOOR_Z], [WALL.pts[0][0], FLOOR_Z]], [[WINDOW_X, FLOOR_Z], [WINDOW_X, 589]]] as [Pt, Pt][] }))(
  [...podRoof.pts.slice(0, -1), ...roof.pts, ...wallTop, [WALL.pts[0][0], FLOOR_Z], [WINDOW_X, FLOOR_Z]]);

/** Battery, electric motor and engine, with the gearbox, turbo, exhaust, air duct and fuel tank around them. */
export const engine = () => `<g class="x blue" clip-path="url(#cEngine)">${sheet(1490, -1000, 1900, 1000)}
${draw("ghost", S.podTop)}${p("ghost", path(S.podLow.pts.filter((q) => q[0] < 1930), false) + "M1490 -74H2940M1490 -52H2940")}
<g data-inside="tank">${draw("thin2", P.TANK)}${p("thin", level(P.TANK, 560) + level(P.TANK, 430) + upright(P.TANK, 2060))}</g>
<g data-inside="gearbox">${draw("thin2", P.GEARBOX_CASE)}${p("thin", many(P.RIBS, (x) => upright(P.GEARBOX_CASE, x)) + `M${P.GEARBOX} ${-P.CRANK_Z}H${P.RIBS[1]}`)}</g>
<g data-inside="air">${p("bl bare", P.DUCT.d)}${p("blline", P.DUCT.walls)}${p("thin", many(P.FILTER, (x) => upright(P.DUCT, x)))}</g>
<g data-inside="engine">${draw("cutaway", P.BLOCK)}${draw("bl", P.CRANK, P.PLENUM, ...P.RUNNERS, P.HEAD, P.CAM_COVER, ...P.COILS)}${many(P.COVER_BOLTS, (b) => pin("bl", 3.5, b))}
${p("thin", level(P.HEAD, 303) + level(P.PLENUM, 478) + `M${P.CRANK.pts[0][0]} ${-P.CRANK_Z}H${P.GEARBOX}`)}</g>
<g data-inside="motor">${draw("bl", P.GEARCASE, ...P.SHAFTS, ...P.GEARS)}${draw("motor", P.MOTOR)}${many(P.COILS_MOTOR, (x) => p("coil", `M${x} ${-P.MOTOR_Z - 70}V${-P.MOTOR_Z + 70}`))}</g>
<g data-inside="battery">${draw("bl strong", P.BATTERY)}${draw("cell", ...P.CELLS)}${draw("bl", P.ELECTRONICS, ...P.MODULES)}${p("thin", many(P.FINS, ([a, b, z]) => `M${a} ${-z}H${b}`))}${draw("bl", P.CABLE, ...P.PLUGS)}</g>
<g data-inside="turbo">${draw("bl", P.TAILPIPE)}${draw("pipe", ...P.PIPES, P.MERGE, P.COLLECTOR)}${draw("bl", ...P.PORTS, P.SHAFT, P.TURB_CASE, P.COMP_CASE)}${draw("thin2", ...P.WHEELS)}${p("thin", `M${P.TURBO_X[0]} ${-P.TURBO_Z}H${P.TURBO_X[1]}`)}</g>
</g>${p("rim x", WINDOW.d)}`;

// ---- checks ---------------------------------------------------------------------------------------------
export function checks(): Check[] {
  const turned = (wing: typeof F | typeof W, pts: readonly Pt[]) => ({ pts: pts.map((q) => wing.rot(q, wing.STRAIGHT_DEG)) });
  const eye = ([x, z]: Pt, r: number) => ({ pts: Array.from({ length: 16 }, (_, i): Pt => [x + r * Math.cos((i * Math.PI) / 8), z + r * Math.sin((i * Math.PI) / 8)]) });
  const end = { pts: W.ENDPLATE }, rearWindow = [end, POD], frontWindow = [S.endplate];
  // With the wheel off, the brake drum and the fence hide the back of the gearbox. The diffuser hides its belly.
  const intake = [Math.min(...S.airbox.pts.map((q) => q[1])), Math.max(...S.airbox.pts.map((q) => q[1]))];
  const around = eye([XR, WHEEL_Z.rear], DRUM_R), hidden = [around, FENCE, WALL];
  return [
    ...Object.entries(P.PARTS).filter(([name]) => name !== "duct").map(([name, s]) => shown(`engine window: ${name}`, s, [WINDOW], hidden)),
    // The duct starts ahead of the window on purpose: the window's edge is the rim of the intake.
    shown("engine window: air duct", { pts: P.DUCT.pts.map(([x, z]): Pt => [Math.max(x, 1904), z]) }, [WINDOW]),
    { name: "air duct is as tall as the intake", ok: [P.MOUTH.z - P.MOUTH.half - intake[0], intake[1] - P.MOUTH.z - P.MOUTH.half].every((v) => v >= 0 && v <= 6), detail: intake.map(Math.round).join(" to ") },
    shown("front window: main plane", { pts: F.MAIN }, frontWindow), shown("front window: actuator", { pts: frontActuator.flatMap((s) => s.pts) }, frontWindow),
    shown("rear window: main plane", { pts: W.MAIN }, rearWindow), shown("rear window: actuator", { pts: rearActuator.flatMap((s) => s.pts) }, rearWindow),
    ...([["front", F, frontWindow, 7], ["rear", W, rearWindow, 8]] as const).flatMap(([name, wing, win, r]) => [["flap 1", { pts: wing.FLAP1 }], ["flap 2", { pts: wing.FLAP2 }], ["lever", eye(wing.ROD1, r)]].flatMap(([part, s]) => [
      shown(`${name} window, corner mode: ${part}`, s as { pts: Pt[] }, win), shown(`${name} window, straight mode: ${part}`, turned(wing, (s as { pts: Pt[] }).pts), win)])),
    ...([["front", frontActuator, F.ROD0], ["rear", rearActuator, ROD0]] as const).flatMap(([name, a, rod0]) => [touch(`${name} actuator cylinder and head`, a[1], a[2]), touch(`${name} actuator head and eye`, a[2], a[3]), joins(`${name} push rod and actuator`, eye(rod0, 4), a[3])]),
    on("front lever stands on its flap", frontLever.feet, { pts: F.FLAP1 }), on("rear lever stands on its flap", rearLever.feet, { pts: W.FLAP1 }),
    touch("rear actuator and its foot", rearActuator[1], rearFoot), touch("rear actuator's foot and the neck", rearFoot, { pts: W.NECK }), joins("rear neck and main plane", { pts: W.NECK }, { pts: W.MAIN }), joins("rear pylon and main plane", { pts: W.PYLON }, { pts: W.MAIN }),
    clear("rear flap 1 in straight mode and the pod", turned(W, W.FLAP1), POD, 8), clear("rear lever in straight mode and the pod", turned(W, eye(ROD1, 8).pts), POD, 8),
    joins("rear neck and pod", { pts: W.NECK }, POD),
    straight("windows: edges are level or clearly sloped", { engine: WINDOW }),
  ];
}

export const defs = `<clipPath id="cEngine"><path d="${WINDOW.d}"/></clipPath><clipPath id="cFront"><path d="${S.endplate.d}"/></clipPath><clipPath id="cRear"><path transform="translate(3400 0)" d="${path(W.ENDPLATE)}"/><path d="${smooth(S.wingPod.pts)}"/></clipPath>
<pattern id="hatch" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="13" height="13" fill="#15489c"/><path d="M0 0V13" stroke="#fff" stroke-width="2.4" opacity=".8"/></pattern>
<pattern id="grid" width="46" height="46" patternUnits="userSpaceOnUse"><path d="M0 0H46M0 0V46" stroke="#fff" stroke-width="1.6" opacity=".16" fill="none"/></pattern>`;
export const css = `.car{--x:0}.car.see{--x:1}.x{opacity:var(--x);transition:opacity .3s}.sheet{fill:#15489c}.blue .noseline{fill:none;stroke:#fff;stroke-width:.9;opacity:.6}.blue .bl,.blue .bl path{fill:#15489c;stroke:#fff;stroke-width:1;stroke-opacity:.75}.blue .blline{fill:none;stroke:#fff;stroke-width:1;stroke-opacity:.75}.blue .cutaway{fill:url(#hatch);stroke:#fff;stroke-width:1.3}.blue .mv{fill:#ffd24a;stroke:#fff;stroke-width:1.1}.blue .mvline{fill:none;stroke:#fff;stroke-width:1.1}.blue .bare{stroke:none}.blue .rod{stroke:#fff;stroke-width:2.2;stroke-linecap:round}.blue .pin{fill:#15489c;stroke:#fff;stroke-width:1.1}.blue .strong{stroke-width:1.6;stroke-opacity:1}.blue .cell{fill:#fff;fill-opacity:.2;stroke:#fff;stroke-width:.9;stroke-opacity:.85}.blue .motor{fill:#15489c;stroke:#fff;stroke-width:1.6}.blue .coil{fill:none;stroke:#fff;stroke-width:3;opacity:.55}.blue .pipe{fill:#2358b0;stroke:#fff;stroke-width:1}.blue .thin2{fill:none;stroke:#fff;stroke-width:.9;opacity:.6}.blue .ghost{fill:none;stroke:#fff;stroke-width:.9;stroke-dasharray:5 4;opacity:.5}.blue .thin{fill:none;stroke:#fff;stroke-width:.7;opacity:.5}.near path{fill:none;stroke:#fff;stroke-width:.9;stroke-dasharray:5 4;opacity:.6}.rim{fill:none;stroke:#fff;stroke-width:1.8}.rim2{fill:none;stroke:#fff;stroke-width:3.4}`;
