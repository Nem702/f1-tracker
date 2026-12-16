// Draws the whole car, side and top, into whole-car.html. Run: node whole-car.mjs
// Style "Blueprint inside": Corner / Straight mode moves both wings, See-through opens the windows.
import { writeFileSync } from "node:fs";
import { S, T, FLAPS, checks } from "./car-shapes.mjs";
import { PYLON, ENDPLATE, path, smooth } from "./rear-wing.mjs";
import { wheel, frontWheel } from "./wheel.mjs";
import * as Win from "./windows.mjs";
import { checks as wingChecks } from "./front-wing.mjs";
import { checks as powerChecks } from "./power-unit.mjs";
import { WHEEL_Z, WHEEL_RANGE, GROUND_Z } from "./rule-boxes.mjs";
import { side as DS, top as DT, detailChecks } from "./car-details.mjs";
const bad = [...checks(), ...detailChecks(), ...wingChecks(), ...powerChecks()].filter((x) => !x.ok);
for (const a of ["front", "rear"]) if (WHEEL_Z[a] < WHEEL_RANGE[a][0] || WHEEL_Z[a] > WHEEL_RANGE[a][1]) bad.push({ name: `${a} wheel height` });
if (bad.length) throw new Error("rulebook check failed: " + bad.map((x) => x.name).join(", "));

const p = (cls, s, extra = "") => `<path class="${cls}" d="${s.d}" ${extra}/>`;
const id = (name, inner) => `<g data-part="${name}">${inner}</g>`;
const clip = (n, s) => `<clipPath id="${n}"><path d="${s.d}"/></clipPath>`;
const rear = (inner) => `<g transform="translate(3400 0)">${inner}</g>`;
const at = (x, z, inner) => `<g transform="translate(${x} ${-z})">${inner}</g>`;

