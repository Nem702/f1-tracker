// Second layer on the main shapes: panel gaps, cooling slots, fasteners, wing elements,
// suspension, floor edges. Millimetres, same axes as shapes.ts. The blueprint windows are in windows.ts.
import type { Check, Pt, Shape } from "./types.ts";
import { FLAPS_TOP, S, T, curve, tube } from "./shapes.ts";
import { WHEEL_Z } from "./ruleBoxes.ts";
import { rounded, path, inside, ENDPLATE } from "./rearWing.ts";
import { box, plate, upright } from "./machined.ts";
import { armsSide, armsTop, shaftTop, DRUM_R } from "./suspension.ts";
import { WALL, MOUSE_HOLE, BOAT_TAIL, WINGLET, WINGLET_SLATS, FENCE, DUCT_TOP, CORNER_SLOTS } from "./rearCorner.ts";
const f = (v: number) => +v.toFixed(1), R = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const ln = (d: string, c = "ln") => `<path class="${c}" d="${d}"/>`;
const line = (pts: readonly Pt[], c = "ln") => ln(curve(pts, false).d, c);
/** A panel gap: a dark cut with a light lower edge. */
const gap = (pts: readonly Pt[]) => { const d = curve(pts, false).d; return ln(d, "cut") + ln(d, "ln"); };
const bolt = (x: number, z: number, r = 4) => `<g class="bt"><circle cx="${x}" cy="${-z}" r="${f(r * 0.7)}"/></g>`;
const bolts = (list: readonly Pt[], r?: number) => list.map(([x, z]) => bolt(x, z, r)).join("");
const shape = (cls: string, s: Shape) => `<path class="${cls}" d="${s.d}"/>`;
/** Bare carbon: a faint woven pattern over a part. Only in close-ups, on the whole car it would just be noise. */
const weave = (s: Shape) => shape("wv", s);
/** A light edge along a part's outline, inside it: the thickness of the carbon. `clip` is that part's clip path. */
const lip = (d: string, clip: string) => `<g clip-path="url(#${clip})"><path class="edgelip" d="${d}"/></g>`;
/** A round quarter-turn latch. Only in close-ups. */
const latch = (x: number, z: number) => `<g class="latch"><circle class="ln" cx="${x}" cy="${-z}" r="21"/><circle class="ln f" cx="${x}" cy="${-z}" r="16"/><path class="cut" d="M${x - 9} ${-z - 9}l18 18"/></g>`;
/** A closed panel gap with rounded corners, from x0 to x1 and z0 to z1. */
const hatch = (x0: number, x1: number, z0: number, z1: number, r: number) => { const d = box(x0, x1, z0, z1, r).d; return ln(d, "cut") + ln(d, "ln"); };
const at = (t: number, a: number, b: number) => a + (b - a) * t;

// ---- cooling slots: must sit in RV-BW-APERTURE (Art. 18) ----------------------------
export const APERTURE = { side: [[1400, 375], [2600, 375], [2600, 700], [1400, 700]], top: [[1400, 380], [2600, 80], [2600, 400], [1750, 600], [1400, 600]] };
export const slotsSide = Array.from({ length: 10 }, (_, i) => {
  const x = 2120 + i * 44, z = 690 - i * 10.5, h = 104 - i * 4;
  return curve([[x, z - h, 1], [x + 4, z - h * 0.55], [x + 24, z, 1], [x + 33, z - 1, 1], [x + 17, z - h * 0.55], [x + 12, z - h, 1]]);
});
export const slotsTop = Array.from({ length: 10 }, (_, i) => {
  const x = 1760 + i * 62, a = at(i / 9, 344, 196), b = at(i / 9, 500, 316);
  return curve([[x, a, 1], [x + 12, (a + b) / 2], [x + 44, b, 1], [x + 55, b - 3, 1], [x + 27, (a + b) / 2], [x + 14, a, 1]]);
});
// ---- nose cameras: RV-CAMERA-2 (Art. 29) ---------------------------------------------
export const camSide = curve([[-446, 384], [-424, 402], [-360, 408], [-290, 398], [-262, 382], [-300, 368], [-400, 366]]);
export const camTop = curve([[-444, 196], [-424, 212], [-360, 216], [-290, 208], [-264, 196], [-300, 184], [-420, 182]]);
// ---- floor board: up to three sections (C3.5.5) ---------------------------------------
export const boardSide = [
  curve([[668, 196, 1], [666, 252, 1], [672, 338], [694, 358], [860, 360], [1040, 342], [1180, 268], [1300, 196, 1]]),
  curve([[676, 138, 1], [690, 188, 1], [1306, 188, 1], [1332, 160, 1], [1334, 138, 1]]),
  curve([[686, 78, 1], [680, 108], [696, 130, 1], [1334, 130, 1], [1338, 78, 1]]),
];

// ---- floor: raised front part (Art. 4) and rear corner (Art. 10) ------------------------
export const floorRise = curve([[1112, 74, 1], [1116, 108], [1160, 118], [1340, 113], [1580, 92], [1775, 74, 1]]);
export const floorCorner = curve([[2580, 74, 1], [2596, 84, 1], [3055.3, 84, 1], [3058, 74, 1]]); // its end lines up with the floor edge

