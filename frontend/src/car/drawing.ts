// Draws the whole car, side and top, as SVG text. `scripts/car-preview.ts` shows it in a browser page.
// Style "Blueprint inside": Corner / Straight mode moves both wings, See-through opens the windows.
import type { Shape } from "./types.ts";
import { S, T } from "./shapes.ts";
import { NECK, PYLON, ENDPLATE, path, smooth } from "./rearWing.ts";
import { frontWheel, rearWheel } from "./wheels.ts";
import * as Win from "./windows.ts";
import { WHEEL_Z, GROUND_Z } from "./ruleBoxes.ts";
import { side as DS, top as DT } from "./details.ts";

const p = (cls: string, s: Shape, extra = "") => `<path class="${cls}" d="${s.d}" ${extra}/>`;
const id = (name: string, inner: string) => `<g data-part="${name}">${inner}</g>`;
const clip = (n: string, s: Shape) => `<clipPath id="${n}"><path d="${s.d}"/></clipPath>`;
const rear = (inner: string) => `<g transform="translate(3400 0)">${inner}</g>`;
const at = (x: number, z: number, inner: string) => `<g transform="translate(${x} ${-z})">${inner}</g>`;

/** The soft shade low on the bodywork. Never darker than this, or the car sinks into the background. */
const LOW = "#222a33";

const road = `<ellipse cx="1500" cy="${6 - GROUND_Z}" rx="2850" ry="26" fill="url(#shadow)"/><line class="gd" x1="-1500" x2="4400" y1="${-GROUND_Z}" y2="${-GROUND_Z}"/>`;
const sideParts = () => [
  id("keel", p("dark", S.keel) + p("dark", S.splitter)),
  // The wing's pylon stands behind the exhaust and the tail, which hide its foot.
  id("rear-pylon", rear(`<path class="carbon" d="${path(PYLON)}"/><path class="carbon" d="${path(NECK)}"/>`) + `<path class="panel" d="${smooth(S.wingPod.pts)}"/>` + DS.rearPod),
  id("exhaust", p("carbon", S.exhaust)),
  id("gearbox-end", p("dark", S.gearboxEnd)),
  id("boat-tail", DS.boatTail),
  id("tail", p("carbon", S.tail) + DS.tail),
  id("floor", p("dark", S.underfloor) + DS.floor),
  id("front-wing", p("carbon", S.pylon) + p("carbon", S.frontWing) + DS.frontWing),
  id("fin", p("panel", S.fin)),
  id("headrest", p("dark", S.headrest) + DS.headrest),
  id("helmet", p("helmet", S.helmet) + p("visor", S.visor) + DS.helmet),
  id("halo", p("halo", S.halo) + DS.haloPillar + DS.halo),
  id("chassis", p("panel", S.body) + `<g clip-path="url(#cBody)"><path d="M-1300 -120V-185C-900 -215 -300 -330 300 -380C700 -408 1000 -400 2000 -400V0H-1300Z" fill="${LOW}" opacity=".5" filter="url(#b40)"/><path d="M-1240 -200C-900 -330 -300 -530 200 -594L800 -636H1520" class="hi"/></g>` + DS.nose),
  id("engine-cover", p("panel ns", S.cover) + `<g clip-path="url(#cCover)"><path d="M1700 -420C2050 -550 2700 -600 3360 -420V-60H1700Z" fill="${LOW}" opacity=".5" filter="url(#b40)"/><path d="M1960 -930C2300 -925 2700 -800 3340 -520" class="hi"/></g>` + DS.cover + p("edge", S.coverEdge) + p("hole", S.airbox) + DS.airbox + DS.ear),
  id("camera", p("carbon", S.camStem) + p("carbon", S.camera) + DS.camera),
  p("recess", S.undercut, `filter="url(#b18)"`),
  `<g clip-path="url(#cUnder)"><path d="M1120 -380C1300 -330 1440 -230 1600 -150C1760 -90 1900 -80 2100 -78" fill="none" stroke="url(#gUnder)" stroke-width="46" opacity=".2" filter="url(#bU)"/><path d="M1104 -112C1300 -124 1600 -104 1960 -84" fill="none" stroke="url(#gUnder)" stroke-width="22" opacity=".34" filter="url(#bU)"/></g>`,
  id("mirror-stay", p("carbon", S.mirrorStay) + DS.mirrorStay),
  id("sidepod", p("hole ns", S.inlet) + DS.inlet + p("panel ns", S.pod) + p("podedge", S.podTop) + p("podlow", S.podLow) + `<g clip-path="url(#cPod)"><path d="M1100 -470C1500 -420 1900 -300 2300 -190C2600 -120 2900 -90 3100 -80V-40H1100Z" fill="${LOW}" opacity=".55" filter="url(#b40)"/><path d="M1190 -575C1600 -570 2100 -500 2500 -370C2750 -280 2950 -180 3060 -110" class="hi"/><path d="M1200 -500C1600 -500 2100 -420 2600 -230C2800 -150 3000 -60 3200 40" stroke="#b9c8da" stroke-width="60" fill="none" opacity=".12" filter="url(#b40)"/></g>` + DS.pod),
  id("mirror", p("panel", S.mirror) + DS.mirror),
  id("diffuser", DS.diffuser + DS.winglet),
  id("floor-edge", p("carbon", S.floorEdge) + DS.floorEdge),
  id("rear-suspension", DS.arms("rear")),
  // Over the floor edge, because the engine and gearbox reach down behind it.
  id("engine-window", Win.engine() + DS.cutArms),
  id("floor-board", p("dark ns", S.floorBoard) + DS.floorBoard),
  id("front-suspension", DS.arms("front")),
  id("rear-brake", DS.brake),
  // The tyre sits outboard of the endplate, so it comes after it.
  id("rear-endplate", rear(`<path class="plate" d="${path(ENDPLATE)}"/>`) + DS.rearEndplate + Win.rear()),
  id("rear-wheel", at(3400, WHEEL_Z.rear, rearWheel())),
  id("front-wheel", at(0, WHEEL_Z.front, frontWheel())),
  id("front-endplate", p("carbon", S.footplate) + p("plate", S.endplate) + p("carbon", S.diveplane) + DS.frontEndplate + Win.front()),
].join("\n");
export const side = () => `${road}\n${sideParts()}`;

