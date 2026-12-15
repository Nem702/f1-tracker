// Rear end of the car: draws rear-end.html. "Blueprint inside" (`inside`) is the
// approved style. "Blended" (`blended`, class "mix") was not picked: drop it.
import { writeFileSync } from "node:fs";
import * as W from "./rear-wing.mjs";
import { wheel } from "./wheel.mjs";
const { MAIN, FLAP1, FLAP2, PIVOT, STRAIGHT_DEG, ENDPLATE, PYLON, BRACE, rounded, smooth, path } = W;
if (W.checks().rows.some((r) => !r.ok)) throw new Error("geometry check failed");
const P = (pts) => path(rounded(pts));
const L = (pts) => path(rounded([[pts[0][0], pts[0][1]], ...pts.slice(1)]), false);
const AX = 312, RT = 353, f = (v) => +v.toFixed(1);

const COVER = P([[-420, 852], [-150, 824, 40], [-76, 580, 26], [-50, 566, 14], [-50, 330], [-420, 330]]);
const FLOOR = P([[-420, 168], [-350, 176, 60], [0, 214, 200], [300, 250], [300, 96, 14], [60, 42, 60], [-420, 42]]);
const TAIL = P([[40, 478], [236, 462, 90], [428, 374, 90], [718, 360, 14], [718, 206, 14], [440, 190, 120], [120, 150], [40, 150]]);
const POD = smooth([[195, 914], [204, 933], [234, 949], [284, 955], [338, 947], [390, 929], [424, 913], [425, 903], [390, 894], [338, 885], [284, 880], [232, 884], [204, 896]]);
const NECK = "M242 -890C252 -838 240 -786 204 -759C250 -753 312 -748 362 -748C328 -786 314 -838 330 -890Z";
const HORN = "M430 -774C442 -786 444 -804 446 -818A9.5 9.5 0 0 1 464 -818C466 -806 474 -796 492 -789Z";
const FULL = path(ENDPLATE);
const ROD0 = [416, 907], ROD1 = [455, 817];
const bolt = (x, z, r = 4.6) => `<g class="bt"><circle cx="${x}" cy="${-z}" r="${r}"/><path d="M${x - r * 0.55} ${-z}h${r * 1.1}"/></g>`;

const louvres = [0, 1, 2, 3, 4, 5].map((i) => {
  const x = -372 + i * 34, z = 742 - i * 8;
  return `<path class="lv" d="M${x} ${-z}C${x + 10} ${-z + 46} ${x + 16} ${-z + 78} ${x + 12} ${-z + 112}L${x + 24} ${-z + 112}C${x + 29} ${-z + 76} ${x + 23} ${-z + 42} ${x + 13} ${-z}Z"/>`;
}).join("");

