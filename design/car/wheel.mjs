// A generic 2026 wheel, face on, in millimetres. `wheel()` is the approved rear wheel.
// `frontWheel()` is the front: studied from nine 2026 cars. On most, a wide smooth ring
// surrounds a smaller, darker, deeper centre. The spoke pattern is our own.
import { rounded } from "./rear-wing.mjs";
const f = (v) => +v.toFixed(1), T = Math.PI * 2;
const pt = (r, a) => [r * Math.cos(a), -r * Math.sin(a)];
const s = (r, a) => pt(r, a).map(f).join(" ");
const c = (r, cls) => `<circle class="${cls}" r="${f(r)}"/>`;
const ring = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * T, i)).join("");
const disc = (r) => `M${r} 0A${r} ${r} 0 1 0 ${-r} 0A${r} ${r} 0 1 0 ${r} 0Z`;
const draw = (p) => p.map((q, i) => `${i ? "L" : "M"}${f(q[0])} ${f(q[1])}`).join("") + "Z";

let uid = 0;
export function wheel({ R = 353, spokes = 10 } = {}) {
  const id = `w${uid++}`, RI = 78, RO = 163, off = Math.PI / spokes + Math.PI / 2;
  const fewer = spokes <= 11;
  // One opening between two spokes: the spoke is waisted, then flares into the ring.
  const hole = (inset) => (a0) => {
    const half = (r, w) => Math.PI / spokes - Math.asin(Math.min(0.95, (w / 2 + inset) / r));
    const wi = fewer ? 23 : 17, wm = fewer ? 17 : 12.5, wo = fewer ? 24 : 18;
    const ri = RI + inset, ro = RO - inset, rm = 118;
    const hi = Math.max(0.02, half(ri, wi)), hm = half(rm, wm), ho = half(ro, wo), p = [];
    p.push([...pt(ri, a0 - hi), 5], [...pt(rm, a0 - hm), 60], [...pt(ro, a0 - ho), fewer ? 15 : 10]);
    for (let k = 1; k < 6; k++) p.push([...pt(ro, a0 - ho + (2 * ho * k) / 6), 0]);
    p.push([...pt(ro, a0 + ho), fewer ? 15 : 10], [...pt(rm, a0 + hm), 60], [...pt(ri, a0 + hi), 5]);
    return draw(rounded(p, 7));
  };
  const at = Array.from({ length: spokes }, (_, i) => (i / spokes) * T + off);
  const holes = at.map(hole(0)).join(""), inner = at.map(hole(4.5)).join("");

  const castle = Array.from({ length: 48 }, (_, i) => pt(i % 4 < 2 ? 51 : 45, (i / 48) * T)).map((p) => p.map(f).join(",")).join(" ");
  const hex = Array.from({ length: 6 }, (_, i) => pt(13, (i / 6) * T).map(f).join(",")).join(" ");
  // Tapering sidewall flash with slashes, our own design, either side.
  const flash = (m) => {
    const a = (t) => m + t, p = [], q = [];
    for (let k = 0; k <= 20; k++) { const t = -0.82 + (k / 20) * 1.16; p.push(pt(311, a(t))); q.unshift(pt(309 - 23 * (k / 20), a(t))); }
    const cut = [0, 1, 2].map((k) => { const t = 0.385 + k * 0.085; return draw([pt(311, a(t)), pt(311, a(t + 0.05)), pt(286, a(t + 0.034)), pt(286, a(t - 0.016))]); }).join("");
    return draw([...p, ...q]) + cut;
  };
  return `<g class="whl">
<defs><clipPath id="${id}"><path d="${inner}"/></clipPath></defs>
${c(R, "rb")}${c(R - 8, "ln")}${c(R - 15, "ln f")}${c(R - 31, "ln")}
<g class="nib">${ring(60, (a) => `<path d="M${s(R - 29, a)}L${s(R - 24, a)}"/>`)}</g>
<path class="fls" d="${flash(Math.PI)}${flash(0)}"/>
${c(268, "ln f")}${c(257, "ln")}${c(250, "ln f")}
${c(243, "flg")}${c(234, "dsh")}${c(226, "ln f")}
${ring(16, (a) => `<circle class="pip" cx="${f(pt(217, a + 0.2)[0])}" cy="${f(pt(217, a + 0.2)[1])}" r="3.6"/>`)}
<g class="vlv" transform="rotate(44.8)"><rect x="-4" y="-229" width="8" height="19" rx="3.5"/><path d="M-4 -223H4"/></g>
${c(208, "stp")}
<path class="wal" d="${holes}"/><path class="rec" d="${inner}"/>
<g clip-path="url(#${id})">${c(150, "drm")}${c(141, "ln")}${c(112, "drm d2")}${c(106, "ln f")}${ring(spokes * 6, (a) => `<path class="vnt" d="M${s(121, a)}L${s(133, a)}"/>`)}<path class="shd" d="${disc(RO)}" transform="translate(13 15)"/></g>
<path class="fce" fill-rule="evenodd" d="${disc(204)}${holes}"/>
${c(199, "ln f")}${c(170, "ln")}
<path class="glw" d="M${s(187, 2.95)}A187 187 0 0 1 ${s(187, 1.2)}"/>
${at.map((a) => { const b = a + Math.PI / spokes; return `<path class="rdg" d="M${s(82, b)}L${s(152, b)}"/>`; }).join("")}
${c(74, "hub")}${c(69, "ln f")}<g class="mrk">${ring(36, (a) => `<path d="M${s(58.5, a)}L${s(66, a)}"/>`)}</g>${c(56, "ln")}
<polygon class="nut" points="${castle}"/>${c(38, "nt2")}${c(31, "ln")}
${ring(6, (a) => `<path class="tab" d="M${s(24, a + 0.24)}L${s(30, a + 0.2)}A30 30 0 0 0 ${s(30, a + 0.84)}L${s(24, a + 0.8)}Z"/>`)}
${c(20, "axl")}<polygon class="sok" points="${hex}"/></g>`;
}

