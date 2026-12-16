// The blueprint windows: what See-through shows inside both endplates and under the engine cover.
// Blue always means "you're looking inside". Yellow parts move.
import * as F from "./front-wing.mjs";
import * as W from "./rear-wing.mjs";
import * as P from "./power-unit.mjs";
import { S } from "./car-shapes.mjs";
const { smooth, path } = W, p = (cls, d) => `<path class="${cls}" d="${d}"/>`;
const sheet = (x, z, w, h) => `<rect class="sheet" x="${x}" y="${z}" width="${w}" height="${h}"/><rect x="${x}" y="${z}" width="${w}" height="${h}" fill="url(#grid)"/>`;
const pin = (c, r, [x, z]) => `<circle class="${c}" cx="${x}" cy="${-z}" r="${r}"/>`;

/** Front: main plane, the two flaps on one axis, and the push rod from the nose. */
export const front = () => `<g class="x blue" clip-path="url(#cFront)">${sheet(-1060, -400, 720, 340)}
${p("noseline", S.body.d)}${p("thin", "M-1060 -262C-860 -320 -660 -392 -480 -440")}
<g class="bl">${p("", "M-842 -279H-838V-248H-842ZM-838 -276H-762V-251H-838ZM-762 -281H-744A9 9 0 0 1 -735 -272V-255A9 9 0 0 1 -744 -246H-762Z")}${p("", "M-735 -268H-716A6 6 0 0 1 -710 -262V-262A6 6 0 0 1 -716 -256H-735Z")}</g>${p("thin", "M-822 -276V-251M-778 -276V-251M-838 -263.5H-762")}
${p("cutaway", smooth(F.MAIN))}
<line class="rod" data-rod="front" x1="${F.ROD0[0]}" y1="${-F.ROD0[1]}" x2="${F.ROD1[0]}" y2="${-F.ROD1[1]}"/>
<g data-flaps="front">${p("mv", `M-742 -184C-734 -196 -730 -204 -729 -214A7 7 0 0 1 -715 -214C-714 -204 -708 -198 -698 -191Z`)}${p("mv", smooth(F.FLAP1))}${p("mv", smooth(F.FLAP2))}${pin("pin", 3.4, F.ROD1)}</g>
${pin("pin", 4, F.ROD0)}${pin("pin", 4.6, F.PIVOT)}</g>${p("rim x", S.endplate.d)}`;

/** Rear: the approved window, moved here from rear-end.mjs. X runs from the rear axle inside the group. */
const ROD0 = [416, 907], ROD1 = [455, 817];
export const rear = () => `<g class="x blue" clip-path="url(#cEnd)">${sheet(3520, -900, 660, 680)}
${p("bl", S.exhaust.d)}${p("bl", S.tail.d)}
<g transform="translate(3400 0)">${p("cutaway", path(W.PYLON))}${p("cutaway", smooth(W.BRACE))}${p("cutaway", "M242 -890C252 -838 240 -786 204 -759C250 -753 312 -748 362 -748C328 -786 314 -838 330 -890Z")}${p("cutaway", smooth(W.MAIN))}
<line class="rod" data-rod="rear" x1="${ROD0[0]}" y1="${-ROD0[1]}" x2="${ROD1[0]}" y2="${-ROD1[1]}"/>
<g data-flaps="rear">${p("mv", "M430 -774C442 -786 444 -804 446 -818A9.5 9.5 0 0 1 464 -818C466 -806 474 -796 492 -789Z")}${p("mv", smooth(W.FLAP1))}${p("mv", smooth(W.FLAP2))}${pin("pin", 4.5, ROD1)}</g>${pin("pin", 6, W.PIVOT)}
<g class="near"><path d="M488 -264C520 -420 560 -560 746 -606M506 -265C538 -414 580 -540 742 -584"/></g></g></g>${`<path class="rim x" transform="translate(3400 0)" d="${path(W.ENDPLATE)}"/>`}`;

