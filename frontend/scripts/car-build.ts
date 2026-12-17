/**
 * Writes the finished car drawing as JSON on stdout: the SVG text, its CSS and the numbers that move
 * the flaps. The `/car` page gets it at build time through `virtual:car-drawing` (see `carDrawing` in
 * vite.config.ts), because building it takes about 1.5 s, nearly all in the rear wing's gap solver.
 *
 * Run in frontend/: `node scripts/car-build.ts`
 */
import { css, defs, svgSide, svgTop } from "../src/car/drawing.ts";
import { AXLES, SLIDES } from "../src/car/flapMotion.ts";

/** Where the drawing's rules reach: inside `.car`, or inside a `<use>` copy of a view (the page's
 *  close-up). A copy has no `.car` above it, only its own copy of `#carSide` or `#carTop`.
 *  `:where` adds no weight, so the drawing's rules keep their own and the page can still override. */
export const SCOPE = ":where(.car, #carSide, #carTop)";

/** One selector, scoped. `.car svg *` is the only rule about the views' own elements: in a copy that
 *  is everything under the view's group. `.car` and `.car.see` stay as they are: they set `--x`, which
 *  reaches a copy by inheritance. */
const scope = (s: string) => {
  if (s === ".car svg *") return ":where(.car svg, #carSide, #carTop) *";
  if (s.startsWith(".car ")) return `${SCOPE} ${s.slice(5)}`;
  return /^\.car(?![\w-])/.test(s) ? s : `${SCOPE} ${s}`;
};

/** The drawing's class names are short (`.panel`, `.dark`, `.glass`...) and `.glass` is also the
 *  site's frosted surface, so on the page every rule only reaches inside the drawing. The sheet has
 *  no at-rules, so each `{` opens a rule and the text before it is a selector list. */
export const scoped = (sheet: string) =>
  sheet.replace(/(^|})([^{}]+)\{/g, (_, end: string, list: string) =>
    `${end}${list.split(",").map((s) => scope(s.trim())).join(",")}{`);

if (import.meta.main) {
  if (css.includes("@")) throw new Error("car-build: the drawing's CSS has an at-rule now; `scoped` can't handle it");
  process.stdout.write(JSON.stringify({ svgSide, svgTop, defs, css: scoped(css), AXLES, SLIDES }));
}
