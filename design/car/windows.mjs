// The blueprint windows: what See-through shows inside the front and rear endplates.
// Blue always means "you're looking inside". Yellow parts move.
import * as F from "./front-wing.mjs";
import * as W from "./rear-wing.mjs";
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

export const defs = `<clipPath id="cFront"><path d="${S.endplate.d}"/></clipPath>
<pattern id="hatch" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="13" height="13" fill="#15489c"/><path d="M0 0V13" stroke="#fff" stroke-width="2.4" opacity=".8"/></pattern>
<pattern id="grid" width="46" height="46" patternUnits="userSpaceOnUse"><path d="M0 0H46M0 0V46" stroke="#fff" stroke-width="1.6" opacity=".16" fill="none"/></pattern>`;
export const css = `.car{--x:0}.car.see{--x:1}.x{opacity:var(--x);transition:opacity .3s}.sheet{fill:#15489c}.blue .noseline{fill:none;stroke:#fff;stroke-width:.9;opacity:.6}.blue .bl,.blue .bl path{fill:#15489c;stroke:#fff;stroke-width:1;stroke-opacity:.75}.blue .cutaway{fill:url(#hatch);stroke:#fff;stroke-width:1.3}.blue .mv{fill:#ffd24a;stroke:#fff;stroke-width:1.1}.blue .rod{stroke:#fff;stroke-width:2.2;stroke-linecap:round}.blue .pin{fill:#15489c;stroke:#fff;stroke-width:1.1}.blue .thin{fill:none;stroke:#fff;stroke-width:.7;opacity:.5}.near path{fill:none;stroke:#fff;stroke-width:.9;stroke-dasharray:5 4;opacity:.6}.rim{fill:none;stroke:#fff;stroke-width:1.8}`;

/** Browser script: turns both sets of flaps together, in 0.4 s at most (C3.10.10, C3.11.6). */
export const script = `const A=${JSON.stringify({ front: { p: F.PIVOT, e: F.ROD1, d: F.STRAIGHT_DEG }, rear: { p: W.PIVOT, e: ROD1, d: W.STRAIGHT_DEG } })};
let now=0,raf=0;const $=i=>document.getElementById(i),pose=k=>{now=k;for(const n in A){const{p,e,d}=A[n],a=-k*d*Math.PI/180,u=e[0]-p[0],v=e[1]-p[1];
document.querySelectorAll('[data-flaps='+n+']').forEach(g=>g.setAttribute('transform','rotate('+k*d+' '+p[0]+' '+-p[1]+')'));
document.querySelectorAll('[data-rod='+n+']').forEach(l=>{l.setAttribute('x2',p[0]+u*Math.cos(a)-v*Math.sin(a));l.setAttribute('y2',-(p[1]+u*Math.sin(a)+v*Math.cos(a)))})}};
const mode=s=>{$('corner').setAttribute('aria-pressed',!s);$('straight').setAttribute('aria-pressed',s);cancelAnimationFrame(raf);const to=+s,from=now,t0=performance.now();
if(matchMedia('(prefers-reduced-motion:reduce)').matches)return pose(to);const f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/400)),e=k*k*(3-2*k);pose(from+(to-from)*e);if(k<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)};
$('corner').onclick=()=>mode(false);$('straight').onclick=()=>mode(true);$('see').onclick=()=>$('see').setAttribute('aria-pressed',$('car').classList.toggle('see'));`;