const box = (cls, x, z0, z1, w, r = 4) => `<rect class="${cls}" x="${x}" y="${-z1}" width="${w}" height="${z1 - z0}" rx="${r}"/>`;
const many = (list, fn) => list.map(fn).join("");
/** Middle: battery, electric motor and engine, with the turbo, air duct and fuel tank around them. */
export const engine = () => {
  const { BATTERY, CELLS, ELECTRONICS: E, MOTOR: M, CYLINDERS: C } = P;
  return `<g class="x blue" clip-path="url(#cEngine)">${sheet(1490, -1000, 1900, 960)}
${p("ghost", S.podTop.d)}${p("ghost", S.podLow.d)}
<g data-inside="tank">${p("thin2", P.TANK.d)}${p("thin", "M1896 -560H2230M1858 -430H2230M2060 -718V-392")}</g>
${p("thin2", P.GEARBOX_CASE.d)}${p("thin", "M2940 -238V-40M3060 -300V-54M3180 -338V-72M2724 -140H3349")}
<g data-inside="air">${p("bl", P.DUCT.d)}${many(P.FILTER, ([a, b]) => p("thin", `M${a} -794L${a + 14} -940M${b} -772L${b + 18} -922`))}</g>
<g data-inside="engine">${p("cutaway", P.BLOCK.d)}${p("bl", P.PLENUM.d)}${many(C, (x) => p("bl", `M${x - 24} -336V-424H${x + 24}V-336Z`) + p("thin", `M${x} -340V-420`))}${p("bl", P.HEAD.d)}${p("bl", P.CAM_COVER.d)}
${many(C, (x) => box("bl", x - 15, 352, 378, 30, 5) + `<circle class="bl" cx="${x - 50}" cy="-364" r="3.5"/>`)}${p("thin", "M2304 -303H2664M2340 -490H2624")}
${many(P.PIPES.slice().reverse(), (s) => p("pipe", s.d))}${p("pipe", P.COLLECTOR.d)}${many(C, (x) => box("bl", x - 24, 286, 308, 48, 4))}<circle class="bl" cx="2300" cy="-90" r="22"/><circle class="pin" cx="2300" cy="-90" r="6"/>${p("thin", "M2266 -90H2718")}</g>
<g data-inside="turbo">${p("bl", P.TAILPIPE.d)}${box("bl", P.SHAFT[0], 320, 380, P.SHAFT[2], 6)}${p("bl", P.TURB_CASE.d)}${p("bl", P.COMP_CASE.d)}${p("thin", "M2756 -396H2790M2756 -304H2790M2854 -386H2896M2854 -312H2896M2772 -452V-250M2872 -434V-266")}</g>
<g data-inside="battery">${p("bl strong", BATTERY.d)}${many(CELLS, (c) => box("cell", c.x, c.z0, c.z1, c.w, 3))}${box("bl", E.x, E.z0, E.z1, E.w, 5)}${many([0, 1, 2, 3, 4], (i) => p("thin", `M${E.x + 14} ${-(116 + i * 20)}H${E.x + E.w - 14}`))}${box("bl", E.x + 16, 232, 316, 34, 3)}${box("bl", E.x + 62, 232, 316, 34, 3)}</g>
<g data-inside="motor">${p("wirew", "M2036 -330C2070 -376 2120 -370 2140 -306")}${p("motor", P.MOTOR_OUTLINE.d)}${many([0, 1, 2, 3, 4, 5, 6], (i) => p("coil", `M${2110 + i * 14.5} -298V-154`))}${p("bl", P.GEARS.d)}<circle class="bl" cx="2241" cy="-226" r="17"/><circle class="bl" cx="2241" cy="-90" r="20"/><circle class="bl" cx="2241" cy="-160" r="14"/></g>
</g>${p("rim x", S.engineWindow.d)}`;
};

