// Every check in one list: inside the FIA limits, and parts that fit together.
// `npm test` runs them (scripts/carRules.test.ts).
import type { Check } from "./types.ts";
import { WHEEL_RANGE, WHEEL_Z } from "./ruleBoxes.ts";
import { checks as shapeChecks } from "./shapes.ts";
import { boardSide, detailChecks, floorCorner, floorRise } from "./details.ts";
import { checks as frontWingChecks } from "./frontWing.ts";
import { checks as powerUnitChecks } from "./powerUnit.ts";
import { checks as coolingChecks } from "./cooling.ts";
import { checks as gearboxChecks } from "./gearbox.ts";
import { checks as suspensionChecks } from "./suspension.ts";
import { checks as rearCornerChecks } from "./rearCorner.ts";
import { checks as windowChecks } from "./windows.ts";
import { checks as wheelChecks } from "./wheels.ts";
import { S } from "./shapes.ts";
import { straight } from "./fit.ts";

const wheelHeights = (["front", "rear"] as const).map((axle): Check => ({
  name: `${axle} wheel centre height in its range`,
  ok: WHEEL_Z[axle] >= WHEEL_RANGE[axle][0] && WHEEL_Z[axle] <= WHEEL_RANGE[axle][1],
  detail: String(WHEEL_Z[axle]),
}));

/** On a light car a gap here shows as a dark strip: the chassis ends 1 mm above the floor edge, its lowest allowed point. */
const bodyMeetsFloor = (): Check => {
  const low = S.body.pts.filter(([x, z]) => x > 1070 && z < 100), gap = Math.min(...low.map((q) => q[1])) - Math.max(...S.floorEdge.pts.map((q) => q[1]));
  const back = Math.max(...low.map((q) => q[0])), cover = Math.min(...S.cover.pts.filter((q) => q[1] <= 75).map((q) => q[0]));
  return { name: "chassis, floor edge and engine cover leave no gap", ok: gap <= 1 && cover - back <= 0.5, detail: `${gap} mm above the floor, ends ${back}, cover starts ${cover}` };
};

export const allChecks = (): Check[] => [
  ...shapeChecks(),
  ...detailChecks(),
  ...frontWingChecks().map((c) => ({ ...c, name: `front wing: ${c.name}` })),
  ...powerUnitChecks().map((c) => ({ ...c, name: `power unit: ${c.name}` })),
  ...coolingChecks().map((c) => ({ ...c, name: `cooling: ${c.name}` })),
  ...gearboxChecks().map((c) => ({ ...c, name: `gearbox: ${c.name}` })),
  ...suspensionChecks().map((c) => ({ ...c, name: `suspension, ${c.name}` })),
  ...rearCornerChecks().map((c) => ({ ...c, name: `rear corner: ${c.name}` })),
  ...windowChecks(),
  ...wheelHeights,
  ...wheelChecks(),
  bodyMeetsFloor(),
  straight("side view: edges are level or clearly sloped", Object.fromEntries(Object.entries(S).flatMap(([name, s]) => ("edges" in s ? [[name, s]] : [])))),
  straight("floor details: edges are level or clearly sloped", { ...Object.fromEntries(boardSide.map((b, i) => [`floor board ${i + 1}`, b])), floorRise, floorCorner }),
];