/** Slits cut through the floor edge, and the small stays that hold it up. */
export const edgeSlits = Array.from({ length: 8 }, (_, i) => { const x = 1330 + i * 148; return plate([[x, 57], [x + 8, 68], [x + 82, 68], [x + 74, 57]]); });
export const STAYS: [Pt, Pt][] = [[[1900, 74], [1884, 190]], [[2440, 74], [2406, 262]], [[2760, 74], [2742, 170]]];
/** The raised panel the cooling slots are cut into. */
export const slotPanel = curve([[2116, 700], [2160, 706], [2350, 664], [2540, 617], [2574, 592], [2562, 522], [2530, 511], [2340, 538], [2140, 571], [2110, 592], [2104, 650]]);
/** Vanes inside the sidepod's inlet: they split the air before it reaches the radiator. */
export const inletVanes = [curve([[1076, 470, 1], [1104, 520], [1150, 586, 1], [1160, 586, 1], [1114, 518], [1086, 470, 1]]), curve([[1120, 474, 1], [1146, 522], [1186, 584, 1], [1195, 584, 1], [1156, 520], [1130, 476, 1]])];

/** The light line along the nose. The front wing window carries it on, so it's one line. */
export const NOSE_LINE = curve([[-1150, 204], [-700, 322], [-200, 446], [300, 520], [700, 548], [1060, 552]], false);

/** Lines that run on inside the rear window: the tail's top edge and the crease in the endplate. The endplate trims the crease. */
export const TAIL_LINE = "M3650 -440C3740 -410 3800 -360 3840 -350L4100 -338";
export const CREASE = "M3887 -254C3920 -420 3960 -560 4152 -608M3905 -254C3938 -414 3980 -540 4152 -587";

const halo = [[980, 712, 26], [1260, 860, 29], [1480, 833, 29], [1690, 789, 31]];
const across = ([x, z, h]: Pt, [nx, nz]: Pt) => ln(`M${f(x - nx * h)} ${f(-(z - nz * h))}L${f(x + nx * h)} ${f(-(z + nz * h))}`);