export const defs = `<clipPath id="cEngine"><path d="${S.engineWindow.d}"/></clipPath><clipPath id="cFront"><path d="${S.endplate.d}"/></clipPath>
<pattern id="hatch" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="13" height="13" fill="#15489c"/><path d="M0 0V13" stroke="#fff" stroke-width="2.4" opacity=".8"/></pattern>
<pattern id="grid" width="46" height="46" patternUnits="userSpaceOnUse"><path d="M0 0H46M0 0V46" stroke="#fff" stroke-width="1.6" opacity=".16" fill="none"/></pattern>`;
export const css = `.car{--x:0}.car.see{--x:1}.x{opacity:var(--x);transition:opacity .3s}.sheet{fill:#15489c}.blue .noseline{fill:none;stroke:#fff;stroke-width:.9;opacity:.6}.blue .bl,.blue .bl path{fill:#15489c;stroke:#fff;stroke-width:1;stroke-opacity:.75}.blue .cutaway{fill:url(#hatch);stroke:#fff;stroke-width:1.3}.blue .mv{fill:#ffd24a;stroke:#fff;stroke-width:1.1}.blue .rod{stroke:#fff;stroke-width:2.2;stroke-linecap:round}.blue .pin{fill:#15489c;stroke:#fff;stroke-width:1.1}.blue .strong{stroke-width:1.6;stroke-opacity:1}.blue .cell{fill:#fff;fill-opacity:.2;stroke:#fff;stroke-width:.9;stroke-opacity:.85}.blue .motor{fill:#15489c;stroke:#fff;stroke-width:1.6}.blue .coil{fill:none;stroke:#fff;stroke-width:3;opacity:.55}.blue .pipe{fill:#2358b0;stroke:#fff;stroke-width:1}.blue .wirew{fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round}.blue .thin2{fill:none;stroke:#fff;stroke-width:.9;opacity:.6}.blue .ghost{fill:none;stroke:#fff;stroke-width:.9;stroke-dasharray:5 4;opacity:.5}.blue .thin{fill:none;stroke:#fff;stroke-width:.7;opacity:.5}.near path{fill:none;stroke:#fff;stroke-width:.9;stroke-dasharray:5 4;opacity:.6}.rim{fill:none;stroke:#fff;stroke-width:1.8}`;

/** Browser script: turns both sets of flaps together, in 0.4 s at most (C3.10.10, C3.11.6). */
export const script = `const A=${JSON.stringify({ front: { p: F.PIVOT, e: F.ROD1, d: F.STRAIGHT_DEG }, rear: { p: W.PIVOT, e: ROD1, d: W.STRAIGHT_DEG } })};
let now=0,raf=0;const $=i=>document.getElementById(i),pose=k=>{now=k;for(const n in A){const{p,e,d}=A[n],a=-k*d*Math.PI/180,u=e[0]-p[0],v=e[1]-p[1];
document.querySelectorAll('[data-flaps='+n+']').forEach(g=>g.setAttribute('transform','rotate('+k*d+' '+p[0]+' '+-p[1]+')'));
document.querySelectorAll('[data-rod='+n+']').forEach(l=>{l.setAttribute('x2',p[0]+u*Math.cos(a)-v*Math.sin(a));l.setAttribute('y2',-(p[1]+u*Math.sin(a)+v*Math.cos(a)))})}};
const mode=s=>{$('corner').setAttribute('aria-pressed',!s);$('straight').setAttribute('aria-pressed',s);cancelAnimationFrame(raf);const to=+s,from=now,t0=performance.now();
if(matchMedia('(prefers-reduced-motion:reduce)').matches)return pose(to);const f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/400)),e=k*k*(3-2*k);pose(from+(to-from)*e);if(k<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)};
$('corner').onclick=()=>mode(false);$('straight').onclick=()=>mode(true);$('see').onclick=()=>$('see').setAttribute('aria-pressed',$('car').classList.toggle('see'));`;