/** The front wheel: a wide dished ring (the carbon lip) around seven forked spokes. */
export function frontWheel({ R = 352, forks = 7 } = {}) {
  const id = `f${uid++}`, RO = 158, HUB = 0.8;
  // One forked spoke, pointing along +r: a stem from the hub that splits in two.
  const fork = (a0, grow = 0) => {
    const q = (r, t) => { const a = a0, x = r * Math.cos(a) - t * Math.sin(a), y = r * Math.sin(a) + t * Math.cos(a); return [x, -y]; };
    const g = grow, half = [[50, 13 + g, 0], [84, 9.5 + g, 26], [RO + 8, 46 + g, 0], [RO + 8, 29 - g, 0]];
    const right = half.map(([r, t, c]) => [...q(r, -t), c]), left = half.slice().reverse().map(([r, t, c]) => [...q(r, t), c]);
    return draw(rounded([...right, [...q(107 + g * 2.2, 0), 13], ...left], 7));
  };
  const at = Array.from({ length: forks }, (_, i) => (i / forks) * T + Math.PI / 2);
  const castle = Array.from({ length: 48 }, (_, i) => pt(i % 4 < 2 ? 51 : 45, (i / 48) * T)).map((p) => p.map(f).join(",")).join(" ");
  const hex = Array.from({ length: 6 }, (_, i) => pt(13, (i / 6) * T).map(f).join(",")).join(" ");
  const flash = (m) => {
    const a = (t) => m + t, p = [], q = [];
    for (let k = 0; k <= 20; k++) { const t = -0.82 + (k / 20) * 1.16; p.push(pt(311, a(t))); q.unshift(pt(309 - 23 * (k / 20), a(t))); }
    const cut = [0, 1, 2].map((k) => { const t = 0.385 + k * 0.085; return draw([pt(311, a(t)), pt(311, a(t + 0.05)), pt(286, a(t + 0.034)), pt(286, a(t - 0.016))]); }).join("");
    return draw([...p, ...q]) + cut;
  };
  return `<g class="whl">
<defs><clipPath id="${id}"><circle r="${RO}"/></clipPath></defs>
${c(R, "rb")}${c(R - 8, "ln")}${c(R - 15, "ln f")}${c(R - 31, "ln")}
<g class="nib">${ring(60, (a) => `<path d="M${s(R - 29, a)}L${s(R - 24, a)}"/>`)}</g>
<path class="fls" d="${flash(Math.PI)}${flash(0)}"/>
${c(268, "ln f")}${c(257, "ln")}${c(250, "ln f")}
${c(243, "flg")}${c(236, "dsh")}
${ring(10, (a) => `<circle class="pip" cx="${f(pt(230, a + 0.2)[0])}" cy="${f(pt(230, a + 0.2)[1])}" r="3.4"/>`)}
<circle class="lip" r="224"/><circle class="lipin" r="181"/>${c(224, "lipe")}${c(178, "ln f")}
<path class="glw" d="M${s(204, 2.9)}A204 204 0 0 1 ${s(204, 1.25)}"/>
<g class="vlv" transform="rotate(32)"><rect x="-4" y="-240" width="8" height="18" rx="3.5"/><path d="M-4 -234H4"/></g>
${c(RO + 7, "stp")}
<g clip-path="url(#${id})">${c(RO, "well")}${c(146, "ln f")}${c(128, "drm d2")}${ring(42, (a) => `<path class="vnt" d="M${s(132, a)}L${s(141, a)}"/>`)}${c(104, "ln f")}
<path class="wal" d="${at.map((a) => fork(a, 4.2)).join("")}" transform="translate(2.2 3)"/><path class="fce" d="${at.map((a) => fork(a)).join("")}"/>
${at.map((a) => { const k = (r, t) => `${f(r * Math.cos(a) - t * Math.sin(a))} ${f(-(r * Math.sin(a) + t * Math.cos(a)))}`; return `<path class="rdg" d="M${k(62, 0)}L${k(92, 0)}L${k(150, 32)}M${k(92, 0)}L${k(150, -32)}"/>`; }).join("")}</g>
${c(RO, "lipe")}
<g transform="scale(${HUB})">${c(74, "hub")}${c(69, "ln f")}<g class="mrk">${ring(36, (a) => `<path d="M${s(58.5, a)}L${s(66, a)}"/>`)}</g>${c(56, "ln")}
<polygon class="nut" points="${castle}"/>${c(38, "nt2")}${c(31, "ln")}
${ring(6, (a) => `<path class="tab" d="M${s(24, a + 0.24)}L${s(30, a + 0.2)}A30 30 0 0 0 ${s(30, a + 0.84)}L${s(24, a + 0.8)}Z"/>`)}
${c(20, "axl")}<polygon class="sok" points="${hex}"/></g></g>`;
}
