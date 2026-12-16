// The rear corner, side [x, z] and top [x, y]: diffuser, brake duct and floor slots.
// Limits: FIA 2026 Technical Regulations, Section C, Issue 21 (19 Oct 2026). Where the rules give
// no shape (brake duct, floor winglet) it's judged from photos of several real cars.
import type { Check, Pt, Shape } from "./types.ts";
import { curve, tube } from "./shapes.ts";
import { SIDE, SIDE_MIN, WHEEL_Z, XR } from "./ruleBoxes.ts";
import { inside } from "./rearWing.ts";

const r = (x: number) => XR + x;

// ---- diffuser, side --------------------------------------------------------------------
/** The outer wall: the floor sweeps up into it just ahead of the tyre. */
export const WALL = curve([[2930, 74, 1], [2984, 92], [3030, 134], [3062, 166], [3120, 180], [3300, 201], [3500, 224], [3700, 247], [3744, 249, 1], [3748, 236, 1], [3738, 150], [3716, 100, 1], [3640, 78], [3540, 54], [3455, 38, 1], [3092, 37, 1], [3066, 52, 1], [2930, 52, 1]]);
/** The "mouse hole": an opening in that wall that lets air into the diffuser, seen on most cars. */
export const MOUSE_HOLE = curve([[3112, 66, 1], [3102, 108], [3122, 146], [3172, 158], [3228, 156], [3246, 128], [3236, 66, 1]]);
/** The middle of the floor, rising behind the plank under the gearbox. */
export const BOAT_TAIL = curve([[2900, 50, 1], [2900, 2, 1], [3060, 2], [3230, 20], [3420, 72], [3600, 138], [3700, 182, 1], [3700, 246, 1], [3300, 190, 1], [3060, 74, 1]]);
/** The floor winglet beside the diffuser. Its limits are only in an FIA CAD file. */
export const WINGLET = curve([[3606, 148], [3604, 196], [3634, 224], [3700, 236], [3776, 246, 1], [3784, 222], [3782, 150], [3764, 74, 1], [3716, 70], [3650, 98]]);
export const WINGLET_SLATS = [0, 1].map((i) => curve([[3628 + i * 8, 190 - i * 46], [3690, 184 - i * 46], [3774 - i * 4, 204 - i * 46]], false));

// ---- brake duct --------------------------------------------------------------------------
/** Seen from above: [distance behind the axle, distance from the tyre's inner face]. */
export const DUCT_TOP = {
  drum: [[-206, 6, 1], [-200, -14], [-150, -24], [150, -24], [200, -14], [206, 6, 1]],
  body: [[-214, -28, 1], [-222, -66], [-204, -112], [-158, -116], [-60, -84], [40, -70], [130, -84], [206, -108], [236, -104, 1], [246, -30, 1], [0, -22, 1]],
  inlet: [[-208, -34, 1], [-216, -66], [-203, -105, 1], [-180, -105, 1], [-196, -66], [-190, -34, 1]],
  outlet: [[200, -40, 1], [206, -96, 1], [236, -98, 1], [242, -38, 1]],
  fence: [[-334, -10, 1], [-326, -22, 1], [-240, -34], [-120, -30], [60, -26], [250, -24, 1], [250, -16, 1], [60, -17], [-120, -20], [-240, -23]],
} satisfies Record<string, Pt[]>;
const around = (radius: number, deg: number): Pt => [r(radius * Math.cos((deg * Math.PI) / 180)), WHEEL_Z.rear + radius * Math.sin((deg * Math.PI) / 180)];
/** The tall curved fence just inside the tyre, seen from the side. The tyre hides it. */
export const FENCE = curve([[...around(210, 88), 1], ...[96, 106].map((d, i) => around(292 + i * 28, d)), ...[122, 140, 160, 180, 200, 214].map((d) => around(328, d)), [...around(318, 224), 1], [...around(210, 232), 1], ...[200, 160, 120].map((d) => around(200, d))]);

// ---- floor corner slots, top ----------------------------------------------------------------
/** Where slots may be cut into the floor ahead of the rear tyre (RV-FLOOR-CORNER). */
export const CORNER_ZONE: Pt[] = [[r(-825), 717], [r(-825), 625], [r(-495), 580], [r(-495), 510], [r(-335), 420], [r(-335), 700]];
export const CORNER_SLOTS: Shape[] = [0, 1, 2].map((i) => {
  const x = 2636 + i * 122, y = -i * 3;
  return tube([[x, 700 + y, 5], [x + 5, 672 + y, 8], [x + 34, 640 + y, 10], [x + 92, 620 + y, 9], [x + 152, 612 + y, 4]]);
});

// ---- checks -----------------------------------------------------------------------------------
export function checks(): Check[] {
  const within = (name: string, pts: readonly Pt[], box: readonly Pt[]): Check => {
    const bad = pts.filter((p) => !inside(box, p, 1));
    return { name, ok: !bad.length, detail: bad.slice(0, 3).map((p) => p.slice(0, 2).map(Math.round).join(",")).join(" | ") };
  };
  const size = (pts: readonly Pt[], k: number) => Math.max(...pts.map((p) => p[k])) - Math.min(...pts.map((p) => p[k]));
  const uncovered = SIDE_MIN.diffuserWall.filter((p) => !inside(WALL.pts, p, 1));
  // Slots split the floor corner into sections: at most 3 across the car and 4 along it (C3.5.10).
  const crossing = (k: number) => Math.max(...CORNER_SLOTS.flatMap((s) => s.pts).map((p) => CORNER_SLOTS.filter((s) => p[k] >= Math.min(...s.pts.map((q) => q[k])) && p[k] <= Math.max(...s.pts.map((q) => q[k]))).length));
  return [
    within("diffuser wall inside the limit", WALL.pts, SIDE.diffuserWall),
    { name: "diffuser wall covers the minimum", ok: !uncovered.length, detail: uncovered.map((p) => p.join(",")).join(" | ") },
    within("middle of the floor inside the limit", BOAT_TAIL.pts, SIDE.boatTail),
    { name: "brake inlet fits its 50 x 100 mm box", ok: size(DUCT_TOP.inlet, 0) <= 50 && size(DUCT_TOP.inlet, 1) <= 100, detail: "" },
    { name: "brake outlet is behind 100 mm, in 150 x 100 mm", ok: Math.min(...DUCT_TOP.outlet.map((p) => p[0])) > 100 && size(DUCT_TOP.outlet, 0) <= 150 && size(DUCT_TOP.outlet, 1) <= 100, detail: "" },
    within("floor corner slots in their zone", CORNER_SLOTS.flatMap((s) => s.pts), CORNER_ZONE),
    { name: "floor corner slots leave few enough sections", ok: crossing(0) <= 2 && crossing(1) <= 3, detail: `${crossing(0)} across, ${crossing(1)} along` },
  ];
}