export const side = {
  nose: gap([[-1082, 254], [-1096, 214], [-1094, 176], [-1084, 142]]) + gap([[-214, 523], [-226, 430], [-226, 320], [-212, 218]])
    + ln(NOSE_LINE.d) + line([[-190, 512], [200, 570], [600, 606], [1000, 616]])
    + gap([[456, 621], [458, 520], [470, 484], [520, 472], [700, 478], [760, 496], [772, 560], [770, 638]])
    + bolts([[-240, 500], [-244, 440], [-244, 370], [-238, 300], [-232, 246], [-196, 500], [-200, 440], [-198, 300], [478, 570], [488, 502], [600, 492], [720, 508], [744, 590]])
    + line([[860, 206], [870, 320], [900, 430], [960, 500], [1060, 530]]) + shape("carbon", camSide) + `<circle class="lens" cx="-428" cy="-385" r="9"/>`
    + shape("slit", curve([[-1206, 190, 1], [-1192, 197], [-1172, 200, 1], [-1176, 193, 1], [-1192, 189]]))
    + gap([[-560, 427], [-572, 360], [-572, 260], [-556, 190]]) + hatch(-160, 96, 300, 372, 14) + bolts([[-144, 316], [-144, 356], [80, 316], [80, 356], [-590, 392], [-596, 330], [-590, 240], [-530, 402], [-538, 330], [-532, 236]], 3.4)
    + line([[480, 596], [760, 612]]) + line([[1080, 560], [1076, 600], [1084, 636]]) + ln("M236 -598C236 -640 232 -660 206 -662H150", "wire") + ln("M1060 -624H1500C1560 -634 1640 -690 1760 -730L1876 -746")
    + bolts([[1330, 614], [1430, 614], [1540, 622], [1640, 672], [1760, 712]]),
  frontWing: weave(S.frontWing) + ln("M-1232 -96C-1180 -104 -1100 -118 -1000 -136") + ln("M-1100 -150L-1076 -106"),
  frontEndplate: lip(S.endplate.d, "cFront") + line([[-1004, 132], [-900, 138], [-600, 140], [-402, 132]]) + line([[-986, 206], [-930, 258], [-816, 314], [-700, 340], [-590, 348], [-492, 340]])
    + line([[-492, 340], [-480, 280], [-450, 190], [-404, 132]]) + line([[-860, 250], [-790, 284], [-690, 303], [-562, 302]]) + line([[-980, 100], [-700, 106], [-384, 96]])
    + ln("M-760 -214H-560M-760 -190H-548", "ln") + `<rect class="sensor" x="-640" y="-346" width="64" height="26" rx="8"/><circle class="lens" cx="-590" cy="-333" r="7"/>`
    + bolts([[-960, 168], [-900, 168], [-820, 166], [-740, 166], [-660, 166], [-560, 164], [-470, 160], [-512, 326], [-506, 280], [-490, 236]], 3.4),
  headrest: line([[1790, 720], [1812, 766], [1850, 792], [1900, 808]]),
  helmet: line([[1560, 786], [1630, 796], [1700, 790], [1766, 756]]) + line([[1676, 690], [1720, 720], [1784, 726]]) + ln("M1536 -714C1580 -726 1630 -726 1664 -716", "glint"),
  halo: across(halo[1], [-0.1, 1]) + across(halo[2], [0.16, 0.99]) + across(halo[3], [0.22, 0.97])
    + bolts([[1240, 851], [1500, 820], [1660, 787]], 3.4),
  haloPillar: line([[880, 644], [960, 732], [1040, 808], [1110, 854], [1180, 874], [1250, 878], [1340, 871], [1480, 850], [1640, 819], [1770, 787], [1866, 756]], "glint") + line([[934, 624], [1004, 706], [1070, 774], [1126, 816], [1190, 838], [1250, 844], [1340, 838], [1480, 816], [1640, 784], [1766, 750]]),
  cover: shape("raised", slotPanel) + gap([[2058, 966], [2080, 860], [2088, 740], [2086, 590]])
    + slotsSide.map((s) => shape("slit", s)).join("") + gap([[2740, 826], [2762, 720], [2768, 580], [2756, 330]])
    + bolts([[2040, 930], [2058, 840], [2064, 740], [2064, 640], [2110, 900], [2116, 800], [2260, 900], [2420, 856], [2600, 800], [2780, 740], [2920, 680], [3070, 620], [2740, 660], [2744, 520], [2790, 640], [2794, 500]])
    + slotsSide.map((s) => `<path class="sliplip" d="${s.d}" transform="translate(5 2)"/>`).join("")
    + gap([[2086, 590], [2240, 530], [2480, 466], [2757, 380]]) + bolts([[2160, 534], [2300, 492], [2440, 454], [2580, 414], [2700, 376]])
    + latch(2330, 800)
    + gap([[2884, 875], [2891, 820], [2896, 755]]) + bolts([[2950, 840], [3040, 824], [3130, 811], [3214, 798], [3230, 740], [3250, 680], [3270, 620]], 3.4) + line([[2960, 856], [2990, 770], [3030, 650]]) + line([[2204, 952], [2500, 890], [2860, 766], [3180, 642], [3330, 576]]) + line([[2300, 950], [2700, 896], [3180, 814], [3236, 800], [3292, 620]]),
  ear: shape("hole", S.earInlet) + line([[1990, 826], [2024, 822], [2056, 796]], "glint"),
  airbox: shape("vane", curve([[1890, 862, 1], [1921, 872, 1], [1921, 880, 1], [1891, 872, 1]])) + ln("M1900 -812C1906 -850 1908 -890 1908 -930") + shape("ln", S.airboxLip),
  camera: ln("M2036 -1042V-1068M2052 -1042V-1074M2068 -1038V-1064", "wire") + ln("M2030 -1010C2034 -1024 2034 -1034 2030 -1042") + `<circle class="lens" cx="2008" cy="-1023" r="8"/>`,
  // The sidepod is drawn over these, so its skin makes the edge of the opening.
  inlet: `<g clip-path="url(#cInlet)">${inletVanes.map((v) => shape("vane", v)).join("")}</g>` + line([[1012, 462], [1040, 520], [1094, 586]], "inletrim"),
  pod: STAYS.map(([[a, b], [c, d]]) => ln(`M${a} ${-b}L${c} ${-d}`, "staywire") + `<circle class="foot" cx="${c}" cy="${-d}" r="5"/>` + `<rect class="foot" x="${a - 9}" y="${-b - 5}" width="18" height="5"/>`).join("")
 + gap([[1512, 589], [1536, 500], [1540, 400], [1520, 238]])
    + gap([[2240, 478], [2262, 400], [2262, 250], [2236, 84]]) + line([[1030, 448], [1150, 440], [1280, 406], [1410, 338], [1570, 242], [1750, 168], [1980, 122], [2500, 106], [2960, 104]])
    + bolts([[1494, 560], [1516, 480], [1520, 400], [1506, 300], [1562, 560], [1562, 420], [2226, 440], [2242, 330], [2240, 200], [2284, 420], [2286, 280], [2284, 150], [1260, 574], [1380, 572]])
    + line([[2300, 440], [2560, 350], [2800, 240], [2990, 140]]) + line([[1120, 586], [1230, 586], [1260, 548], [1240, 506], [1170, 474], [1080, 456]], "glint"),
  mirror: ln("M1204 -718C1198 -696 1200 -670 1206 -649") + line([[1076, 692], [1120, 703], [1196, 706]], "glint") + `<rect class="sensor" x="1112" y="-683" width="62" height="13" rx="5"/>`,
  mirrorStay: `<path class="carbon" d="M1186 -654L1212 -654L1318 -592L1284 -592Z"/>`,
  floor: ln("M700 -2H2900V8H712Z", "plank") + ln("M1300 -2V8M1700 -2V8M2100 -2V8M2500 -2V8") + ln("M620 -44C800 -54 960 -62 1100 -66"),
  floorEdge: edgeSlits.map((s) => shape("slit", s)).join("") + shape("carbon", floorRise) + shape("carbon", floorCorner)
    + ln("M1106 -60H3058") + bolts([[1240, 63], [1900, 63], [2200, 63], [2480, 63]], 4),
  floorBoard: boardSide.map((s) => shape("carbon", s) + weave(s)).join("") + ln("M560 -35L604 -220", "staywire") + `<path class="vane" d="${curve([[664, 92, 1], [662, 250, 1], [670, 340], [692, 358, 1], [756, 360, 1], [748, 250], [752, 92, 1]]).d}"/>`
    + line([[776, 340], [900, 342], [1030, 322], [1160, 252], [1262, 204]]) + ln("M700 -118H1330M704 -174H1322") + ln("M960 -356V-200M1120 -300V-200")
    + ln("M776 -352V-200M1200 -250V-200M800 -186V-140M1000 -186V-140M1200 -186V-140M800 -128V-80M1000 -128V-80M1200 -128V-80", "ln f") + bolts([[712, 330], [712, 280], [712, 170], [712, 112], [980, 330], [980, 226], [1140, 226]], 3.4),
  // Each arm goes into an opening in the bodywork, a little wider than the arm itself.
  arms: (axle: "front" | "rear") => armsSide[axle].map(({ at: [x, z], hole, low, shape: s }) => (hole ? `<ellipse class="boot" cx="${f(x)}" cy="${f(-z)}" rx="${f(hole[0])}" ry="${f(hole[1])}"/>` : "") + shape(low ? "arm lo" : "arm", s)).join(""),
  /** The same rear arms, cut off where the bodywork was: the window shows how they go on inside. */
  cutArms: armsSide.rear.map((a) => shape(a.low ? "arm lo x" : "arm x", a.cut)).join(""),
  boatTail: shape("dark", BOAT_TAIL) + ln("M3060 -30C3300 -50 3500 -130 3696 -206"),
  diffuser: shape("carbon", WALL) + weave(WALL) + shape("hole", MOUSE_HOLE) + line([[2990, 104], [3052, 154], [3130, 170], [3300, 190], [3500, 213], [3736, 237]]) + line([[3092, 48], [3455, 49], [3540, 65], [3640, 90], [3712, 112]])
    + bolts([[3080, 90], [3080, 150], [3290, 110], [3290, 176], [3480, 80], [3480, 200], [3570, 120]], 3.4),
  winglet: shape("carbon", WINGLET) + weave(WINGLET) + WINGLET_SLATS.map((s) => ln(s.d, "fd")).join("") + bolts([[3660, 210], [3660, 120], [3750, 90]], 3),
  // Brake drum and the fence beside the tyre. The rear wheel covers both.
  brake: shape("carbon", FENCE) + `<circle class="carbon" cx="3400" cy="${-WHEEL_Z.rear}" r="${DRUM_R}"/>` + [208, 150, 84].map((q) => `<circle class="ln" cx="3400" cy="${-WHEEL_Z.rear}" r="${q}"/>`).join("") + `<circle class="hub" cx="3400" cy="${-WHEEL_Z.rear}" r="46"/><circle class="nut" cx="3400" cy="${-WHEEL_Z.rear}" r="27"/>` + R(28, (i) => { const a = (i * Math.PI) / 14, c = Math.cos(a), q = Math.sin(a); return ln(`M${f(3400 + 162 * c)} ${f(-WHEEL_Z.rear + 162 * q)}L${f(3400 + 196 * c)} ${f(-WHEEL_Z.rear + 196 * q)}`, "cut"); })
    + line([[3160, 120], [3110, 220], [3104, 330], [3150, 450], [3236, 540]]) + line([[3190, 150], [3146, 240], [3142, 330], [3180, 430]]),
  tail: weave(S.tail) + ln(TAIL_LINE) + ln(upright(S.tail, 4046)) + shape("slit", box(3990, 4030, 318, 328, 4)) + ln("M3960 -362V-198M3972 -361V-198M3840 -190C3900 -216 4000 -226 4116 -230") + bolts([[3948, 340], [3948, 222], [3984, 340], [3984, 222]], 3.4)
    + `<circle class="hole" cx="4072" cy="-284" r="10"/><g class="lt">${R(9, (i) => `<rect x="4104" y="${f(-346 + i * 14.4)}" width="13" height="11.6" rx="2"/>`)}</g>`,
  rearPod: ln("M3592 -884C3640 -874 3720 -876 3800 -878", "ln f") + ln("M3606 -894C3670 -906 3750 -902 3816 -888M3662 -862C3656 -884 3656 -910 3662 -933") + bolts([[3638, 898], [3700, 896], [3750, 896]], 3.4),
  rearEndplate: lip(path(ENDPLATE.map(([x, z]) => [x + 3400, z])), "cEnd") + `<g clip-path="url(#cEnd)"><path class="shade" d="M3640 -900L3578 -812V-728L3812 -250H3500V-900Z"/><path class="shade" d="M3905 -254C3938 -414 3980 -540 4152 -587L4160 -240H3900Z"/>${ln(CREASE, "fd")}</g>`
    + ln(path(rounded([[3650, 876], [3578, 812, 34], [3578, 730, 66], [3812, 258]]), false))
    + ln("M4116 -874V-648M3640 -870H4116") + ln("M3618 -836H4104M4104 -836V-700", "ln f") + `<g class="lt">${R(8, (i) => `<rect x="4122.5" y="${f(-(857 - i * 14.6))}" width="14" height="12" rx="2"/>`)}</g>`
    + bolts([[3626, 866], [3730, 866], [3840, 866], [3960, 866], [4090, 866], [3566, 792], [3566, 742], [3806, 303], [3822, 290], [4098, 790], [4098, 720]], 3.6),
};

