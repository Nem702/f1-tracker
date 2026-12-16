// A generic 2026 wheel, face on, in millimetres. Studied from nine 2026 cars. On most, a wide
// smooth ring surrounds a smaller, darker, deeper centre. The spoke pattern is our own.
import type { Check, Pt } from "./types.ts";
import { rounded } from "./rearWing.ts";
import { GROUND_Z, WHEEL_Z } from "./ruleBoxes.ts";
const f = (v: number) => +v.toFixed(1), T = Math.PI * 2;
const pt = (r: number, a: number) => [r * Math.cos(a), -r * Math.sin(a)];
const s = (r: number, a: number) => pt(r, a).map(f).join(" ");
const c = (r: number, cls: string) => `<circle class="${cls}" r="${f(r)}"/>`;
const ring = (n: number, fn: (a: number, i: number) => string) => Array.from({ length: n }, (_, i) => fn((i / n) * T, i)).join("");
const draw = (p: readonly Pt[]) => p.map((q, i) => `${i ? "L" : "M"}${f(q[0])} ${f(q[1])}`).join("") + "Z";

export const TYRE_R = { front: 352, rear: 353 };
export const frontWheel = () => wheel("front", 158);
/** The rear is the same design, a little deeper: the rim behind it is wider. */
export const rearWheel = () => wheel("rear", 148);

/** A wide dished ring (the carbon lip) around forked spokes. RO: the dark centre. */
function wheel(id: "front" | "rear", RO: number, forks = 7) {
  const HUB = 0.8, R = TYRE_R[id], squash = R - (WHEEL_Z[id] - GROUND_Z);
  // A line around the tyre. It's flat where the tyre stands on the road, less so towards the rim.
  const round = (r: number, cls: string) => {
    const y = r - squash * Math.max(0, 1 - (R - r) / 60), x = Math.sqrt(r * r - y * y);
    return y > r - 0.2 ? c(r, cls) : `<path class="${cls}" d="M${f(-x)} ${f(y)}A${r} ${r} 0 1 1 ${f(x)} ${f(y)}Z"/>`;
  };
  // One forked spoke, pointing along +r: a stem from the hub that splits in two.
  const fork = (a0: number, grow = 0) => {
    const q = (r: number, t: number) => { const a = a0, x = r * Math.cos(a) - t * Math.sin(a), y = r * Math.sin(a) + t * Math.cos(a); return [x, -y]; };
    const g = grow, half = [[50, 13 + g, 0], [84, 9.5 + g, 26], [RO + 8, 46 + g, 0], [RO + 8, 29 - g, 0]];
    const right = half.map(([r, t, c]) => [...q(r, -t), c]), left = half.slice().reverse().map(([r, t, c]) => [...q(r, t), c]);
    return draw(rounded([...right, [...q(107 + g * 2.2, 0), 13], ...left], 7));
  };
  const at = Array.from({ length: forks }, (_, i) => (i / forks) * T + Math.PI / 2);
  const castle = Array.from({ length: 48 }, (_, i) => pt(i % 4 < 2 ? 51 : 45, (i / 48) * T)).map((p) => p.map(f).join(",")).join(" ");
  const hex = Array.from({ length: 6 }, (_, i) => pt(13, (i / 6) * T).map(f).join(",")).join(" ");
  // Sidewall marks: thin and matte grey. White ones looked like shine.
  const flash = (m: number) => {
    const a = (t: number) => m + t, p: Pt[] = [], q: Pt[] = [];
    for (let k = 0; k <= 20; k++) { const t = -0.82 + (k / 20) * 1.16; p.push(pt(311, a(t))); q.unshift(pt(309.5 - 11 * (k / 20), a(t))); }
    const cut = [0, 1, 2].map((k) => { const t = 0.385 + k * 0.085; return draw([pt(311, a(t)), pt(311, a(t + 0.05)), pt(298, a(t + 0.042)), pt(298, a(t - 0.008))]); }).join("");
    return draw([...p, ...q]) + cut;
  };
  return `<g class="whl">
<defs><clipPath id="cWheel-${id}"><circle r="${RO}"/></clipPath></defs>
${round(R, "rb")}${round(R - 8, "ln")}${round(R - 15, "ln f")}${round(R - 31, "ln")}
<g class="nib">${ring(60, (a) => `<path d="M${s(R - 29, a)}L${s(R - 24, a)}"/>`)}</g>
<path class="fls" d="${flash(Math.PI)}${flash(0)}"/>
${c(268, "ln f")}${c(257, "ln")}${c(250, "ln f")}
${c(243, "flg")}${c(236, "dsh")}
${ring(10, (a) => `<circle class="pip" cx="${f(pt(230, a + 0.2)[0])}" cy="${f(pt(230, a + 0.2)[1])}" r="3.4"/>`)}
<circle class="lip" r="224"/><circle class="lipin" r="181"/>${c(224, "lipe")}${c(178, "ln f")}
<path class="glw" d="M${s(204, 2.9)}A204 204 0 0 1 ${s(204, 1.25)}"/>
<g class="vlv" transform="rotate(32)"><rect x="-4" y="-240" width="8" height="18" rx="3.5"/><path d="M-4 -234H4"/></g>
${c(RO + 7, "stp")}
<g clip-path="url(#cWheel-${id})">${c(RO, "well")}${c(RO - 12, "ln f")}${c(RO - 30, "drm d2")}${ring(42, (a) => `<path class="vnt" d="M${s(RO - 26, a)}L${s(RO - 17, a)}"/>`)}${c(104, "ln f")}
<path class="wal" d="${at.map((a) => fork(a, 4.2)).join("")}" transform="translate(2.2 3)"/><path class="fce" d="${at.map((a) => fork(a)).join("")}"/>
${at.map((a) => { const k = (r: number, t: number) => `${f(r * Math.cos(a) - t * Math.sin(a))} ${f(-(r * Math.sin(a) + t * Math.cos(a)))}`; return `<path class="rdg" d="M${k(62, 0)}L${k(92, 0)}L${k(150, 32)}M${k(92, 0)}L${k(150, -32)}"/>`; }).join("")}</g>
${c(RO, "lipe")}
<g transform="scale(${HUB})">${c(74, "hub")}${c(69, "ln f")}<g class="mrk">${ring(36, (a) => `<path d="M${s(58.5, a)}L${s(66, a)}"/>`)}</g>${c(56, "ln")}
<polygon class="nut" points="${castle}"/>${c(38, "nt2")}${c(31, "ln")}
${ring(6, (a) => `<path class="tab" d="M${s(24, a + 0.24)}L${s(30, a + 0.2)}A30 30 0 0 0 ${s(30, a + 0.84)}L${s(24, a + 0.8)}Z"/>`)}
${c(20, "axl")}<polygon class="sok" points="${hex}"/></g></g>`;
}

/** Both tyres stand on the same level road, squashed only a little. */
export const checks = (): Check[] => (["front", "rear"] as const).map((id) => {
  const squash = TYRE_R[id] - (WHEEL_Z[id] - GROUND_Z);
  return { name: `${id} tyre stands on the road`, ok: squash >= 0 && squash <= 12, detail: `${squash} mm squashed` };
});