export const side = () => [
  `<ellipse cx="1500" cy="46" rx="2850" ry="26" fill="url(#shadow)"/><line class="gd" x1="-1500" x2="4400" y1="40" y2="40"/>`,
  id("keel", p("dark", S.keel) + p("dark", S.splitter)),
  id("exhaust", p("carbon", S.exhaust)),
  id("diffuser", p("carbon", S.diffuser) + DS.diffuser),
  id("tail", p("carbon", S.tail) + DS.tail),
  id("rear-pylon", rear(`<path class="carbon" d="${path(PYLON)}"/>`) + `<path class="carbon" d="M3642 -890C3652 -838 3640 -786 3604 -759H3762C3728 -786 3714 -838 3730 -890Z"/><path class="panel" d="${smooth(S.wingPod.pts)}"/>` + DS.rearPod),
  id("floor", p("dark", S.underfloor) + DS.floor),
  id("front-wing", p("carbon", S.pylon) + p("carbon", S.frontWing) + DS.frontWing),
  id("fin", p("panel", S.fin)),
  id("headrest", p("dark", S.headrest) + DS.headrest),
  id("helmet", p("helmet", S.helmet) + p("visor", S.visor) + DS.helmet),
  id("halo", p("halo", S.halo) + DS.haloPillar + DS.halo),
  id("chassis", p("panel", S.body) + `<g clip-path="url(#cBody)"><path d="M-1300 -120V-185C-900 -215 -300 -330 300 -380C700 -408 1000 -400 2000 -400V0H-1300Z" fill="#05070a" opacity=".5" filter="url(#b40)"/><path d="M-1240 -200C-900 -330 -300 -530 200 -594L800 -636H1520" class="hi"/></g>` + DS.nose),
  id("engine-cover", p("panel ns", S.cover) + `<g clip-path="url(#cCover)"><path d="M2080 -520C2400 -600 2850 -540 3360 -420V-60H2080Z" fill="#05070a" opacity=".6" filter="url(#b40)"/><path d="M1960 -930C2300 -925 2700 -800 3340 -520" class="hi"/></g>` + DS.cover + p("edge", S.coverEdge) + p("hole", S.airbox) + DS.airbox + DS.ear),
  id("camera", p("carbon", S.camStem) + p("carbon", S.camera) + DS.camera),
  p("recess", S.undercut, `filter="url(#b18)"`),
  `<g clip-path="url(#cUnder)"><path d="M1120 -380C1300 -330 1440 -230 1600 -150C1760 -90 1900 -80 2100 -78" fill="none" stroke="url(#gUnder)" stroke-width="46" opacity=".2" filter="url(#bU)"/><path d="M1104 -112C1300 -124 1600 -104 1960 -84" fill="none" stroke="url(#gUnder)" stroke-width="22" opacity=".34" filter="url(#bU)"/></g>`,
  id("mirror-stay", p("carbon", S.mirrorStay) + DS.mirrorStay),
  id("sidepod", p("hole ns", S.inlet) + p("panel ns", S.pod) + p("podedge", S.podTop) + p("podlow", S.podLow) + `<g clip-path="url(#cPod)"><path d="M1100 -470C1500 -420 1900 -300 2300 -190C2600 -120 2900 -90 3100 -80V-40H1100Z" fill="#05070a" opacity=".62" filter="url(#b40)"/><path d="M1190 -575C1600 -570 2100 -500 2500 -370C2750 -280 2950 -180 3060 -110" class="hi"/><path d="M1200 -500C1600 -500 2100 -420 2600 -230C2800 -150 3000 -60 3200 40" stroke="#b9c8da" stroke-width="60" fill="none" opacity=".12" filter="url(#b40)"/></g>` + DS.pod + Win.engine()),
  id("mirror", p("panel", S.mirror) + DS.mirror),
  id("floor-edge", p("carbon", S.floorEdge) + DS.floorEdge),
  id("floor-board", p("dark ns", S.floorBoard) + DS.floorBoard),
  id("rear-wheel", at(3400, WHEEL_Z.rear, wheel())),
  id("front-wheel", at(0, WHEEL_Z.front, frontWheel())),
  id("rear-endplate", rear(`<path class="plate" d="${path(ENDPLATE)}"/>`) + DS.rearEndplate + Win.rear()),
  id("front-endplate", p("carbon", S.footplate) + p("plate", S.endplate) + p("carbon", S.diveplane) + DS.frontEndplate + Win.front()),
].join("\n");
// The approved picture has the rear tyre in front of the endplate: keep that order.
const order = (svg) => {
  const a = svg.indexOf('<g data-part="rear-wheel">'), b = svg.indexOf('<g data-part="front-wheel">'), c = svg.indexOf('<g data-part="rear-endplate">'), d = svg.indexOf('<g data-part="front-endplate">');
  return svg.slice(0, a) + svg.slice(c, d) + svg.slice(a, c) + svg.slice(d);
};

// Tilt the car so both tyres stand on a level road.
const RAKE = (Math.atan2(GROUND_Z.front - GROUND_Z.rear, 3400) * 180) / Math.PI;
const stand = (svg) => { const i = svg.indexOf("\n"); return `${svg.slice(0, i)}<g transform="rotate(${-RAKE.toFixed(3)} 0 ${-GROUND_Z.front})">${svg.slice(i)}</g>`; };