const VB = "-390 -985 1170 1075";
function body() {
  return `<g mask="url(#fade)">
  <path class="cv" d="${COVER}"/>
  <path class="ln" d="${L([[-420, 800], [-190, 776, 60], [-118, 590, 60], [-92, 540]])}"/><path class="ln" d="M-420 -600C-320 -596 -230 -570 -150 -520"/>
  ${louvres}${bolt(-168, 800)}${bolt(-124, 690)}${bolt(-90, 598)}
  <path class="fl" d="${FLOOR}"/><path class="ln" d="${L([[-40, 190], [150, 150, 200], [300, 112]])}"/><path class="ln" d="M232 -236V-84M262 -243V-90M-390 -60H70"/>
</g>
<path class="tl" d="${TAIL}"/>
<path class="ln" d="${L([[250, 440], [440, 350, 90], [700, 338]])}"/><path class="ln" d="M560 -367V-198M572 -366V-198M440 -190C500 -216 600 -226 716 -230"/>
${bolt(548, 340)}${bolt(548, 222)}${bolt(584, 340)}${bolt(584, 222)}<circle class="hole" cx="672" cy="-284" r="10"/>
<g class="lt">${Array.from({ length: 9 }, (_, i) => `<rect x="704" y="${-346 + i * 14.4}" width="13" height="11.6" rx="2"/>`).join("")}</g>
<path class="pp" d="M-60 -502H388A9 56 0 0 1 388 -390H-60Z"/><ellipse class="hole" cx="389" cy="-446" rx="9" ry="56"/><ellipse class="ln" cx="389" cy="-446" rx="6.5" ry="49"/>
<path class="ln" d="M334 -502V-390M346 -502V-390M240 -502C247 -480 247 -412 240 -390"/>
<path class="bk" d="${FULL}"/>
<path class="pt" d="${path(PYLON)}"/><path class="ln" d="M122 -470C146 -560 200 -660 276 -728M176 -470C206 -580 256 -660 330 -724"/>
<line class="gd" x1="-390" x2="780" y1="41" y2="41"/>
<g class="in">
  <path class="pt" d="${smooth(BRACE)}"/><path class="pt" d="${NECK}"/><path class="ln" d="M262 -884C268 -840 262 -796 246 -762M310 -884C302 -836 312 -790 326 -752"/>
  <path class="pt mn" d="${smooth(MAIN)}"/><path class="ln" d="M196 -763C260 -744 340 -742 416 -752"/>
  <line class="rod" x1="${ROD0[0]}" y1="${-ROD0[1]}" x2="${ROD1[0]}" y2="${-ROD1[1]}"/>
  <g class="flaps"><path class="mv" d="${HORN}"/><path class="mv" d="${smooth(FLAP1)}"/><path class="mv" d="${smooth(FLAP2)}"/><circle class="pin" cx="${ROD1[0]}" cy="${-ROD1[1]}" r="4.5"/></g>
  <circle class="pv" cx="${PIVOT[0]}" cy="${-PIVOT[1]}" r="6"/>
</g>
<g class="pd"><path class="pt" d="${POD}"/><path class="ln" d="M206 -914C270 -926 350 -922 416 -908M262 -882C256 -904 256 -930 262 -953"/>${bolt(238, 902, 3.4)}${bolt(300, 896, 3.4)}${bolt(350, 900, 3.4)}</g>
<g class="plate">
  <path class="sk full" d="${FULL}"/>
  <g clip-path="url(#cp)"><path class="cb" d="M240 -900L178 -812V-728L412 -250H100V-900Z"/><path class="cb" d="M506 -265C538 -414 580 -540 742 -584L760 -240H500Z"/></g>
  <path class="ln" d="${L([[250, 876], [178, 812, 34], [178, 730, 66], [412, 258]])}"/>
  <path class="fd" d="M488 -264C520 -420 560 -560 746 -606"/><path class="fd lo" d="M506 -265C538 -414 580 -540 742 -584"/>
  <path class="ln" d="${L([[430, 282], [586, 292, 60], [624, 300]])}"/><path class="ln" d="M716 -874V-648M240 -870H716"/>
  <g class="lt">${Array.from({ length: 8 }, (_, i) => `<rect x="722.5" y="${f(-(857 - i * 14.6))}" width="14" height="12" rx="2"/>`).join("")}</g>
  <path class="ln" d="${P([[384, 318, 12], [424, 318, 12], [440, 276, 12], [404, 276, 12]])}"/>${bolt(403, 303)}${bolt(420, 289)}${[226, 330, 440, 560, 690].map((x) => bolt(x, 866.5, 3)).join("")}${bolt(166, 792, 3)}${bolt(166, 742, 3)}
  <path class="ot" d="${FULL}"/>
</g>`;
}