const twice = (inner: string) => `${inner}<g transform="scale(1 -1)">${inner}</g>`;
const tyre = (x: number, R: number, y: number, w: number, duct: (x: number, y: number) => string) => `<rect x="${x - R}" y="${y}" width="${2 * R}" height="${w}" rx="46" fill="url(#tyreT)" class="tt"/><g class="tln">${DT.tyre(x, y, w)}</g>${duct(x, y)}<g class="tln"><path class="ln" d="M${x - R + 8} ${y + 44}H${x + R - 8}M${x - R + 8} ${y + w - 44}H${x + R - 8}"/></g>`;
/** A flap seen from above. `poseFlaps` slides it with the mode: it tilts, so from here it only moves a little. */
const slide = (wing: string) => (flap: string, i: number) => `<g data-slide="${wing}-${i}">${flap}</g>`;
export const top = () => [
  id("floor", p("carbon both", T.floor) + p("wv", T.floor) + DT.floor),
  id("suspension", DT.boardStay + DT.frontSuspension + DT.rearSuspension),
  id("tail", p("carbon", T.tail) + p("wv", T.tail) + DT.tail),
  id("floor-board", DT.board),
  id("front-wing", p("carbon both", T.frontWing) + p("wv", T.frontWing) + DT.frontFlaps.map(slide("front")).join("") + twice(p("carbon", T.footplate) + p("wv", T.footplate) + p("carbon", T.diveplane) + p("plate", T.endplate)) + DT.frontWing + DT.footplate),
  id("sidepods", p("panelT", T.pods) + `<g clip-path="url(#cPods)">${twice(`<path d="M1100 560C1500 640 1900 560 2300 420C2700 280 3000 190 3360 150V760H1100Z" fill="${LOW}" opacity=".5" filter="url(#b40)"/><path d="${T.podCrease.d}" transform="scale(1 -1)" class="hi"/>`)}</g>` + twice(p("hole", T.podInlet)) + DT.pods + DT.podGully + DT.podInlet),
  id("chassis", p("panelT", T.body) + `<g clip-path="url(#cBodyT)">${twice(`<path d="M-1240 96C-700 100 -100 130 500 180C900 222 1300 300 1950 330V420H-1240Z" fill="${LOW}" opacity=".5" filter="url(#b18)"/>`)}</g>` + DT.nose),
  id("engine-cover", p("panelT", T.cover) + p("ridge", T.spine) + DT.cover + p("hole", T.airbox)),
  id("cockpit", p("hole", T.cockpit) + p("dark", T.headrest) + DT.cockpit + p("helmet", T.helmet) + DT.helmet),
  id("halo", p("haloT", T.haloBar) + p("haloT", T.halo) + DT.halo),
  id("camera", p("carbon", T.camera) + [-34, 0, 34].map((y) => `<circle class="hole" cx="2042" cy="${y}" r="6"/>`).join("")),
  id("mirrors", twice(`<path d="M1111 273L1120 480" class="stay"/>` + p("panelT", T.mirror)) + DT.mirror),
  id("wheels", twice(tyre(0, 352, 670, 280, DT.frontDuct) + tyre(3400, 355, 575, 375, DT.rearDuct))),
  id("rear-wing", DT.rearEndplateFoot + p("carbon both", T.rearWing) + p("wv", T.rearWing) + DT.rearWing + DT.rearFlaps.map(slide("rear")).join("") + DT.flapBrackets + DT.flapRod + twice(p("plate", T.rearEndplate)) + DT.rearEndplate + `<path class="panelT" d="M3595 0C3600 -34 3650 -42 3700 -40C3760 -36 3820 -18 3837 0C3820 18 3760 36 3700 40C3650 42 3600 34 3595 0Z"/>`),
].join("\n");

