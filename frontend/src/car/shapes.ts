// Main shapes of a generic 2026 F1 car, side [x, z] and top [x, y], in millimetres.
// X runs back from the front axle. Built from the FIA limits in ruleBoxes.ts, curves
// studied from several real cars. Nothing is traced. `npm test` runs the checks.
import type { Check, Pt, Shape } from "./types.ts";
import * as B from "./ruleBoxes.ts";
import * as RW from "./rearWing.ts";
const { XR } = B, r = (x: number) => XR + x;
/** Front face of the tail, where the gearbox ends. */
export const TAIL_FACE = { x: 3440 };

/** Smooth closed or open curve through points. [x, z, 1] keeps a sharp corner. */
export function curve(pts: readonly Pt[], closed = true): Shape {
  const n = pts.length, seg = closed ? n : n - 1, g = (i: number) => pts[(i + n) % n], f = (v: number) => +v.toFixed(1);
  const sub = (a: Pt, b: Pt) => [a[0] - b[0], a[1] - b[1]], len = (v: Pt) => Math.hypot(...v) || 1;
  const tan = (i: number, d: number) => {
    const end = !closed && (i === 0 || i === n - 1);
    if (g(i)[2] || end) { const v = d > 0 ? sub(g(i + 1), g(i)) : sub(g(i), g(i - 1)); return v.map((c) => c / len(v)); }
    const a = sub(g(i), g(i - 1)), b = sub(g(i + 1), g(i)), la = len(a), lb = len(b);
    const v = [(a[0] / la) * lb + (b[0] / lb) * la, (a[1] / la) * lb + (b[1] / lb) * la];
    return v.map((c) => c / len(v));
  };
  let d = `M${f(pts[0][0])} ${f(-pts[0][1])}`; const out: Pt[] = [], edges: [Pt, Pt][] = [];
  const sharp = (i: number) => g(i)[2] || (!closed && (i === 0 || i === n - 1));
  for (let i = 0; i < seg; i++) {
    const p = g(i), q = g(i + 1);
    if (sharp(i) && sharp((i + 1) % n)) edges.push([p, q]);
    const l = len(sub(q, p)) / 3, t0 = tan(i, 1), t1 = tan((i + 1) % (closed ? n : 1e9), -1);
    const a = [p[0] + t0[0] * l, p[1] + t0[1] * l], b = [q[0] - t1[0] * l, q[1] - t1[1] * l];
    d += `C${f(a[0])} ${f(-a[1])} ${f(b[0])} ${f(-b[1])} ${f(q[0])} ${f(-q[1])}`;
    for (let k = 0; k < 16; k++) { const t = k / 16, u = 1 - t; out.push([0, 1].map((j) => u ** 3 * p[j] + 3 * u * u * t * a[j] + 3 * u * t * t * b[j] + t ** 3 * q[j])); }
  }
  if (!closed) out.push(pts[n - 1].slice(0, 2));
  return { d: d + (closed ? "Z" : ""), pts: out, edges };
}
/** Mirror a half outline (y >= 0, front to back) into a full one. */
export const both = (half: readonly Pt[]) => curve([...half, ...half.slice().reverse().filter((p) => p[1] > 0.01).map(([x, y, c]) => [x, -y, c])]);
/** A tube of changing thickness along a line of [x, z, half thickness]. */
export function tube(line: readonly Pt[]) {
  const a: Pt[] = [], b: Pt[] = [];
  line.forEach(([x, z, h], i) => {
    const p = line[Math.max(0, i - 1)], q = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l;
    const e = i === 0 || i === line.length - 1 ? 1 : 0;
    a.push([x + nx * h, z + nz * h, e]); b.unshift([x - nx * h, z - nz * h, e]);
  });
  return curve([...a, ...b]);
}
const move = (pts: readonly Pt[]): Pt[] => pts.map(([x, z]) => [r(x), z]);