const twice = (inner) => `${inner}<g transform="scale(1 -1)">${inner}</g>`;
const tyre = (x, R, y, w, duct) => `<rect x="${x - R}" y="${y}" width="${2 * R}" height="${w}" rx="46" fill="url(#tyreT)" class="tt"/>${DT.tyre(x, y, w)}${duct(x, y)}<path class="ln" d="M${x - R + 8} ${y + 44}H${x + R - 8}M${x - R + 8} ${y + w - 44}H${x + R - 8}"/>`;
const arm = (pts, w) => `<path d="M${pts.map((q) => q.join(" ")).join("L")}" fill="none" stroke="#8793a1" stroke-width="${w + 5}" stroke-linejoin="round"/><path d="M${pts.map((q) => q.join(" ")).join("L")}" fill="none" stroke="#20252d" stroke-width="${w}" stroke-linejoin="round"/>`;
const flapLine = (s) => p("cut2", s) + p("ln", s);
export const top = () => [
  id("floor", p("carbon", T.floor) + DT.floor),
  id("suspension", DT.boardStay + DT.suspension),
  id("tail", p("carbon", T.tail) + DT.tail),
  id("floor-board", DT.board),
  id("front-wing", p("carbon", T.frontWing) + twice(FLAPS.front.map(flapLine).join("")) + twice(p("carbon", T.footplate) + p("carbon", T.diveplane) + p("plate", T.endplate)) + DT.frontWing + DT.footplate),
  id("sidepods", p("panelT", T.pods) + `<g clip-path="url(#cPods)">${twice(`<path d="M1100 560C1500 640 1900 560 2300 420C2700 280 3000 190 3360 150V760H1100Z" fill="#05070a" opacity=".5" filter="url(#b40)"/><path d="${T.podCrease.d}" transform="scale(1 -1)" class="hi"/>`)}</g>` + twice(p("hole", T.podInlet)) + DT.pods + DT.podGully + DT.podInlet),
  id("chassis", p("panelT", T.body) + `<g clip-path="url(#cBodyT)">${twice(`<path d="M-1240 96C-700 100 -100 130 500 180C900 222 1300 300 1950 330V420H-1240Z" fill="#05070a" opacity=".55" filter="url(#b18)"/>`)}</g>` + DT.nose),
  id("engine-cover", p("panelT", T.cover) + p("ridge", T.spine) + DT.cover + p("hole", T.airbox)),
  id("cockpit", p("hole", T.cockpit) + p("dark", T.headrest) + DT.cockpit + p("helmet", T.helmet) + DT.helmet),
  id("halo", p("haloT", T.haloBar) + p("haloT", T.halo) + DT.halo),
  id("camera", p("carbon", T.camera) + [-34, 0, 34].map((y) => `<circle class="hole" cx="2042" cy="${y}" r="6"/>`).join("")),
  id("mirrors", twice(`<path d="M1110 250L1120 480" class="stay"/>` + p("panelT", T.mirror)) + DT.mirror),
  id("wheels", twice(tyre(0, 352, 670, 280, DT.frontDuct) + tyre(3400, 355, 575, 375, DT.duct))),
  id("rear-wing", p("carbon", T.rearWing) + FLAPS.rear.map((x) => `<path class="cut2" d="M${x} -535V535"/>`).join("") + DT.rearWing + twice(p("plate", T.rearEndplate)) + DT.rearEndplate + `<path class="panelT" d="M3595 0C3600 -34 3650 -42 3700 -40C3760 -36 3810 -18 3824 0C3810 18 3760 36 3700 40C3650 42 3600 34 3595 0Z"/>`),
].join("\n");