// Front brake duct parts, [distance behind the axle, distance from the tyre's inner face].
// Sizes: C3.14.4, C3.16.6 and C3.16.7 (Issue 21). Shape studied from photos of the Aston Martin and Racing Bulls.
export const DUCT = {
  scoop: [[-198, -30, 1], [-206, -58], [-190, -84], [-150, -88], [-80, -72], [20, -50], [96, -44], [172, -62, 1], [186, -30, 1], [0, -26, 1]],
  inlet: [[-195, -34, 1], [-202, -58], [-188, -81, 1], [-176, -81, 1], [-188, -58], [-183, -34, 1]],
  fence: [[-232, -22, 1], [-226, -30, 1], [-60, -34], [120, -32], [236, -18, 1], [234, -10, 1], [120, -24], [-60, -26]],
  outlet: [[160, -56, 1], [172, -62, 1], [186, -30, 1], [172, -32, 1]],
};

// ---- top view -------------------------------------------------------------------------
const twice = (s: string) => `${s}<g transform="scale(1 -1)">${s}</g>`;
const tl = (pts: readonly Pt[], c?: string) => line(pts.map(([x, y]) => [x, -y]), c); // keep +y down, drawn half is +y
const tgap = (pts: readonly Pt[]) => gap(pts.map(([x, y]) => [x, -y]));
const tb = (list: readonly Pt[], r?: number) => bolts(list.map(([x, y]) => [x, -y]), r);
const down = (s: string) => `<g transform="scale(1 -1)">${s}</g>`;
/** An arm: its blade, with a light ridge along the middle. */
const arm = (cls: string, s: Shape, ridge?: Shape) => shape(cls, s) + (ridge ? ln(ridge.d, "ridgeline") : "");
const armsFromAbove = (axle: "front" | "rear") => armsTop[axle].map((a) => arm(a.low ? "arm lo" : "arm", a.shape, a.ridge)).join("");
export const top = {
  frontSuspension: twice(down(armsFromAbove("front"))),
  // The driveshaft has a joint at both ends, under a ribbed cuff.
  rearSuspension: twice(down(shape("shaft", shaftTop) + ln("M3400 -100V-560", "ridgeline")
    + [[118, 176, 50], [500, 552, 46]].map(([a, b, h]) => shape("dark2", box(3400 - h, 3400 + h, a, b, 9)) + [1, 2, 3].map((k) => ln(`M${3400 - h} ${f(-at(k / 4, a, b))}H${3400 + h}`, "ln")).join("")).join("") + armsFromAbove("rear"))),
  // Rear brake duct, seen from above, drawn like the front one: drum, duct, fence.
  rearDuct: (x: number, y: number) => {
    const m = (pts: readonly Pt[]) => curve(pts.map(([a, b, c]) => [x + a, -(y + b), c])).d;
    return `<path class="carbon" d="${m(DUCT_TOP.drum)}"/><path class="carbon" d="${m(DUCT_TOP.body)}"/><path class="slit" d="${m(DUCT_TOP.inlet)}"/><path class="slit" d="${m(DUCT_TOP.outlet)}"/>`
      + [-110, -70, -30, 10, 50, 90, 130].map((d) => ln(`M${x + d} ${y - 22}v12`)).join("") + bolts([[x - 120, -(y - 82)], [x + 150, -(y - 66)], [x + 176, -(y - 92)]], 3.4)
      + ln(`M${x - 176} ${y - 88}C${x - 90} ${y - 64} ${x + 20} ${y - 50} ${x + 190} ${y - 74}`) + `<path class="vane" d="${m(DUCT_TOP.fence)}"/>`;
  },
  // Front brake duct, seen from above: the drum reaches into the wheel, an upright fence
  // stands between wheel and suspension, with the inlet at the front and the outlet behind.
  // x is the axle, y the tyre's inner face.
  frontDuct: (x: number, y: number) => {
    const m = (pts: readonly Pt[]) => curve(pts.map(([a, b, c]) => [x + a, -(y + b), c])).d;
    return `<path class="carbon" d="${m([[-176, 4, 1], [-168, -16], [-120, -24], [120, -24], [176, -16], [190, 4, 1]])}"/>`
      + `<path class="carbon" d="${m(DUCT.scoop)}"/><path class="slit" d="${m(DUCT.inlet)}"/>` + ln(`M${x - 140} ${y - 62}C${x - 80} ${y - 56} ${x} ${y - 42} ${x + 130} ${y - 44}`)
      + `<path class="vane" d="${m(DUCT.fence)}"/>` + `<path class="slit" d="${m(DUCT.outlet)}"/>`
      + R(5, (i) => ln(`M${x - 96 + i * 34} ${y - 20}v15`));
  },
  frontWing: twice(
    // Brackets hold the flaps across the slots.
    [[-949, 200, 46], [-862, 408, 46], [-806, 600, 46], [-784, 200, 42], [-684, 408, 42], [-640, 600, 42]].map(([x, y, w]) => `<rect class="bracket" x="${x - w / 2}" y="${y - 4.5}" width="${w}" height="9" rx="4"/>`).join("") + tl([[-718, 70], [-580, 306], [-520, 430], [-514, 560], [-512, 637]]) + tl([[-1226, 60], [-1150, 290], [-1060, 520], [-1012, 655]])
    + R(2, (i) => { const y = 310 + i * 190, x = -900 + i * 90; return `<path class="vane" d="M${x} ${y - 5}L${x + 210} ${y - 3}L${x + 222} ${y + 4}L${x} ${y + 5}Z"/>`; })
    + `<path class="carbon" d="${curve([[-1090, -112, 1], [-960, -116, 1], [-952, -138, 1], [-1080, -138, 1]]).d}"/>`
    + tb([[-1130, 300], [-1060, 480], [-900, 300], [-816, 480], [-740, 300], [-620, 480]], 3.4)),
  footplate: twice(ln("M-984 712L-914 880H-398") + tl([[-990, 700], [-700, 730], [-410, 742]]) + tl([[-820, 706], [-760, 780], [-680, 828], [-580, 846]]) + `<rect class="sensor" x="-650" y="770" width="70" height="42" rx="10"/>` + `<rect class="ln f" x="-912" y="880" width="520" height="10" rx="4"/>` + tb([[-940, 720], [-900, 850], [-700, 866], [-500, 866], [-430, 720]], 3.4)),
  nose: twice(tgap([[-1088, 0], [-1086, 70], [-1076, 116]]) + tgap([[-222, 0], [-220, 90], [-212, 146]]) + tl([[-1170, 44], [-700, 54], [-240, 72]]) + tl([[-190, 78], [300, 106], [800, 142], [1060, 178]])
    + tb([[-240, 30], [-242, 84], [-238, 126], [-190, 30], [-190, 100], [180, 126], [500, 148], [800, 178], [1000, 206]]) + down(`<path class="carbon" d="${camTop.d}"/>`) + down(`<path class="carbon" d="${curve([[-390, 178, 1], [-320, 178, 1], [-330, 138, 1], [-384, 138, 1]]).d}"/>`))
    + tgap([[456, 194], [467, 110], [470, 0], [467, -110], [456, -194]]) + tgap([[770, 229], [778, 120], [781, 0], [778, -120], [770, -229]])
    + hatch(-150, 130, -70, 70, 16) + twice(tb([[-134, 54], [-10, 54], [114, 54], [-590, 40], [-530, 40], [-590, 100], [-530, 100], [500, 60], [740, 60], [740, 186], [610, 178]], 3.4) + tgap([[-562, 0], [-560, 70], [-552, 127]]) + tl([[860, 60], [980, 70], [1100, 110]]))
    + `<path class="slit" d="M-1196 -16C-1204 -8 -1204 8 -1196 16L-1182 12V-12Z"/>` + ln("M236 0H150", "wire") + `<circle class="hole" cx="240" cy="0" r="9"/>`,
  pods: twice(down(shape("raised", curve([[1728, 330], [1744, 420], [1790, 520], [1830, 528], [2080, 462], [2340, 352], [2392, 318], [2372, 230], [2330, 184], [2260, 186], [2000, 248], [1770, 306]])) + slotsTop.map((s) => `<path class="sliplip" d="${s.d}" transform="translate(6 0)"/>`).join("")) + tgap([[1500, 336], [1528, 460], [1526, 600], [1508, 656]]) + tgap([[2470, 160], [2500, 260], [2506, 360], [2486, 446]]) + slotsTop.map((s) => down(shape("slit", s))).join("")
    + tl([[1640, 350], [1690, 338]]) + tgap([[1254, 299], [1290, 420], [1300, 520], [1288, 650]]) + latch(1400, -470) + tb([[1480, 400], [1504, 480], [1504, 560], [1488, 630], [1552, 400], [1556, 560], [1240, 400], [1250, 560], [2476, 220], [2482, 320], [2524, 240], [2530, 340]])),
  podInlet: twice(down([[[1060, 300, 1], [1094, 396], [1150, 502], [1196, 566, 1], [1206, 560, 1], [1162, 496], [1106, 390], [1072, 300, 1]]].map((v) => shape("vane", curve(v))).join("")) + ln(T.podInlet.d, "inletrim") + tl([[1016, 292], [1052, 404], [1110, 512], [1164, 584], [1206, 610]], "glint") + tl([[1136, 320], [1178, 420], [1220, 514], [1240, 584], [1216, 612]])),
  podGully: twice(tl([[1300, 560], [1600, 560], [1880, 534], [2140, 470], [2420, 368], [2760, 254]])),
  cover: twice(tgap([[2198, 0], [2194, 90], [2180, 188]]) + tgap([[2778, 16], [2774, 80], [2762, 152]]) + tl([[2220, 150], [2600, 136], [2950, 104], [3330, 72]]) + tb([[2160, 80], [2156, 150], [2216, 80], [2214, 150], [2740, 60], [2744, 120], [2800, 60], [2800, 116], [3100, 84], [3290, 68]]))
    + ln("M2500 0H3230") + twice(tb([[2880, 118], [3020, 106], [3160, 94], [2420, 110], [2580, 104], [2420, 168], [2600, 156]]) + tl([[3322, 4], [3322, 92]]))
    + `<path class="vane" d="M1888 -5H1944V5H1888Z"/>`,
  cockpit: (
    `<path class="dark2" d="M1560 -150C1540 -80 1540 80 1560 150L1800 120V-120Z"/>` + [-1, 1].map((s) => `<path class="belt" d="M1780 ${s * 84}L1600 ${s * 60}L1420 ${s * 24}"/>`).join("") + `<circle class="hole" cx="1422" cy="0" r="12"/>`
    + `<path class="wheelr" d="M1258 -134C1246 -100 1246 100 1258 134C1268 146 1304 146 1314 132C1318 104 1300 88 1300 66V-66C1300 -88 1318 -104 1314 -132C1304 -146 1268 -146 1258 -134Z"/><rect class="screen" x="1264" y="-40" width="26" height="80" rx="4"/>`
    + twice(`<path class="dark2" d="M1300 112L1324 100L1330 60L1312 56Z"/>` + tl([[1520, 206], [1640, 206], [1760, 178], [1826, 118], [1840, 0]], "ln f") + `<circle class="bt2" cx="1560" cy="206" r="6"/><circle class="bt2" cx="1800" cy="156" r="6"/>` + ln("M1640 120L1660 60M1700 124L1712 70", "ln f"))
    + [-96, -72, 72, 96].map((y) => `<circle class="bt2" cx="1276" cy="${y}" r="7"/>`).join("")),
  helmet: `<path class="visor" d="M1530 -66C1516 -24 1516 24 1530 66C1556 60 1574 30 1574 0C1574 -30 1556 -60 1530 -66Z"/>` + ln("M1590 -100C1610 -50 1610 50 1590 100M1600 -18H1786M1600 18H1786"),
  halo: ln(curve([[1880, 262], [1800, 290], [1660, 304], [1480, 292], [1314, 244], [1202, 158], [1160, 60], [1156, 0], [1160, -60], [1202, -158], [1314, -244], [1480, -292], [1660, -304], [1800, -290], [1880, -262]], false).d, "glint") + twice(ln("M1478 250L1482 306M1660 261V319M1236 128L1194 172") + bolts([[1560, 284], [1740, 283]], 3.4)) + ln("M960 -19V19M880 0H1130"),
  mirror: twice(`<path class="glass" d="M1140 480L1152 490L1216 660L1204 670Z"/>` + ln("M1086 486L1150 664") + `<path class="carbon" d="M1170 560L1190 556L1330 566L1330 576L1192 576Z"/>`),
  floor: twice(tgap([[1300, 660], [1310, 720], [1300, 758]]) + tgap([[2100, 590], [2110, 680], [2100, 732]]) + tl([[1140, 742], [1900, 722], [2660, 694], [3030, 680]]) + tl([[1140, 720], [1900, 700], [2500, 680]])
    + R(9, (i) => `<path class="slit" d="M${1360 + i * 74} ${f(742 - i * 2.2)}l52 -22h14l-50 22z"/>`) + R(5, (i) => { const x = 2116 + i * 62, y = 730 - i * 2.1; return `<path class="slit" d="M${x} ${f(y)}l34 -10h10l-32 10z"/>`; })
    // Low ridges on the rear of the floor. They run side by side, so they never cross.
    + [0, 1, 2].map((i) => down(shape("vane", tube([[2530 + i * 60, 602 - i * 48, 2], [2760 + i * 30, 570 - i * 50, 5], [2900 + i * 20, 538 - i * 52, 5], [3034, 496 - i * 54, 2]])))).join("") + tgap([[2420, 478], [2440, 600], [2446, 722]])
    + CORNER_SLOTS.map((s) => down(shape("slit", s))).join("") + tl([[2604, 690], [2618, 640], [2680, 606], [2840, 596], [3052, 590]])
    + tb([[1180, 700], [1270, 700], [1340, 700], [2070, 700], [2140, 700], [2300, 640], [2460, 560], [2500, 690], [2640, 480], [2900, 400], [3000, 540], [3030, 450]]) + tl([[2400, 500], [2700, 420], [3040, 340]])
    + ln("M3346 170L3690 190M3346 262L3690 276M3340 345H3690") + tl([[3664, 0], [3664, 356]]) + tl([[3090, 396], [3230, 374], [3690, 374 - 12]])),
  board: twice([
    [[664, 880, 1], [700, 884], [822, 886, 1], [1346, 747, 1], [1346, 741, 1], [820, 872], [700, 868], [664, 866, 1]],
    [[664, 850, 1], [740, 852], [880, 846], [1346, 735, 1], [1346, 729, 1], [870, 830], [740, 836], [664, 836, 1]],
    [[664, 818, 1], [760, 820], [900, 806], [1346, 722, 1], [1346, 715, 1], [890, 792], [752, 804], [664, 804, 1]],
  ].map((q) => down(shape("carbon", curve(q)))).join("")),
  boardStay: twice(down(shape("arm lo", tube([[700, 190, 9], [708, 501, 9], [716, 812, 9]])))),
  tail: ln("M3960 -78V78M3972 -77V77M3480 -110H3640M3480 110H3640") + `<g class="lt">${R(6, (i) => `<rect x="4102" y="${-41 + i * 14}" width="13" height="11.6" rx="2"/>`)}</g>` + `<path class="carbon" d="M3350 -56H3790A9 56 0 0 1 3790 56H3350Z"/><ellipse class="hole" cx="3791" cy="0" rx="9" ry="55"/>` + ln("M3460 -56V56M3472 -56V56M3560 -56V56") + twice(`<rect class="dark2" x="3520" y="92" width="64" height="26" rx="6"/><rect class="dark2" x="3560" y="84" width="52" height="24" rx="6"/>` + tb([[3536, 104], [3568, 104], [3600, 96]], 3)) + twice(tl([[3860, 80], [4100, 52]], "ln f")),
  rearWing: twice(tl([[3590, 0], [3590, 530]]) + tb([[3610, 480], [3610, 300], [3610, 120], [3790, 500]], 3.4)
    + `<rect class="carbon" x="3600" y="62" width="220" height="16" rx="7"/>` + tl([[3816, 0], [3816, 530]], "ln f") + `<path class="vane" d="M3572 528H3836V535H3572Z"/>`),
  flapRod: `<rect class="vane" x="3800" y="-8" width="186" height="16" rx="7"/>`,
  rearEndplateFoot: twice(down(shape("plate", T.rearEndplateFoot))),
  // Brackets hold the flaps across the slots, like at the front.
  flapBrackets: twice([130, 300, 470].map((y) => [3832, 3935].map((x) => `<rect class="bracket" x="${x - 21}" y="${y - 4.5}" width="42" height="9" rx="4"/>`).join("")).join("")),
  rearFlaps: FLAPS_TOP.rear.map((s, i) => shape("flap", s) + shape("flapon x", s) + ln(["M3834 -528V528", "M3938 -528V528M4012 -528V528"][i])),
  frontFlaps: FLAPS_TOP.front.map((s) => twice(down(shape("flapF", s) + shape("flapon x", s)))),
  rearEndplate: twice(ln("M3590 548H4140M3590 562H4140") + `<g class="lt">${R(1, () => `<rect x="4122" y="543" width="14" height="26" rx="2"/>`)}</g>`),
  tyre: (x: number, y: number, w: number) => `<rect x="${x - 338}" y="${y}" width="676" height="44" rx="22" fill="url(#sideWall)"/><rect x="${x - 338}" y="${y + w - 44}" width="676" height="44" rx="22" fill="url(#sideWall)"/>` + `<g class="pins">${[0.2, 0.4, 0.6, 0.8].flatMap((t, i) => [-200, -100, 0, 100, 200].map((d) => `<circle cx="${x + d + (i % 2) * 50 - 25}" cy="${f(y + w * t)}" r="2.6"/>`)).join("")}</g>` + ln(`M${x - 346} ${y + 60}H${x + 346}M${x - 346} ${y + w - 60}H${x + 346}`, "ln f"),
};