// ---- side view ----------------------------------------------------------------
export const S = {
  // nose, chassis and cockpit side, back to the engine
  body: curve([[-1226, 182], [-1206, 208], [-1168, 224], [-1000, 285], [-700, 393], [-400, 482], [-100, 549], [200, 596], [500, 626], [800, 640], [1080, 642], [1400, 641], [1529, 642, 1], [1556, 656], [1610, 690], [1730, 744], [1880, 764, 1], [1945, 764, 1], [1945, 75, 1], [1080, 75, 1], [1005, 204], [760, 212], [420, 224], [60, 231], [-200, 218], [-560, 184], [-900, 152], [-1110, 139], [-1200, 152]]),
  bodyCrease: curve([[-1160, 190], [-700, 305], [-200, 432], [300, 500], [800, 522], [1120, 520]], false),
  cover: curve([[1884, 786], [1885, 850], [1892, 908], [1906, 948], [1930, 968, 1], [2100, 968, 1], [2260, 957], [2480, 908], [2740, 826], [2990, 720], [3200, 634], [3349, 586, 1], [3349, 49.5, 1], [1955, 49.5, 1], [1955, 75, 1], [1930, 75, 1], [1930, 640, 1]]),
  fin: curve([[2100, 968, 1], [2250, 968], [2400, 961], [2700, 909], [2925, 868], [3190, 829], [3251, 819, 1], [3327, 574, 1], [3180, 560, 1], [2500, 700, 1]]),
  airbox: curve([[1886, 806, 1], [1888, 860], [1895, 908], [1908, 942, 1], [1919, 918], [1923, 880], [1919, 838], [1906, 808, 1]]),
  airboxLip: curve([[1932, 966], [1944, 930], [1949, 880], [1945, 826], [1932, 790]], false),
  // the small cooling duct beside the roll hoop, on most 2026 cars
  earInlet: curve([[1984, 836], [2010, 838], [2046, 818], [2072, 792], [2062, 780], [2006, 778], [1982, 784], [1976, 808]]),
  camera: curve([[1990, 1022], [2004, 1038], [2040, 1044], [2084, 1034], [2104, 1018], [2080, 1006], [2010, 1006]]),
  camStem: curve([[2022, 1010, 1], [2068, 1010, 1], [2084, 962, 1], [2012, 962, 1]]),
  headrest: curve([[1776, 700, 1], [1800, 772], [1846, 806], [1900, 826, 1], [1940, 826, 1], [1940, 640, 1], [1776, 640, 1]]),
  helmet: curve([[1526, 706], [1534, 752], [1566, 792], [1622, 813], [1688, 817], [1746, 799], [1783, 757], [1791, 702], [1770, 640], [1700, 612], [1580, 622]]),
  visor: curve([[1526, 700, 1], [1531, 744], [1550, 772, 1], [1600, 770], [1662, 752, 1], [1674, 722], [1664, 692, 1], [1590, 690]]),
  // pillar and near rail are one outline: up the pillar, along the rail, back underneath
  halo: curve([[850, 606, 1], [912, 676], [994, 764], [1064, 830], [1120, 868], [1180, 887], [1250, 890], [1340, 882], [1480, 861], [1640, 830], [1770, 799], [1888, 762, 1], [1872, 700, 1], [1765, 737], [1640, 770], [1480, 804], [1340, 826], [1250, 832], [1176, 820], [1112, 778], [1050, 714], [1000, 654], [968, 606, 1]]),
  // sidepod: inlet at the front, undercut below, ramp down to the floor at the back
  pod: curve([[1098, 591], [1124, 596], [1240, 597], [1400, 595], [1580, 586], [1800, 565], [2050, 524], [2320, 455], [2580, 365], [2820, 260], [3000, 168], [3090, 92, 1], [2700, 78], [2250, 80], [1960, 96], [1740, 140], [1560, 214], [1400, 312], [1270, 384], [1150, 418], [1050, 426], [1008, 438], [1002, 456], [1022, 468], [1090, 474], [1160, 490], [1206, 518], [1214, 546], [1190, 567], [1140, 574], [1100, 575], [1086, 583]]),
  podTop: curve([[1098, 591], [1124, 596], [1240, 597], [1400, 595], [1580, 586], [1800, 565], [2050, 524], [2320, 455], [2580, 365], [2820, 260], [3000, 168], [3090, 92, 1]], false),
  podLow: curve([[2700, 78], [2250, 80], [1960, 96], [1740, 140], [1560, 214], [1400, 312], [1270, 384], [1150, 418], [1050, 426], [1008, 438], [1002, 456], [1022, 468], [1090, 474], [1160, 490], [1206, 518], [1214, 546], [1190, 567], [1140, 574], [1100, 575], [1084, 583], [1098, 591]], false),
  podShoulder: curve([[1190, 560], [1450, 548], [1750, 512], [2050, 448], [2350, 362], [2650, 250], [2900, 150]], false),
  inlet: curve([[1012, 462, 1], [1040, 520], [1094, 586, 1], [1200, 584], [1222, 546], [1206, 506], [1120, 470, 1]]),
  undercut: curve([[940, 470, 1], [1180, 480, 1], [1700, 300, 1], [2300, 200, 1], [2300, 74, 1], [940, 74, 1]]),
  mirror: curve([[1052, 680], [1070, 702], [1120, 716], [1180, 719], [1224, 718, 1], [1228, 652, 1], [1180, 645], [1110, 648], [1066, 662]]),
  mirrorStay: curve([[1104, 656, 1], [1132, 656, 1], [1142, 592, 1], [1108, 592, 1]]),
  splitter: curve([[440, 12, 1], [470, 30, 1], [1110, 62, 1], [1110, 0, 1], [470, 0, 1]]),
  keel: curve([[640, 216, 1], [1100, 200, 1], [1100, 40, 1], [720, 40, 1], [680, 120]]),
  underfloor: curve([[1080, 52, 1], [3050, 52, 1], [2950, 2, 1], [470, 2, 1]]),
  floorEdge: curve([[1102, 52, 1], [1112, 74, 1], [3058, 74, 1], [3064, 52, 1]]),
  floorBoard: curve([[668, 92], [666, 250, 1], [672, 338], [694, 358], [860, 360], [1040, 342], [1180, 268], [1316, 184], [1334, 160], [1338, 78, 1], [690, 78, 1]]),
  frontWing: curve([[-1248, 94], [-1234, 106], [-1100, 130], [-900, 165, 1], [-900, 104, 1], [-1100, 84], [-1236, 83]]),
  pylon: curve([[-1120, 150, 1], [-1010, 170, 1], [-980, 110, 1], [-1090, 104, 1]]),
  endplate: curve([[-1010, 84, 1], [-1026, 150], [-1012, 214], [-940, 276], [-820, 334], [-700, 360], [-590, 368], [-476, 360, 1], [-462, 290], [-432, 190], [-376, 84, 1]]),
  diveplane: curve([[-850, 246], [-790, 300], [-690, 322], [-566, 318, 1], [-556, 286, 1], [-680, 284], [-770, 250], [-800, 216]]),
  footplate: curve([[-1004, 84, 1], [-960, 118], [-700, 128], [-396, 112, 1], [-374, 77, 1], [-980, 77, 1]]),
  tail: curve([[TAIL_FACE.x, 478, 1], [3600, 470], [3740, 428], [3856, 376], [3960, 362], [4118, 360, 1], [4118, 206, 1], [3900, 194], [3640, 172], [TAIL_FACE.x, 150, 1]]),
  exhaust: curve([[3300, 502, 1], [3790, 502, 1], [3798, 446], [3790, 390, 1], [3300, 390, 1]]),
  // the gearbox end, between the engine cover and the tail. The rear tyre hides it
  gearboxEnd: curve([[3300, 480, 1], [3450, 470, 1], [3450, 160, 1], [3300, 130, 1]]),
  rearPylon: { pts: move(RW.PYLON) },
  rearEndplate: { pts: move(RW.ENDPLATE) },
  coverEdge: curve([[1884, 764, 1], [1884, 800], [1885, 850], [1892, 908], [1906, 948], [1930, 968, 1], [2100, 968, 1], [2260, 957], [2480, 908], [2740, 826], [2990, 720], [3200, 634], [3349, 586]], false),
  // the pod on top of the rear wing, with the flap actuator inside. Its belly and tail sit just behind the endplate's top edge
  wingPod: { pts: move([[195, 894], [204, 913], [234, 929], [284, 935], [338, 927], [390, 906], [424, 884], [446, 869], [424, 864], [390, 862], [338, 865], [284, 860], [232, 864], [204, 876]]) },
};
// ---- top view (half outlines mirrored) ------------------------------------------
export const T = {
  floor: both([[440, 0], [446, 46], [560, 84], [850, 178], [1104, 268, 1], [1104, 736, 1], [1126, 764, 1], [1260, 760], [1900, 742], [2700, 712], [3040, 698, 1], [3062, 680, 1], [3062, 399, 1], [3110, 388], [3230, 363], [3694, 362, 1], [3694, 0]]),
  body: both([[-1226, 0], [-1220, 52], [-1186, 98], [-1120, 112], [-700, 124], [-150, 148], [200, 172], [550, 202], [865, 240], [1005, 256], [1200, 290], [1480, 332], [1700, 340], [1900, 300], [2100, 226], [2300, 160], [2400, 0, 1]]),
  pods: both([[1006, 0, 1], [1010, 288, 1], [1046, 410], [1104, 520], [1160, 596], [1230, 640], [1350, 658], [1600, 658], [1880, 634], [2150, 572], [2400, 482], [2650, 388], [2900, 308], [3120, 266], [3346, 240, 1], [3346, 0, 1]]),
  podInlet: curve([[1028, 260, 1], [1030, 300], [1064, 406], [1120, 508], [1170, 572], [1212, 596], [1226, 580], [1206, 516], [1166, 424], [1124, 320], [1118, 260, 1]]),
  podCrease: curve([[1196, 600], [1500, 606], [1850, 572], [2150, 486], [2450, 366], [2800, 250], [3300, 160]], false),
  cover: both([[1886, 0], [1890, 100], [1920, 148], [2040, 178], [2250, 190], [2600, 172], [2950, 132], [3342, 96, 1], [3342, 0, 1]]),
  spine: both([[1930, 0], [1950, 56], [2060, 64], [2400, 34], [2700, 13], [3240, 10, 1], [3240, 0]]),
  airbox: curve([[1887, 0], [1896, -76], [1918, -112, 1], [1940, -60], [1946, 0], [1940, 60], [1918, 112, 1], [1896, 76]]),
  cockpit: both([[1182, 0], [1192, 84], [1244, 178], [1400, 232], [1640, 236], [1800, 212], [1862, 130], [1870, 0]]),
  headrest: ((o: Pt[], n: Pt[]) => curve([...o, ...o.slice(0, -1).reverse().map(([x, y, c]) => [x, -y, c]), ...n.map(([x, y, c]) => [x, -y, c]), ...n.slice(0, -1).reverse()]))(
    [[1500, 234, 1], [1640, 236], [1800, 212], [1858, 130], [1870, 0]], [[1500, 178, 1], [1640, 172], [1740, 150], [1800, 90], [1812, 0]]),
  helmet: both([[1524, 0], [1534, 58], [1580, 104], [1650, 120], [1720, 110], [1774, 66], [1791, 0]]),
  haloBar: tube([[866, 0, 17], [960, 0, 19], [1080, 0, 24], [1150, 0, 36], [1180, 0, 52]]),
  halo: tube([[1936, 218, 12], [1880, 254, 24], [1790, 279, 29], [1660, 290, 29], [1480, 278, 28], [1320, 232, 28], [1214, 150, 29], [1176, 60, 30], [1170, 0, 30], [1176, -60, 30], [1214, -150, 29], [1320, -232, 28], [1480, -278, 28], [1660, -290, 29], [1790, -279, 29], [1880, -254, 24], [1936, -218, 12]]),
  wheel: both([[1262, 0], [1262, 100], [1272, 140], [1300, 140], [1306, 100], [1300, 0]]),
  camera: tube([[2036, -98, 15], [2036, -60, 24], [2036, 0, 28], [2036, 60, 24], [2036, 98, 15]]),
  mirror: curve([[1062, 484, 1], [1076, 474, 1], [1142, 474, 1], [1152, 486, 1], [1220, 664, 1], [1214, 677, 1], [1150, 677, 1], [1134, 660, 1]]),
  board: curve([[654, 804, 1], [656, 886, 1], [822, 887, 1], [1346, 748, 1], [1346, 714, 1], [1060, 757], [752, 803]]),
  frontWing: both([[-1246, 0], [-1244, 90], [-1170, 290], [-1080, 520], [-1034, 640], [-1030, 674, 1], [-748, 674, 1], [-780, 540], [-856, 340], [-946, 130], [-970, 0]]),
  footplate: curve([[-1034, 640, 1], [-996, 730], [-948, 860], [-926, 898, 1], [-372, 898, 1], [-384, 800], [-398, 700], [-404, 640, 1]]),
  endplate: curve([[-1030, 655, 1], [-480, 661, 1], [-440, 677, 1], [-1026, 671, 1]]),
  diveplane: curve([[-860, 676, 1], [-800, 780], [-700, 850], [-566, 872, 1], [-556, 676, 1]]),
  tail: both([[3330, 0, 1], [3330, 122, 1], [3440, 124], [3640, 110], [3900, 84], [4112, 58, 1], [4118, 0, 1]]),
  rearWing: both([[3572, 0], [3572, 535, 1], [3836, 535, 1], [3836, 0]]),
  // the endplate leans inwards towards the floor, so its lower part shows behind the wing
  rearEndplateFoot: curve([[3840, 538, 1], [4146, 538, 1], [4146, 516], [4126, 468], [4088, 412], [4044, 362], [3990, 350, 1], [3840, 350, 1]]),
  rearEndplate: curve([[3552, 560, 1], [3570, 538, 1], [4146, 538, 1], [4146, 574, 1], [3570, 574, 1]]),
};
/** The moving flaps from above. Front: one half. They lie on top of the part ahead of them. */
export const FLAPS_TOP = {
  front: [
    curve([[-1000, 46, 1], [-980, 130], [-890, 340], [-815, 540], [-792, 654, 1], [-628, 654, 1], [-646, 500], [-716, 310], [-832, 110], [-852, 46, 1]]),
    curve([[-858, 46, 1], [-836, 110], [-720, 310], [-650, 500], [-634, 654, 1], [-498, 654, 1], [-498, 560], [-500, 440], [-562, 322], [-704, 80], [-726, 46, 1]]),
  ],
  rear: [[3823, 3942], [3927, 4022]].map(([a, b]) => both([[a, 0], [a, 530, 1], [b, 530, 1], [b, 0]])),
};

