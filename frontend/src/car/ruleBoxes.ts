// FIA limits used to block out the whole car, in millimetres.
// Source: 2026 Technical Regulations, Section C, Issue 20 (5 Aug 2026), Appendix C2.
// All compared with Issue 21 (19 Oct 2026): the same. The diffuser limits come from Issue 21.
// X runs backwards from the FRONT axle (0). Rear axle = 3400. Z is height above the
// FIA reference plane. Y is distance from the centre line (mirror it).
// rear-wing.mjs uses X from the REAR axle instead: add 3400.
import type { Pt } from "./types.ts";

export const XR = 3400; // rear axle, the maximum allowed (C2.3.3)
export const XA = -100; // front of the survival cell. Estimate: -150 to 0 allowed (C2.3.4)
export const XC = 1880; // cockpit plane. Estimate: XA + 1830 to XA + 2030 allowed (C2.3.5)
// Wheel centres above the reference plane. C10.1 allows 290 to 320 front, 225 to 285 rear
// (the setup used for legality checks). Our picks keep the floor level with the road, so every
// level line in the drawing really is level.
export const WHEEL_Z = { front: 290, rear: 285 };
export const WHEEL_RANGE = { front: [290, 320], rear: [225, 285] };
/** The road. Both tyres are a little squashed where they stand on it: 2 mm in front, 8 mm at the rear. */
export const GROUND_Z = -60;
export const HALF_WIDTH = 950; // C2.3.1
export const TYRES = {
  front: { diameter: 705, width: 280, yInner: 670 },
  rear: { diameter: 710, width: 375, yInner: 575 },
};
const r = (x: number) => XR + x, c = (x: number) => XC + x;

/** Highest allowed chassis top on the centre line, ahead of the cockpit (RV-BODY-FRONT). */
export const chassisTopZ = (x: number) => -4853 + Math.sqrt(5500 ** 2 - (x - c(-1000)) ** 2);
const arc: Pt[] = Array.from({ length: 41 }, (_, i) => -1300 + (i / 40) * (c(-875) + 1300)).map((x) => [x, Math.min(645, chassisTopZ(x))]);
// The front wheel cut-out: no endplate inside a 925 mm circle around (0, 360).
const cut: Pt[] = Array.from({ length: 21 }, (_, i) => Math.PI - 0.04 + (i / 20) * 0.72).map((a) => [462.5 * Math.cos(a), 360 + 462.5 * Math.sin(a)]);

