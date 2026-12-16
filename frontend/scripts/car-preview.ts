/**
 * Puts the whole car drawing in one page to look at: side, top and close-ups, with the
 * Corner / Straight and See-through buttons. For checking the drawing, not part of the site.
 *
 * Run in frontend/: `node scripts/car-preview.ts`, then open the file it names.
 */
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { allChecks } from "../src/car/checks.ts";
import { css, defs, svgSide, svgTop } from "../src/car/drawing.ts";
import { AXLES, MOVE_MS, SLIDES, poseFlaps } from "../src/car/flapMotion.ts";

const failed = allChecks().filter((c) => !c.ok);
if (failed.length) throw new Error(`rulebook check failed: ${failed.map((c) => `${c.name} (${c.detail})`).join(", ")}`);

const script = `const AXLES=${JSON.stringify(AXLES)},SLIDES=${JSON.stringify(SLIDES)};const poseFlaps=${poseFlaps.toString()};
let now=0,raf=0;const $=i=>document.getElementById(i),pose=k=>poseFlaps(document,now=k,AXLES,SLIDES);
const mode=s=>{$('corner').setAttribute('aria-pressed',!s);$('straight').setAttribute('aria-pressed',s);cancelAnimationFrame(raf);const to=+s,from=now,t0=performance.now();
if(matchMedia('(prefers-reduced-motion:reduce)').matches)return pose(to);const f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/${MOVE_MS})),e=k*k*(3-2*k);pose(from+(to-from)*e);if(k<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)};
$('corner').onclick=()=>mode(false);$('straight').onclick=()=>mode(true);$('see').onclick=()=>$('see').setAttribute('aria-pressed',$('car').classList.toggle('see'));`;

const close = (ref: string, box: string, label: string) => `<figure class="close"><figcaption>${label}</figcaption><svg viewBox="${box}" role="img" aria-label="${label}, close up"><use href="#${ref}"/></svg></figure>`;

const names: [string, number, number][] = [["Air intake", 2170, 862], ["Fuel tank", 2020, 560], ["Radiator", 1640, 470], ["Battery", 1730, 180], ["Electric", 2153, 252], ["motor", 2153, 192], ["Air cooler", 2420, 600], ["Engine", 2490, 450], ["Turbo", 2884, 472], ["Gearbox", 2838, 34]];
const inside = `<figure class="close"><figcaption>Under the engine cover</figcaption><svg viewBox="1470 -1010 1640 1010" role="img" aria-label="Under the engine cover: battery low behind the driver, then the electric motor, the engine, the turbo and the gearbox. The fuel tank sits above the battery, a radiator lies beside it, and a second cooler sits on top of the engine."><use href="#carSide"/><g class="names x">${names.map(([t, x, z]) => `<text x="${x}" y="${-z}">${t}</text>`).join("")}</g></svg></figure>`;

const controls = `<div class="bar"><div class="seg" role="group" aria-label="Wing mode"><button id="corner" aria-pressed="true">Corner mode</button><button id="straight" aria-pressed="false">Straight mode</button></div><button id="see" aria-pressed="true">See-through</button></div>`;
const pageCss = `:root{color-scheme:dark}*{box-sizing:border-box;min-width:0}body{margin:0;background:#0a0a0c;color:#fff;font:16px/1.5 Inter,system-ui,sans-serif;overflow-x:clip}
main{max-width:1500px;margin:auto;padding:clamp(20px,3vw,40px) max(12px,2vw) 48px}h1{font-size:clamp(26px,3.4vw,40px);line-height:1.08;font-weight:600;letter-spacing:-.02em;margin:0 0 20px}
figure{margin:0 0 18px;border-radius:20px;overflow:hidden;border:1px solid rgba(255,255,255,.14);background:radial-gradient(80% 90% at 50% 0%,#232935,#121317)}figcaption{padding:14px 18px 0;color:#d3d8df;font-weight:600}
.names text{font-weight:600;font-size:34px;fill:#fff;text-anchor:middle;paint-order:stroke;stroke:#15489c;stroke-width:10px;vector-effect:none!important}@media(max-width:700px){.names text{font-size:58px}}
h2{font-size:24px;line-height:1.15;font-weight:600;margin:40px 0 14px}main>figure:not(.close){--k:.8;--bt:0}@media(max-width:700px){figure{border-radius:14px}main>figure:not(.close){--k:.38}.close{--k:.75}}
.bar{position:sticky;top:10px;z-index:3;display:flex;flex-wrap:wrap;gap:8px 12px;margin:0 0 18px;width:fit-content;max-width:100%;padding:6px;border-radius:30px;background:rgba(24,24,28,.94);border:1px solid rgba(255,255,255,.16)}
button{font:inherit;font-size:15px;color:#fff;cursor:pointer;min-height:44px;border-radius:999px;padding:0 17px;border:0;background:none}.seg{display:flex}.seg [aria-pressed=true]{background:#ffd24a;color:#1a1500;font-weight:650}#see{border:1px solid rgba(255,255,255,.2)}#see[aria-pressed=true]{background:rgba(255,255,255,.16)}button:focus-visible{outline:2px solid #fff;outline-offset:2px}
@media(max-width:480px){.bar{width:100%;flex-wrap:nowrap;gap:4px}.bar button{font-size:13.5px;padding:0 9px;white-space:nowrap}.seg{flex:1}.seg button{flex:1 0 auto}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}
${css}`;
const page = (title: string, about: string, body: string) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="claude:search" content="${about}">
<style>${pageCss}</style></head><body>${defs}<main class="car see" id="car"><h1>${title}</h1>${controls}
${body}</main><script>{${script}}</script></body></html>`;

const html = page("2026 car, in detail", "A generic 2026 Formula 1 car drawn to scale in light grey on a dark background, from the side and from above, with close-ups. Switch between corner mode and straight mode to move the front and rear wing flaps together, and turn on See-through for blueprint windows into both wings and the engine cover, with the engine, gearbox, cooling and suspension parts inside. One close-up shows the rear with the wheel taken off.",
`<figure><figcaption>Side</figcaption>${svgSide}</figure><figure><figcaption>Top</figcaption>${svgTop}</figure>
<h2>Close up, side</h2>${close("carSide", "-1340 -800 2000 920", "Front")}${close("carSide", "560 -1120 1960 1230", "Middle")}${inside}${close("carSide", "2180 -1060 2040 1170", "Rear")}${close("carSide", "2560 -1060 1700 1170", "Rear, wheel taken off").replace("<svg", '<svg style="--wheel:0"')}
<h2>Close up, top</h2>${close("carTop", "-1340 -1000 2000 2000", "Front")}${close("carTop", "560 -1000 1960 2000", "Middle")}${close("carTop", "2240 -1000 1960 2000", "Rear")}`);
const file = process.argv[2] ?? join(tmpdir(), "car-preview.html");
writeFileSync(file, html);
console.log(`${file} (${Math.round(html.length / 1024)} KB)`);