// ---- checks --------------------------------------------------------------------
export function checks(): Check[] {
  const rows: Check[] = [], half = (p: readonly Pt[]): Pt[] => p.map(([x, y]) => [x, Math.abs(y)]);
  const stay = (name: string, shape: { pts: Pt[] }, boxes: Pt[][]) => {
    const bad = shape.pts.filter((p) => !boxes.some((b) => RW.inside(b, p, 1)));
    rows.push({ name: `${name} inside the limit`, ok: !bad.length, detail: bad.slice(0, 4).map((p) => p.map(Math.round).join(",")).join(" | ") });
  };
  const cover = (name: string, shapes: Shape[], min: Pt[]) => {
    const bad = min.filter((p) => !shapes.some((s) => RW.inside(s.pts, p, 1)));
    rows.push({ name: `${name} covers the minimum`, ok: !bad.length, detail: bad.map((p) => p.map(Math.round).join(",")).join(" | ") });
  };
  const D = B.SIDE, U = B.TOP, flip = (s: Shape) => ({ pts: half(s.pts) });
  stay("side: nose and chassis", S.body, [D.body]);
  stay("side: engine cover", S.cover, [D.engineCover, D.body, D.fin]);
  stay("side: fin", S.fin, [D.fin, D.engineCover]);
  stay("side: sidepod", S.pod, [D.sidepod]);
  stay("side: mirror", S.mirror, [D.mirror]);
  stay("side: floor board", S.floorBoard, [D.floorBoard]);
  stay("side: floor edge", S.floorEdge, [D.floorEdge]);
  stay("side: front wing", S.frontWing, [D.frontWing]);
  stay("side: front endplate", S.endplate, [D.frontEndplate]);
  stay("side: front footplate", S.footplate, [D.frontEndplate]);
  stay("side: tail", S.tail, [D.tail]);
  stay("side: gearbox end", S.gearboxEnd, [D.tail]);
  cover("side: engine cover", [S.cover, S.fin], B.SIDE_MIN.engineCover);
  cover("side: front endplate", [S.endplate, S.footplate], B.SIDE_MIN.frontEndplate);
  cover("side: floor board", [S.floorBoard], B.SIDE_MIN.floorBoard);
  stay("top: nose and chassis", flip(T.body), [U.body, U.sidepodAndEngineCover]);
  stay("top: sidepods", flip(T.pods), [U.sidepodAndEngineCover, U.body]);
  stay("top: floor", flip(T.floor), [U.floor]);
  stay("top: floor board", T.board, [U.floorBoard]);
  stay("top: mirror", T.mirror, [U.mirror]);
  stay("top: front wing", flip(T.frontWing), [U.frontWing]);
  stay("top: front footplate", T.footplate, [U.frontFootplate]);
  stay("top: front endplate", T.endplate, [U.frontEndplate]);
  stay("top: tail", flip(T.tail), [U.tail]);
  stay("top: rear wing", flip(T.rearWing), [U.rearWing]);
  stay("top: rear endplate", T.rearEndplate, [U.rearEndplate]);
  stay("top: lower rear endplate", T.rearEndplateFoot, [U.rearEndplate]);
  stay("top: front flaps", { pts: FLAPS_TOP.front.flatMap((s) => s.pts) }, [U.frontWing]);
  stay("top: rear flaps", { pts: FLAPS_TOP.rear.flatMap((s) => half(s.pts)) }, [U.rearWing]);
  cover("top: nose", [T.body], B.TOP_MIN.nose);
  cover("top: chassis", [T.body], B.TOP_MIN.chassis);
  cover("top: floor", [T.floor], B.TOP_MIN.floor);
  cover("top: front endplate", [T.footplate], B.TOP_MIN.frontEndplate);
  const tall = S.helmet.pts.filter(([x, z]) => z > B.helmetMaxZ(x));
  rows.push({ name: "helmet below the roll hoop line", ok: !tall.length, detail: tall.map((p) => p.map(Math.round)).join(" | ") });
  const back = Math.max(...S.helmet.pts.map((p) => p[0]));
  rows.push({ name: "helmet back edge in its range", ok: back >= B.HELMET_REAR[0] && back <= B.HELMET_REAR[1], detail: back.toFixed(0) });
  rows.push({ name: "halo starts at its fixing point", ok: RW.inside(S.halo.pts, B.HALO_FRONT, 2), detail: B.HALO_FRONT.join(",") });
  rows.push({ name: "roll hoop reaches its required height", ok: RW.inside(S.cover.pts, B.ROLL_TOP, 2), detail: B.ROLL_TOP.join(",") });
  return [...rows, ...RW.checks().map((x) => ({ ...x, name: `rear wing: ${x.name}` }))];
}