const grad = (i: string, a: number, b: number, stops: [number, string][]) => `<linearGradient id="${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${a}" y2="${b}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
export const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
${grad("gPanel", -980, -80, [[0, "#b1bcc9"], [.3, "#8894a2"], [.62, "#626e7c"], [1, "#3f4954"]])}
${grad("gCarbonT", -950, 950, [[0, "#3f4853"], [.5, "#5f6a78"], [1, "#3f4853"]])}
${grad("gPanelT", -720, 720, [[0, "#48525e"], [.3, "#75818f"], [.5, "#a6b1be"], [.7, "#75818f"], [1, "#48525e"]])}
<linearGradient id="tyreT"><stop stop-color="#0b0c0f"/><stop offset=".25" stop-color="#22262c"/><stop offset=".5" stop-color="#3b414b"/><stop offset=".75" stop-color="#22262c"/><stop offset="1" stop-color="#0b0c0f"/></linearGradient><linearGradient id="gRecess" gradientUnits="userSpaceOnUse" x1="1010" x2="1230" y1="0" y2="0"><stop stop-color="#2b333d" stop-opacity="0"/><stop offset="1" stop-color="#2b333d"/></linearGradient>
<linearGradient id="gFlap"><stop stop-color="#8d99a8"/><stop offset=".5" stop-color="#66717f"/><stop offset="1" stop-color="#434d59"/></linearGradient><linearGradient id="gFlapF" x2=".6" y2=".4"><stop stop-color="#7d8998"/><stop offset="1" stop-color="#47515d"/></linearGradient>
<linearGradient id="gCarbon" x2="0" y2="1"><stop stop-color="#5f6a78"/><stop offset="1" stop-color="#363e49"/></linearGradient>
<linearGradient id="gPlate" x2=".35" y2="1"><stop stop-color="#808c9a"/><stop offset=".55" stop-color="#56616e"/><stop offset="1" stop-color="#3b444f"/></linearGradient>
<linearGradient id="gHalo" x2="0" y2="1"><stop stop-color="#8a96a4"/><stop offset=".5" stop-color="#4d5763"/><stop offset="1" stop-color="#343c46"/></linearGradient>
<radialGradient id="gHelmet" cx=".45" cy=".25" r=".8"><stop stop-color="#e3e9f0"/><stop offset=".55" stop-color="#9aa5b2"/><stop offset="1" stop-color="#46505c"/></radialGradient>
<radialGradient id="shadow"><stop stop-color="#000" stop-opacity=".75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<radialGradient id="gt"><stop offset=".64" stop-color="#0e0f12"/><stop offset=".84" stop-color="#202329"/><stop offset="1" stop-color="#0d0e11"/></radialGradient>
<linearGradient id="w1" x1=".15" x2=".85" y2="1"><stop stop-color="#76818f"/><stop offset=".45" stop-color="#3d4550"/><stop offset="1" stop-color="#1c2026"/></linearGradient>
<linearGradient id="w2" x1=".15" x2=".85" y2="1"><stop stop-color="#0c0e11"/><stop offset=".6" stop-color="#20252c"/><stop offset="1" stop-color="#4a535f"/></linearGradient>
<linearGradient id="w3" x1=".2" x2=".8" y2="1"><stop stop-color="#e6ebf1"/><stop offset=".5" stop-color="#98a3b0"/><stop offset="1" stop-color="#4a535f"/></linearGradient>
<filter id="b40" color-interpolation-filters="sRGB" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="34"/></filter><filter id="b18" color-interpolation-filters="sRGB" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="16"/></filter>
<linearGradient id="sideWall" x2="0" y2="1"><stop stop-color="#000" stop-opacity=".0"/><stop offset=".5" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
<clipPath id="cEnd"><path transform="translate(3400 0)" d="${path(ENDPLATE)}"/></clipPath>${clip("cBody", S.body)}${clip("cCover", S.cover)}${clip("cPod", S.pod)}${clip("cPods", T.pods)}${clip("cUnder", S.undercut)}${clip("cInlet", S.inlet)}${clip("cBodyT", T.body)}${Win.defs}
<pattern id="weave" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 0H7V7H0ZM7 7H14V14H7Z" fill="#000" opacity=".11"/><path d="M1 7L7 1M8 14L14 8M8 6L13 1M1 13L6 8" stroke="#fff" stroke-width="1.2" opacity=".07"/></pattern>
<filter id="bU" filterUnits="userSpaceOnUse" x="900" y="-560" width="1500" height="560" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="16"/></filter><linearGradient id="gUnder" gradientUnits="userSpaceOnUse" x1="1120" x2="2100" y1="0" y2="0"><stop stop-color="#9fb0c4" stop-opacity="0"/><stop offset=".35" stop-color="#9fb0c4"/><stop offset=".75" stop-color="#9fb0c4"/><stop offset="1" stop-color="#9fb0c4" stop-opacity="0"/></linearGradient><linearGradient id="gPodEdge" gradientUnits="userSpaceOnUse" x1="1092" x2="3000" y1="0" y2="0"><stop stop-color="#c3cdd8"/><stop offset=".4" stop-color="#b4bfcc" stop-opacity=".75"/><stop offset="1" stop-color="#b4bfcc" stop-opacity=".25"/></linearGradient><linearGradient id="gHaloT" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-320" y2="320"><stop stop-color="#4b5664"/><stop offset=".5" stop-color="#8592a2"/><stop offset="1" stop-color="#4b5664"/></linearGradient>
<radialGradient id="gLip" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="224"><stop offset=".7" stop-color="#2a3038"/><stop offset=".8" stop-color="#525d6a"/><stop offset=".9" stop-color="#6a7685"/><stop offset="1" stop-color="#3e4752"/></radialGradient><linearGradient id="gLipL" x1=".2" x2=".8" y2="1"><stop stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient><radialGradient id="gWell" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="158"><stop offset=".4" stop-color="#14171c"/><stop offset="1" stop-color="#050608"/></radialGradient>
</defs></svg>`;
export const css = `
.car svg{display:block;width:100%;height:auto}.car svg *{vector-effect:non-scaling-stroke}.car [data-part=y] *,.car [data-part=x] *{vector-effect:non-scaling-stroke}
.panel,.panelT,.carbon,.plate,.halo,.helmet,.ridge,.dark{stroke-linejoin:round}
.stay{vector-effect:none!important;stroke:#39414c;stroke-width:22}.panel{fill:url(#gPanel);stroke:#b4bfcc;stroke-width:1.2}.panelT{fill:url(#gPanelT);stroke:#b4bfcc;stroke-width:1.1}.ridge{fill:#7b8795;fill-opacity:.55;stroke:#c3cdd8;stroke-width:.8}
.carbon{fill:url(#gCarbon);stroke:#8792a0;stroke-width:1}.carbon.both{fill:url(#gCarbonT)}.dark{fill:#2a313a;stroke:#7d8793;stroke-width:.8}.recess{fill:url(#gRecess)}.ns{stroke:none}.edge{fill:none;stroke:#b4bfcc;stroke-width:1.2}.plate{fill:url(#gPlate);stroke:#dfe6ee;stroke-width:1.4}
.halo{fill:url(#gHalo);stroke:#c3cdd8;stroke-width:1.1}.helmet{fill:url(#gHelmet);stroke:#eef1f5;stroke-width:1}.visor{fill:#0b0d10;stroke:#59626d;stroke-width:.8}.hole{fill:#050607;stroke:#9aa5b2;stroke-width:1}
.podedge{fill:none;stroke:url(#gPodEdge);stroke-width:1.2}.podlow{fill:none;stroke:#8f9bab;stroke-width:1;opacity:.75}.haloT{fill:url(#gHaloT);stroke:#c3cdd8;stroke-width:1.1;stroke-linejoin:round}
.hi{fill:none;stroke:#e8eef5;stroke-width:1.2;opacity:.35}.slot{fill:none;stroke:#aab5c1;stroke-width:1}.tt{stroke:#b4bdc8;stroke-width:1.2}.gd{stroke:rgba(255,255,255,.25)}
.ln{fill:none;stroke:#ccd5df;stroke-width:.8;opacity:.55}.f{opacity:.35}.whl .ln,.tln .ln{stroke:#8f98a3;opacity:.6}.whl .f,.tln .f{opacity:.35}.nib path{fill:none;stroke:#8f98a3;stroke-width:.7;opacity:.5}.mrk path{fill:none;stroke:#eef1f5;stroke-width:1.1;opacity:.7}.vlv rect{fill:#aeb7c2;stroke:#0b0d10;stroke-width:.7}.vlv path{stroke:#0b0d10;stroke-width:.7}
.rb{fill:url(#gt);stroke:#b4bdc8;stroke-width:1.3}.fls{fill:#8f98a3;opacity:.6}.flg{fill:url(#w1);stroke:#b4bdc8;stroke-width:1}.dsh{fill:url(#w2);stroke:#59626d;stroke-width:.8}.pip{fill:#0b0d10;stroke:#7d8691;stroke-width:.7}.stp{fill:#0a0c0f}.wal{fill:#6d7886}.rec{fill:#08090b}
.drm{fill:#191d23;stroke:#4d555f;stroke-width:.8}.d2{fill:#101317}.vnt{fill:none;stroke:#59626d;stroke-width:1.1}.shd{display:none}.fce{fill:url(#w1);stroke:#a3adb8;stroke-width:.8}.glw{fill:none;stroke:#fff;stroke-width:2;opacity:.1}.rdg{fill:none;stroke:#e4eaf1;stroke-width:.8;opacity:.5}
.hub{fill:#14171c;stroke:#a3adb8;stroke-width:.8}.nut{fill:url(#w3)}.nt2{fill:#191d23;stroke:#7d8691;stroke-width:.7}.tab{fill:#7d8896}.axl{fill:url(#w3)}.sok{fill:#0a0c0f}
.cut{fill:none;stroke:#07090b;stroke-width:2.2;opacity:.6}.cut2{fill:none;stroke:#040506;stroke-width:3.4}.bt{opacity:var(--bt,.4)}.bt circle{fill:#080a0d}
.slit{fill:#050607;stroke:#98a3b0;stroke-width:.8}.lens{fill:#05070a;stroke:#b4bfcc;stroke-width:.8}.wire{fill:none;stroke:#b4bfcc;stroke-width:1.6}.sensor{fill:#191d23;stroke:#a3adb8;stroke-width:.8}.glint{fill:none;stroke:#f2f6fa;stroke-width:1;opacity:.45}
.plank{fill:#3a3027;stroke:#8a7a68;stroke-width:.7}.vane{fill:url(#gPlate);stroke:#b4bfcc;stroke-width:.9}.shade{fill:#07080a;opacity:.4}.fd{fill:none;stroke:#dfe6ee;stroke-width:1;opacity:.6}.lt{fill:#ff5a52}
.arm{fill:url(#gCarbon);stroke:#aab5c1;stroke-width:.9}.arm.lo{fill:#2d343e;stroke:#7d8793}.shaft{fill:#4d5763;stroke:#b4bfcc;stroke-width:.8}.dark2{fill:#20262d;stroke:#56606b;stroke-width:.8}.belt{fill:none;stroke:#59636f;stroke-width:4}
[data-part=rear-wheel]{opacity:var(--wheel,1)}.ridgeline{fill:none;stroke:#dfe6ee;stroke-width:.8;opacity:.4}.boot{fill:#090c10;fill-opacity:.8;stroke:#c3cdd8;stroke-opacity:.45;stroke-width:.9}.flap{fill:url(#gFlap);stroke:#b4bfcc;stroke-width:1}.flapF{fill:url(#gFlapF);stroke:#b4bfcc;stroke-width:1}.flapon{fill:#ffd24a;fill-opacity:.82;stroke:#fff;stroke-width:1.1}
.wheelr{fill:#20252d;stroke:#b4bfcc;stroke-width:1}.screen{fill:#0b1a2a;stroke:#7d8998;stroke-width:.7}.bt2{fill:#8792a0}.glass{fill:#9fb0c2;stroke:#dfe6ee;stroke-width:.7}
.wv{fill:url(#weave);stroke:none;opacity:calc(var(--bt,.4)*2.5)}.edgelip{vector-effect:none!important;fill:none;stroke:#e8eef5;stroke-opacity:.13;stroke-width:17}.bracket{fill:#7d8998;stroke:#dfe6ee;stroke-width:.7}.pins{opacity:var(--bt,.4)}.pins circle{fill:#000}.latch{opacity:calc(var(--bt,.4)*2.5)}.staywire{fill:none;stroke:#aab5c1;stroke-width:1.1;opacity:.75}.raised{fill:#fff;fill-opacity:.045;stroke:#dfe6ee;stroke-opacity:.35;stroke-width:.8}.sliplip{fill:none;stroke:#e8eef5;stroke-width:.8;opacity:.4}.foot{fill:#39414c;stroke:#b4bfcc;stroke-width:.7}.inletrim{fill:none;stroke:#dfe6ee;stroke-width:1.3;opacity:.8}
.lip{fill:url(#gLip)}.lipin{fill:none}.lipe{fill:url(#gLipL);stroke:#a3adb8;stroke-width:.9}.well{fill:url(#gWell);stroke:#59626d;stroke-width:.8}
${Win.css}`.replace(/stroke-width:([\d.]+)/g, "stroke-width:calc(var(--k,1)*$1px)");
export const svgSide = `<svg viewBox="-1420 -1150 5740 1260" role="img" aria-label="Generic 2026 Formula 1 car from the side, nose on the left"><g id="carSide">${side()}</g></svg>`;
export const svgTop = `<svg viewBox="-1420 -1040 5740 2080" role="img" aria-label="Generic 2026 Formula 1 car from above, nose on the left"><g id="carTop">${top()}</g></svg>`;