const grad = (i, a, b, stops) => `<linearGradient id="${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${a}" y2="${b}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
export const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
${grad("gPanel", -980, -80, [[0, "#6b7786"], [.3, "#4d5866"], [.62, "#333b46"], [1, "#171b21"]])}
${grad("gPanelT", -720, 720, [[0, "#262c35"], [.3, "#46505d"], [.5, "#697584"], [.7, "#46505d"], [1, "#262c35"]])}
<linearGradient id="tyreT"><stop stop-color="#0b0c0f"/><stop offset=".25" stop-color="#22262c"/><stop offset=".5" stop-color="#3b414b"/><stop offset=".75" stop-color="#22262c"/><stop offset="1" stop-color="#0b0c0f"/></linearGradient><linearGradient id="gRecess" gradientUnits="userSpaceOnUse" x1="1010" x2="1230" y1="0" y2="0"><stop stop-color="#07090b" stop-opacity="0"/><stop offset="1" stop-color="#07090b"/></linearGradient>
<linearGradient id="gCarbon" x2="0" y2="1"><stop stop-color="#343b45"/><stop offset="1" stop-color="#14171b"/></linearGradient>
<linearGradient id="gPlate" x2=".35" y2="1"><stop stop-color="#465264"/><stop offset=".55" stop-color="#252c37"/><stop offset="1" stop-color="#151920"/></linearGradient>
<linearGradient id="gHalo" x2="0" y2="1"><stop stop-color="#5b6674"/><stop offset=".5" stop-color="#20252c"/><stop offset="1" stop-color="#0d0f12"/></linearGradient>
<radialGradient id="gHelmet" cx=".45" cy=".25" r=".8"><stop stop-color="#e3e9f0"/><stop offset=".55" stop-color="#9aa5b2"/><stop offset="1" stop-color="#46505c"/></radialGradient>
<radialGradient id="shadow"><stop stop-color="#000" stop-opacity=".75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<radialGradient id="gt"><stop offset=".64" stop-color="#0e0f12"/><stop offset=".84" stop-color="#202329"/><stop offset="1" stop-color="#0d0e11"/></radialGradient>
<linearGradient id="w1" x1=".15" x2=".85" y2="1"><stop stop-color="#76818f"/><stop offset=".45" stop-color="#3d4550"/><stop offset="1" stop-color="#1c2026"/></linearGradient>
<linearGradient id="w2" x1=".15" x2=".85" y2="1"><stop stop-color="#0c0e11"/><stop offset=".6" stop-color="#20252c"/><stop offset="1" stop-color="#4a535f"/></linearGradient>
<linearGradient id="w3" x1=".2" x2=".8" y2="1"><stop stop-color="#e6ebf1"/><stop offset=".5" stop-color="#98a3b0"/><stop offset="1" stop-color="#4a535f"/></linearGradient>
<filter id="b40" color-interpolation-filters="sRGB" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="34"/></filter><filter id="b18" color-interpolation-filters="sRGB" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="16"/></filter>
<linearGradient id="sideWall" x2="0" y2="1"><stop stop-color="#000" stop-opacity=".0"/><stop offset=".5" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
<clipPath id="cEnd"><path transform="translate(3400 0)" d="${path(ENDPLATE)}"/></clipPath>${clip("cBody", S.body)}${clip("cCover", S.cover)}${clip("cPod", S.pod)}${clip("cPods", T.pods)}${clip("cUnder", S.undercut)}${clip("cBodyT", T.body)}${Win.defs}
<filter id="bU" filterUnits="userSpaceOnUse" x="900" y="-560" width="1500" height="560" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="16"/></filter><linearGradient id="gUnder" gradientUnits="userSpaceOnUse" x1="1120" x2="2100" y1="0" y2="0"><stop stop-color="#9fb0c4" stop-opacity="0"/><stop offset=".35" stop-color="#9fb0c4"/><stop offset=".75" stop-color="#9fb0c4"/><stop offset="1" stop-color="#9fb0c4" stop-opacity="0"/></linearGradient><linearGradient id="gPodEdge" gradientUnits="userSpaceOnUse" x1="1092" x2="3000" y1="0" y2="0"><stop stop-color="#c3cdd8"/><stop offset=".4" stop-color="#b4bfcc" stop-opacity=".75"/><stop offset="1" stop-color="#b4bfcc" stop-opacity=".25"/></linearGradient><linearGradient id="gHaloT" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-320" y2="320"><stop stop-color="#4b5664"/><stop offset=".5" stop-color="#8592a2"/><stop offset="1" stop-color="#4b5664"/></linearGradient>
<radialGradient id="gLip" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="224"><stop offset=".7" stop-color="#1a1e24"/><stop offset=".8" stop-color="#39414c"/><stop offset=".9" stop-color="#4c5664"/><stop offset="1" stop-color="#2a3039"/></radialGradient><linearGradient id="gLipL" x1=".2" x2=".8" y2="1"><stop stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient><radialGradient id="gWell" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="158"><stop offset=".4" stop-color="#14171c"/><stop offset="1" stop-color="#050608"/></radialGradient>
</defs></svg>`;
export const css = `
.car svg{display:block;width:100%;height:auto}.car svg *{vector-effect:non-scaling-stroke}.car [data-part=y] *,.car [data-part=x] *{vector-effect:non-scaling-stroke}
.panel,.panelT,.carbon,.plate,.halo,.helmet,.ridge,.dark{stroke-linejoin:round}
.car svg .stay{vector-effect:none;stroke:#39414c;stroke-width:22}.panel{fill:url(#gPanel);stroke:#b4bfcc;stroke-width:1.2}.panelT{fill:url(#gPanelT);stroke:#b4bfcc;stroke-width:1.1}.ridge{fill:#7b8795;fill-opacity:.55;stroke:#c3cdd8;stroke-width:.8}
.carbon{fill:url(#gCarbon);stroke:#8792a0;stroke-width:1}.dark{fill:#0c0e11;stroke:#59626d;stroke-width:.8}.recess{fill:url(#gRecess)}.ns{stroke:none}.edge{fill:none;stroke:#b4bfcc;stroke-width:1.2}.plate{fill:url(#gPlate);stroke:#dfe6ee;stroke-width:1.4}
.halo{fill:url(#gHalo);stroke:#c3cdd8;stroke-width:1.1}.helmet{fill:url(#gHelmet);stroke:#eef1f5;stroke-width:1}.visor{fill:#0b0d10;stroke:#59626d;stroke-width:.8}.hole{fill:#050607;stroke:#9aa5b2;stroke-width:1}
.podedge{fill:none;stroke:url(#gPodEdge);stroke-width:1.2}.podlow{fill:none;stroke:#8f9bab;stroke-width:1;opacity:.75}.haloT{fill:url(#gHaloT);stroke:#c3cdd8;stroke-width:1.1;stroke-linejoin:round}
.hi{fill:none;stroke:#e8eef5;stroke-width:1.2;opacity:.35}.slot{fill:none;stroke:#aab5c1;stroke-width:1}.tt{stroke:#b4bdc8;stroke-width:1.2}.gd{stroke:rgba(255,255,255,.25)}
.ln{fill:none;stroke:#8f98a3;stroke-width:.8;opacity:.6}.f{opacity:.35}.nib path{fill:none;stroke:#8f98a3;stroke-width:.7;opacity:.5}.mrk path{fill:none;stroke:#eef1f5;stroke-width:1.1;opacity:.7}.vlv rect{fill:#aeb7c2;stroke:#0b0d10;stroke-width:.7}.vlv path{stroke:#0b0d10;stroke-width:.7}
.rb{fill:url(#gt);stroke:#b4bdc8;stroke-width:1.3}.fls{fill:#eef1f5}.flg{fill:url(#w1);stroke:#b4bdc8;stroke-width:1}.dsh{fill:url(#w2);stroke:#59626d;stroke-width:.8}.pip{fill:#0b0d10;stroke:#7d8691;stroke-width:.7}.stp{fill:#0a0c0f}.wal{fill:#6d7886}.rec{fill:#08090b}
.drm{fill:#191d23;stroke:#4d555f;stroke-width:.8}.d2{fill:#101317}.vnt{fill:none;stroke:#59626d;stroke-width:1.1}.shd{display:none}.fce{fill:url(#w1);stroke:#a3adb8;stroke-width:.8}.glw{fill:none;stroke:#fff;stroke-width:2;opacity:.1}.rdg{fill:none;stroke:#e4eaf1;stroke-width:.8;opacity:.5}
.hub{fill:#14171c;stroke:#a3adb8;stroke-width:.8}.nut{fill:url(#w3)}.nt2{fill:#191d23;stroke:#7d8691;stroke-width:.7}.tab{fill:#7d8896}.axl{fill:url(#w3)}.sok{fill:#0a0c0f}
.cut{fill:none;stroke:#07090b;stroke-width:2.2;opacity:.8}.cut2{fill:none;stroke:#040506;stroke-width:3.4}.bt{opacity:var(--bt,.5)}.bt circle{fill:#080a0d}
.slit{fill:#050607;stroke:#98a3b0;stroke-width:.8}.lens{fill:#05070a;stroke:#b4bfcc;stroke-width:.8}.wire{fill:none;stroke:#b4bfcc;stroke-width:1.6}.sensor{fill:#191d23;stroke:#a3adb8;stroke-width:.8}.glint{fill:none;stroke:#f2f6fa;stroke-width:1;opacity:.45}
.plank{fill:#3a3027;stroke:#8a7a68;stroke-width:.7}.vane{fill:url(#gPlate);stroke:#b4bfcc;stroke-width:.9}.shade{fill:#07080a;opacity:.4}.fd{fill:none;stroke:#dfe6ee;stroke-width:1;opacity:.6}.lt{fill:#ff5a52}
.arm{fill:url(#gCarbon);stroke:#aab5c1;stroke-width:.9}.arm.lo{fill:#0f1216;stroke:#69737f}.shaft{fill:#59636f;stroke:#b4bfcc;stroke-width:.8}.dark2{fill:#12151a;stroke:#3d454f;stroke-width:.8}.belt{fill:none;stroke:#59636f;stroke-width:4}
.wheelr{fill:#20252d;stroke:#b4bfcc;stroke-width:1}.screen{fill:#0b1a2a;stroke:#7d8998;stroke-width:.7}.bt2{fill:#8792a0}.glass{fill:#9fb0c2;stroke:#dfe6ee;stroke-width:.7}
.lip{fill:url(#gLip)}.lipin{fill:none}.lipe{fill:url(#gLipL);stroke:#a3adb8;stroke-width:.9}.well{fill:url(#gWell);stroke:#59626d;stroke-width:.8}
${Win.css}`.replace(/stroke-width:([\d.]+)/g, "stroke-width:calc(var(--k,1)*$1px)");
export const svgSide = `<svg viewBox="-1420 -1150 5740 1260" role="img" aria-label="Generic 2026 Formula 1 car from the side, nose on the left"><g id="carSide">${stand(order(side()))}</g></svg>`;
export const svgTop = `<svg viewBox="-1420 -1040 5740 2080" role="img" aria-label="Generic 2026 Formula 1 car from above, nose on the left"><g id="carTop">${top()}</g></svg>`;
const close = (ref, box, label) => `<figure class="close"><figcaption>${label}</figcaption><svg viewBox="${box}" role="img" aria-label="${label}, close up"><use href="#${ref}"/></svg></figure>`;