// ---- checks ----------------------------------------------------------------------------
export function detailChecks(): Check[] {
  const size = (p: readonly Pt[], k: number) => Math.max(...p.map((q) => q[k])) - Math.min(...p.map((q) => q[k]));
  const all = (name: string, shapes: Shape[], box: readonly Pt[]) => { const bad = shapes.flatMap((s) => s.pts).filter((p) => !inside(box, p, 1)); return { name, ok: !bad.length, detail: bad.slice(0, 3).map((p) => p.map(Math.round)).join(" | ") }; };
  return [
    all("side: cooling slots in the aperture zone", slotsSide, APERTURE.side),
    all("top: cooling slots in the aperture zone", slotsTop, APERTURE.top),
    all("side: nose camera in its box", [camSide], [[-450, 325], [-150, 325], [-150, 535], [-450, 449]]),
    all("top: nose camera in its box", [camTop], [[-450, 120], [-150, 133], [-150, 330], [-450, 330]]),
    all("side: raised floor below its limit", [floorRise], [[1100, 50], [1100, 125], [1437, 125], [1775, 75], [1775, 50]]),
    all("side: floor corner below its limit", [floorCorner], [[2575, 50], [2575, 85], [3065, 85], [3065, 50]]),
    { name: "front brake inlet fits its 50 x 125 mm box", ok: size(DUCT.inlet, 0) <= 50 && size(DUCT.inlet, 1) <= 125, detail: "" },
    { name: "front brake outlet is behind 100 mm, in 75 x 125 mm", ok: Math.min(...DUCT.outlet.map((p) => p[0])) > 100 && size(DUCT.outlet, 0) <= 75, detail: "" },
    { name: "floor board has at most three sections", ok: boardSide.length <= 3, detail: "" },
  ];
}