const W0 = `<g transform="translate(0 ${-AX})">${wheel()}</g>`;
const svg = (cls, inner, label) => `<svg class="${cls}" viewBox="${VB}" role="img" aria-label="${label}">${inner}</svg>`;
const blended = svg("bgm", `<g class="now mix">${body()}${W0}</g>`, "Rear wing, shaded parts with white drafting lines on navy");
const inside = svg("bgn", `<g class="now">${body()}</g><g class="blue x" clip-path="url(#cp)"><rect x="-390" y="-985" width="1170" height="1075" fill="#15489c"/><rect x="-390" y="-985" width="1170" height="1075" fill="url(#gr40)"/>${body()}</g><g class="now"><path class="ot" d="${FULL}"/>${W0}</g>`, "Rear wing, shaded outside with a blueprint view inside the endplate");
const styles = [
  { id: "a", svg: blended, name: "Blended", text: "One look everywhere: shaded parts, white drafting lines, hatched cut surfaces and a navy grid." },
  { id: "b", svg: inside, name: "Blueprint inside", text: "The outside is shaded like a real car. See-through turns the endplate into a blueprint window, so blue always means you're looking inside." },
];
const pairOf = (cls, bg) => `<svg class="${bg}" viewBox="-385 -385 1540 770" role="img" aria-label="Front wheel with fourteen spokes and rear wheel with ten"><g class="${cls}">${wheel({ R: 352, spokes: 14 })}<g transform="translate(770 0)">${wheel()}</g></g></svg>`;

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Car style and wheels</title>
<meta name="claude:search" content="A generic 2026 Formula 1 rear wing and wheels, drawn in two combined styles: a blended shaded blueprint on navy, and a shaded car whose endplate turns into a blueprint window. Switch between corner mode and straight mode, and turn see-through on or off.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&display=swap">
<style>
:root{color-scheme:dark}*{box-sizing:border-box;min-width:0}
body{margin:0;background:#0a0a0c;color:#fff;font:16px/1.5 Inter,system-ui,sans-serif;overflow-x:clip}
main{max-width:1400px;margin:auto;padding:clamp(20px,3vw,40px) max(16px,2.5vw) 56px}
h1{font-size:clamp(28px,4vw,46px);line-height:1.05;font-weight:560;letter-spacing:-.02em;margin:0 0 8px}h2{font-size:21px;font-weight:650;margin:0 0 4px}h2 span{font-weight:400;color:#c3c2b7}
p{margin:0;color:#c3c2b7;max-width:62ch}
.bar{position:sticky;top:10px;z-index:3;display:flex;flex-wrap:wrap;gap:8px 12px;margin:20px 0;width:fit-content;max-width:100%;padding:6px;border-radius:30px;background:rgba(24,24,28,.94);border:1px solid rgba(255,255,255,.16)}
button{font:inherit;font-size:15px;color:#fff;cursor:pointer;min-height:44px;border-radius:999px;padding:0 17px;border:0;background:none}
.seg{display:flex}.seg [aria-pressed=true]{background:#ffd24a;color:#1a1500;font-weight:650}#see{border:1px solid rgba(255,255,255,.2)}#see[aria-pressed=true]{background:rgba(255,255,255,.16)}
button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));gap:22px}
figure{margin:0;border-radius:26px;overflow:hidden;border:1px solid rgba(255,255,255,.14);background:#141417;display:flex;flex-direction:column}
section{margin-top:clamp(36px,5vw,64px)}section .grid{margin-top:18px}.big{font-size:clamp(23px,2.6vw,32px)}figcaption{padding:16px 20px 20px}
figure svg{display:block;width:100%;height:auto}svg *{vector-effect:non-scaling-stroke}.ltr{font:800 37px Inter,system-ui,sans-serif;letter-spacing:3px}.sm{font-size:31px;letter-spacing:2px}
.ln,.fd,.ot,.bt path,.vnt,.rdg,.glw,.nib path,.mrk path,.vlv path{fill:none}.rod{stroke-linecap:round}
/* current */
.bgn{background:radial-gradient(90% 90% at 70% 10%,#1c212b,#111114)}
.now .cv,.now .tl,.now .fl,.now .pp{fill:url(#gb);stroke:#7d8691;stroke-width:1.1}.now .ln{stroke:#8f98a3;stroke-width:.8;opacity:.7}.now .lv{fill:#07080a;stroke:#7d8691;stroke-width:.8}
.now .bt circle{fill:none;stroke:#a3adb8;stroke-width:.8}.now .bt path{stroke:#a3adb8;stroke-width:.7}.now .hole{fill:#050506;stroke:#7d8691;stroke-width:1}.now .lt{fill:#ff5a52}
.now .bk{fill:none}.now .pt{fill:url(#gm);stroke:#dfe6ee;stroke-width:1.4}.now .mv{fill:url(#gy);fill-opacity:.8;stroke:#ffd24a;stroke-width:1.5}.now .rod{stroke:#dfe6ee;stroke-width:3}.now .pin,.now .pv{fill:#fff}
.now .rb{fill:url(#gt);stroke:#b4bdc8;stroke-width:1.5}.now .f{opacity:.4}.now .nib path{stroke:#8f98a3;stroke-width:.7;opacity:.5}
.now .ltr{fill:#eef1f5}.now .fls{fill:#eef1f5}.now .flg{fill:url(#w1);stroke:#b4bdc8;stroke-width:1.1}.now .dsh{fill:url(#w2);stroke:#59626d;stroke-width:.9}.now .pip{fill:#0b0d10;stroke:#7d8691;stroke-width:.7}
.now .vlv rect{fill:#aeb7c2;stroke:#0b0d10;stroke-width:.7}.now .vlv path{stroke:#0b0d10;stroke-width:.7}.now .stp{fill:#0a0c0f}.now .wal{fill:#6d7886}.now .rec{fill:#08090b}
.now .drm{fill:#191d23;stroke:#4d555f;stroke-width:.9}.now .d2{fill:#101317}.now .vnt{stroke:#59626d;stroke-width:1.3}.now .shd{fill:#000;opacity:0}
.now .fce{fill:url(#w1);stroke:#a3adb8;stroke-width:.9}.now .glw{stroke:#fff;stroke-width:3;opacity:.1;stroke-linecap:round}.now .rdg{stroke:#e4eaf1;stroke-width:.9;opacity:.5}
.now .hub{fill:#14171c;stroke:#a3adb8;stroke-width:1}.now .mrk path{stroke:#eef1f5;stroke-width:1.5;opacity:.75}.now .nut{fill:url(#w3);stroke:#14171c;stroke-width:.8}.now .nt2{fill:#191d23;stroke:#7d8691;stroke-width:.8}.now .tab{fill:#7d8896}.now .axl{fill:url(#w3);stroke:#14171c;stroke-width:.7}.now .sok{fill:#0a0c0f}
.now .gd{stroke:rgba(255,255,255,.25)}
.now .full{fill:url(#gp);transition:fill-opacity .3s}.now .cb{fill:#07080a;opacity:.45}.now .fd{stroke:#dfe6ee;stroke-width:1.1;opacity:.6}.now .ot{stroke:#dfe6ee;stroke-width:1.8}.see .now .full{fill-opacity:.25}.see .now .cb{opacity:.18}
/* blueprint */
.bgb{background-color:#15489c;background-image:linear-gradient(rgba(255,255,255,.1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.1) 1px,transparent 1px);background-size:24px 24px}
.blue .cv,.blue .tl,.blue .fl,.blue .pp,.blue .rb,.blue .flg,.blue .fce{fill:#15489c;stroke:#fff;stroke-width:1.3}.blue .ln{stroke:#fff;stroke-width:.75;opacity:.65}.blue .lv{fill:none;stroke:#fff;stroke-width:.8;opacity:.75}
.blue .bt circle,.blue .hole,.blue .pip,.blue .hub,.blue .nut,.blue .nt2,.blue .axl,.blue .dsh,.blue .stp,.blue .vlv rect{fill:#15489c;stroke:#fff;stroke-width:.9}.blue .bt path{stroke:#fff;stroke-width:.7}.blue .lt{fill:none;stroke:#fff;stroke-width:.8}.blue .bk{fill:none}
.blue .pt{fill:url(#ht);stroke:#fff;stroke-width:1.5}.blue .pd .pt{fill:#15489c}.blue .mv{fill:#ffd24a;stroke:#fff;stroke-width:1.2}.blue .rod{stroke:#fff;stroke-width:2.4}.blue .pin,.blue .pv{fill:#15489c;stroke:#fff}
.blue .f{opacity:.4}.blue .nib path,.blue .mrk path,.blue .vlv path{stroke:#fff;stroke-width:.8;opacity:.75}.blue .ltr{fill:#15489c;stroke:#fff;stroke-width:1}.blue .fls{fill:url(#ht);stroke:#fff;stroke-width:.9}
.blue .wal{fill:#15489c;stroke:#fff;stroke-width:1.1}.blue .rec{fill:#0f3a82;stroke:#fff;stroke-width:.6;stroke-opacity:.7}.blue .drm{fill:none;stroke:#fff;stroke-width:.8;opacity:.6}.blue .vnt{stroke:#fff;stroke-width:.8;opacity:.6}.blue .shd,.blue .glw{display:none}.blue .fce{stroke-width:1}.blue .rdg{stroke:#fff;stroke-width:.7;opacity:.55;stroke-dasharray:7 3 1.5 3}.blue .tab{fill:none;stroke:#fff;stroke-width:.7}.blue .sok{fill:#fff}
.blue .gd{stroke:#fff;stroke-width:1.6}
.blue .full{fill:#15489c}.see .blue .full{fill:none}.blue .cb{fill:none}.blue .fd{stroke:#fff;stroke-width:1}.blue .lo{stroke-dasharray:5 4;opacity:.7}.blue .ot{stroke:#fff;stroke-width:2.2}
.blue.x .lt{fill:#ff5a52;stroke:none}.x{opacity:0;transition:opacity .3s}.see .x{opacity:1}
/* blended */
.bgm{background-color:#0c1f42;background-image:radial-gradient(80% 80% at 70% 15%,rgba(70,130,235,.34),transparent),linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);background-size:auto,24px 24px,24px 24px}
.mix .cv,.mix .tl,.mix .fl,.mix .pp{fill:url(#m1);stroke:#fff;stroke-width:1.2}.mix .ln{stroke:#fff;opacity:.5}.mix .f{opacity:.28}.mix .lv{fill:#060f24;stroke:#fff;stroke-width:.8}.mix .hole{fill:#060f24;stroke:#fff}.mix .bt circle,.mix .bt path{stroke:#fff}
.mix .pt{fill:url(#mh);stroke:#fff;stroke-width:1.5}.mix .pd .pt{fill:url(#m3)}.mix .mv{fill-opacity:1;stroke:#fff3cf;stroke-width:1.2}.mix .rod{stroke:#fff}
.mix .full{fill:url(#m1)}.see .mix .full{fill-opacity:.08}.mix .cb{fill:#050d20;opacity:.5}.see .mix .cb{opacity:.2}.mix .fd{stroke:#fff;opacity:.85}.mix .lo{stroke-dasharray:5 4;opacity:.5}.mix .ot{stroke:#fff;stroke-width:2.1}.mix .gd{stroke:#fff;stroke-width:1.4;opacity:.7}
.mix .rb{fill:url(#m2);stroke:#fff;stroke-width:1.6}.mix .flg,.mix .fce{fill:url(#m4);stroke:#fff;stroke-width:1.1}.mix .dsh{fill:#0a1a38;stroke:#fff;stroke-width:.8;stroke-opacity:.7}.mix .stp,.mix .rec{fill:#050d20}.mix .wal{fill:#7f9ccb}.mix .drm{fill:#10244a;stroke:#9db8e6}.mix .vnt{stroke:#9db8e6}.mix .hub{fill:#0a1a38;stroke:#fff}.mix .pip{fill:#0a1a38;stroke:#fff}
@media(max-width:480px){.bar{width:100%;flex-wrap:nowrap;gap:4px}.bar button{font-size:13.5px;padding:0 9px;white-space:nowrap}.seg{flex:1}.seg button{flex:1 0 auto}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style></head><body><main>
<h1>Two ways to combine them</h1><p>Both mix your two picks, with the lettering gone from the tyres.</p>
<div class="bar"><div class="seg" role="group" aria-label="Wing mode"><button id="corner" aria-pressed="true">Corner mode</button><button id="straight" aria-pressed="false">Straight mode</button></div><button id="see" aria-pressed="true">See-through</button></div>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="gp" x2=".35" y2="1"><stop stop-color="#3a4453"/><stop offset=".55" stop-color="#1d232d"/><stop offset="1" stop-color="#12151b"/></linearGradient>
<linearGradient id="gm" x2="0" y2="1"><stop stop-color="#aab8c8" stop-opacity=".62"/><stop offset="1" stop-color="#4b5666" stop-opacity=".5"/></linearGradient>
<linearGradient id="gy" x2="0" y2="1"><stop stop-color="#ffe08a"/><stop offset="1" stop-color="#c28a12"/></linearGradient>
<linearGradient id="gb" x2="0" y2="1"><stop stop-color="#2a2f38"/><stop offset="1" stop-color="#121419"/></linearGradient>
<radialGradient id="gt"><stop offset=".64" stop-color="#0e0f12"/><stop offset=".84" stop-color="#202329"/><stop offset="1" stop-color="#0d0e11"/></radialGradient>
<radialGradient id="gr" cx=".36" cy=".3" r=".85"><stop stop-color="#3b424e"/><stop offset="1" stop-color="#14171c"/></radialGradient>
<pattern id="ht" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#15489c"/><path d="M0 0V9" stroke="#fff" stroke-width="1"/></pattern>
<linearGradient id="w1" x1=".15" x2=".85" y2="1"><stop stop-color="#76818f"/><stop offset=".45" stop-color="#3d4550"/><stop offset="1" stop-color="#1c2026"/></linearGradient>
<linearGradient id="w2" x1=".15" x2=".85" y2="1"><stop stop-color="#0c0e11"/><stop offset=".6" stop-color="#20252c"/><stop offset="1" stop-color="#4a535f"/></linearGradient>
<linearGradient id="w3" x1=".2" x2=".8" y2="1"><stop stop-color="#e6ebf1"/><stop offset=".5" stop-color="#98a3b0"/><stop offset="1" stop-color="#4a535f"/></linearGradient>
<linearGradient id="m1" x2=".3" y2="1"><stop stop-color="#3c5f9c"/><stop offset=".55" stop-color="#1c3768"/><stop offset="1" stop-color="#102347"/></linearGradient>
<radialGradient id="m2"><stop offset=".66" stop-color="#081530"/><stop offset=".85" stop-color="#182f5a"/><stop offset="1" stop-color="#091735"/></radialGradient>
<linearGradient id="m3" x2="0" y2="1"><stop stop-color="#9db8e6"/><stop offset="1" stop-color="#2c4a82"/></linearGradient>
<linearGradient id="m4" x1=".15" x2=".85" y2="1"><stop stop-color="#7f9fd4"/><stop offset=".5" stop-color="#34568f"/><stop offset="1" stop-color="#152c57"/></linearGradient>
<pattern id="mh" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#31548f"/><path d="M0 0V9" stroke="#fff" stroke-width="1" opacity=".75"/></pattern>
<pattern id="gr40" width="46" height="46" patternUnits="userSpaceOnUse"><path d="M0 0H46M0 0V46" stroke="#fff" stroke-width="1" opacity=".13" fill="none"/></pattern>
<linearGradient id="fa" gradientUnits="userSpaceOnUse" x1="-390" x2="-270" y1="0" y2="0"><stop stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
<mask id="fade" maskUnits="userSpaceOnUse" x="-390" y="-1060" width="1400" height="1200"><rect x="-390" y="-1060" width="1400" height="1200" fill="url(#fa)"/></mask>
<clipPath id="cp"><path d="${FULL}"/></clipPath></defs></svg>
<div class="grid see" id="grid">${styles.map((s) => `<figure class="${s.id}">${s.svg}<figcaption><h2>${s.name}</h2><p>${s.text}</p></figcaption></figure>`).join("")}</div>
<section><h2 class="big">Wheels up close</h2><p>Front on the left, rear on the right. The front gets more, thinner spokes, like the 2026 Ferrari I studied.</p><div class="grid"><figure>${pairOf("now mix", "bgm")}</figure><figure>${pairOf("now", "bgn")}</figure></div></section>
</main><script>{
const P=${JSON.stringify(PIVOT)},E=${JSON.stringify(ROD1)},M=${STRAIGHT_DEG},$=i=>document.getElementById(i),fl=document.querySelectorAll('.flaps'),rd=document.querySelectorAll('.rod');let now=0,raf=0;
const draw=d=>{now=d;const a=-d*Math.PI/180,u=E[0]-P[0],v=E[1]-P[1],x=P[0]+u*Math.cos(a)-v*Math.sin(a),z=P[1]+u*Math.sin(a)+v*Math.cos(a);
fl.forEach(g=>g.setAttribute('transform',\`rotate(\${d} \${P[0]} \${-P[1]})\`));rd.forEach(l=>{l.setAttribute('x2',x);l.setAttribute('y2',-z)})};
const mode=s=>{$('corner').setAttribute('aria-pressed',!s);$('straight').setAttribute('aria-pressed',s);cancelAnimationFrame(raf);const to=s?M:0,from=now,t0=performance.now();
if(matchMedia('(prefers-reduced-motion:reduce)').matches)return draw(to);const f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/400)),e=k*k*(3-2*k);draw(from+(to-from)*e);if(k<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)};
$('corner').onclick=()=>mode(false);$('straight').onclick=()=>mode(true);$('see').onclick=()=>$('see').setAttribute('aria-pressed',$('grid').classList.toggle('see'));
}</script></body></html>`;
writeFileSync(new URL("./rear-end.html", import.meta.url), html);
console.log((html.length / 1024) | 0, "KB");