const names = [["Air intake", 2170, 845], ["Fuel tank", 2040, 590], ["Battery", 1650, 400], ["Electric", 2150, 470], ["motor", 2150, 410], ["Engine", 2490, 540], ["Turbo", 2985, 530]];
export const inside = `<figure class="close"><figcaption>Under the engine cover</figcaption><svg viewBox="1470 -1010 1640 1010" role="img" aria-label="Under the engine cover: battery low behind the driver, then the electric motor, then the engine with the turbo behind it. The fuel tank sits above the battery."><use href="#carSide"/><g class="names x"><path class="lead" d="M2150 -396V-316M2930 -512L2886 -440"/>${names.map(([t, x, z]) => `<text x="${x}" y="${-z}">${t}</text>`).join("")}</g></svg></figure>`;

export const controls = `<div class="bar"><div class="seg" role="group" aria-label="Wing mode"><button id="corner" aria-pressed="true">Corner mode</button><button id="straight" aria-pressed="false">Straight mode</button></div><button id="see" aria-pressed="true">See-through</button></div>`;
export const pageCss = `:root{color-scheme:dark}*{box-sizing:border-box;min-width:0}body{margin:0;background:#0a0a0c;color:#fff;font:16px/1.5 Inter,system-ui,sans-serif;overflow-x:clip}
main{max-width:1500px;margin:auto;padding:clamp(20px,3vw,40px) max(12px,2vw) 48px}h1{font-size:clamp(26px,3.4vw,40px);line-height:1.08;font-weight:600;letter-spacing:-.02em;margin:0 0 20px}
figure{margin:0 0 18px;border-radius:20px;overflow:hidden;border:1px solid rgba(255,255,255,.14);background:radial-gradient(80% 90% at 50% 0%,#232935,#121317)}figcaption{padding:14px 18px 0;color:#d3d8df;font-weight:600}
.names text{font-weight:600;font-size:34px;fill:#fff;text-anchor:middle;paint-order:stroke;stroke:#15489c;stroke-width:10px;vector-effect:none!important}.lead{fill:none;stroke:#fff;stroke-width:1.4}@media(max-width:700px){.names text{font-size:58px}}
h2{font-size:24px;line-height:1.15;font-weight:600;margin:40px 0 14px}main>figure:not(.close){--k:.8;--bt:0}@media(max-width:700px){figure{border-radius:14px}main>figure:not(.close){--k:.38}.close{--k:.75}}
.bar{position:sticky;top:10px;z-index:3;display:flex;flex-wrap:wrap;gap:8px 12px;margin:0 0 18px;width:fit-content;max-width:100%;padding:6px;border-radius:30px;background:rgba(24,24,28,.94);border:1px solid rgba(255,255,255,.16)}
button{font:inherit;font-size:15px;color:#fff;cursor:pointer;min-height:44px;border-radius:999px;padding:0 17px;border:0;background:none}.seg{display:flex}.seg [aria-pressed=true]{background:#ffd24a;color:#1a1500;font-weight:650}#see{border:1px solid rgba(255,255,255,.2)}#see[aria-pressed=true]{background:rgba(255,255,255,.16)}button:focus-visible{outline:2px solid #fff;outline-offset:2px}
@media(max-width:480px){.bar{width:100%;flex-wrap:nowrap;gap:4px}.bar button{font-size:13.5px;padding:0 9px;white-space:nowrap}.seg{flex:1}.seg button{flex:1 0 auto}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}
${css}`;
export const page = (title, about, body) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="claude:search" content="${about}">
<style>${pageCss}</style></head><body>${defs}<main class="car see" id="car"><h1>${title}</h1>${controls}
${body}</main><script>{${Win.script}}</script></body></html>`;
export { close };
if (process.argv[1]?.endsWith("whole-car.mjs")) {
  const html = page("2026 car, in detail", "A generic 2026 Formula 1 car drawn to scale in dark grey, from the side and from above, with close-ups. Switch between corner mode and straight mode to move the front and rear wing flaps together, and turn on See-through for blueprint windows into both wings.",
    `<figure><figcaption>Side</figcaption>${svgSide}</figure><figure><figcaption>Top</figcaption>${svgTop}</figure>
<h2>Close up, side</h2>${close("carSide", "-1340 -800 2000 920", "Front")}${close("carSide", "560 -1120 1960 1230", "Middle")}${inside}${close("carSide", "2180 -1060 2040 1170", "Rear")}
<h2>Close up, top</h2>${close("carTop", "-1340 -1000 2000 2000", "Front")}${close("carTop", "560 -1000 1960 2000", "Middle")}${close("carTop", "2240 -1000 1960 2000", "Rear")}`);
  writeFileSync(new URL("./whole-car.html", import.meta.url), html);
  console.log((html.length / 1024) | 0, "KB");
}