type SideBox = "body" | "frontWing" | "frontEndplate" | "sidepod" | "engineCover" | "fin" | "floorBoard" | "floorEdge" | "mirror" | "tail" | "diffuserWall" | "boatTail";
/** Parts must stay INSIDE these. Side view, [x, z]. */
export const SIDE: Record<SideBox, Pt[]> = {
  body: [...arc, [c(-875), 645], [c(-350), 645], [c(-350), 770], [c(0), 770], [c(0), 970], [c(75), 970], [c(75), 75], [c(-875), 75], [c(-875), 195], [c(-1830), 225], [-1000, 125], [-1300, 125]],
  frontWing: [[-1250, 60], [-1250, 212], [-1000, 300], [-475, 300], [-475, 75], [-600, 60]],
  frontEndplate: [[-1072, 75], [-1072, 241], [-750, 375], ...cut.filter(([, z]) => z <= 375 && z >= 75), [-365, 75]],
  sidepod: [[900, 125], [1300, 125], [1300, 50], [r(-50), 50], [r(-50), 350], [c(0), 600], [900, 600]],
  engineCover: [[c(75), 50], [r(-50), 50], [r(-50), 500], [r(-50), 600], [c(500), 970], [c(75), 970]],
  fin: [[c(500), 500], [r(-50), 500], [r(-150), 825], [r(-900), 950], [c(500), 970]],
  floorBoard: [[650, 70], [1350, 70], [1350, 200], [912.5, 450], [650, 450]],
  floorEdge: [[1100, 50], [1100, 75], [r(-335), 75], [r(-335), 50]],
  mirror: [[c(-830), 640], [c(-650), 640], [c(-650), 720], [c(-830), 720]],
  tail: [[r(-110), 0], [r(-110), 500], [r(260), 500], [r(450), 380], [r(760), 380], [r(760), 175], [r(450), 175], [r(10), 0]], // assumes the final drive sits on the rear axle
  // Floor sidewall plus the outer part of the floor body ahead of it (Art. 4 and 5)
  diffuserWall: [[r(-600), 50], [r(-600), 75], [r(-350), 175], [r(300), 250], [r(350), 250], [r(350), 35], [r(-335), 35], [r(-335), 50]],
  boatTail: [[r(-1050), 0], [r(-1050), 75], [r(-600), 75], [r(-350), 175], [r(300), 250], [r(300), 0]],
};
/** Seen from the side, parts must COVER these. */
export const SIDE_MIN = {
  frontEndplate: [[-950, 80], [-975, 175], [-625, 350], [-475, 350], [-460, 225], [-400, 80]],
  // RS-EC, Issue 21: the engine cover must hide all of this, so every car has a tall fin (C3.8.2)
  engineCover: [[r(-53), 50], [r(-53), 570], [r(-75), 575], [r(-150), 815], [r(-475), 850], [r(-1000), 955], [c(320), 967], [c(320), 50]],
  diffuserWall: [[r(-75), 40], [r(-75), 115], [r(150), 145], [r(300), 210], [r(300), 95], [r(50), 40]],
  floorBoard: [[675, 325], [1050, 325], [1300, 160], [1300, 90], [675, 90]],
};
/** Parts must stay INSIDE these. Top view, [x, y], one half. */
export const TOP = {
  body: [[-1300, 0], [-1300, 150], [c(-1830), 200], [c(-1015), 265], [c(-400), 400], [c(75), 400], [c(75), 0]],
  frontWing: [[-1250, 0], [-1250, 100], [-1034, 675], [-475, 675], [-475, 440], [-750, 0]],
  frontEndplate: [[-1072, 575], [-1034, 680], [-300, 680], [-300, 575]],
  frontFootplate: [[-1081, 560], [-950, 900], [-365, 900], [-365, 560]],
  sidepodAndEngineCover: [[900, 0], [900, 275], [1200, 715], [1900, 715], [2900, 575], [2900, 350], [r(-50), 300], [r(-50), 0]],
  floor: [[350, 0], [350, 25], [1100, 288], [1100, 770], [r(-335), 700], [r(-335), 400], [r(-150), 365], [r(300), 365], [r(300), 0]],
  floorBoard: [[650, 890], [825, 890], [1350, 750], [1350, 710], [750, 800], [650, 800]],
  mirror: [[c(-830), 470], [c(-730), 470], [c(-650), 680], [c(-750), 680]],
  tail: [[r(-110), 0], [r(-110), 145], [r(10), 145], [r(760), 60], [r(760), 0]],
  rearWing: [[r(165), 0], [r(165), 575], [r(630), 575], [r(630), 0]],
  rearEndplate: [[r(150), 345], [r(150), 575], [r(750), 575], [r(750), 345]],
};
/** Seen from above, parts must COVER these. */
export const TOP_MIN = {
  nose: [[-1200, 0], [-1175, 100], [c(-2030), 134], [c(-1330), 190], [c(-1330), 0]],
  chassis: [[c(-2030), 134], [c(-1330), 190], [c(-875), 245], [c(-875), 0], [c(-2030), 0]],
  frontEndplate: [[-875, 895], [-425, 895], [-425, 670], [-1000, 670]],
  floor: [[450, 0], [450, 50], [1150, 250], [1150, 730], [r(-360), 680], [r(-360), 350], [r(290), 350], [r(290), 0]],
};
/** Driver and halo (C12.4, C12.5). */
export const HALO_FRONT = [c(-975), 660];
export const ROLL_TOP = [c(55), 968];
export const HELMET_REAR = [c(-125), c(-50)];
/** The helmet must stay below this line. */
export const helmetMaxZ = (x: number) => HALO_FRONT[1] + ((x - HALO_FRONT[0]) / (ROLL_TOP[0] - HALO_FRONT[0])) * (ROLL_TOP[1] - 75 - HALO_FRONT[1]);
