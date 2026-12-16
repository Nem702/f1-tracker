/**
 * Writes the finished car drawing as JSON on stdout: the SVG text, its CSS and the numbers that move
 * the flaps. The `/car` page gets it at build time through `virtual:car-drawing` (see `carDrawing` in
 * vite.config.ts), because building it takes about 1.5 s, nearly all in the rear wing's gap solver.
 *
 * Run in frontend/: `node scripts/car-build.ts`
 */
import { css, defs, svgSide, svgTop } from "../src/car/drawing.ts";
import { AXLES, SLIDES } from "../src/car/flapMotion.ts";

/** The drawing's class names are short (`.panel`, `.dark`, `.glass`...) and `.glass` is also the
 *  site's frosted surface, so on the page every rule only reaches inside `.car`. The sheet has no
 *  at-rules, so each `{` opens a rule and the text before it is a selector list. */
export const scoped = (sheet: string) =>
  sheet.replace(/(^|})([^{}]+)\{/g, (_, end: string, list: string) =>
    `${end}${list.split(",").map((s) => s.trim()).map((s) => (/^\.car(?![\w-])/.test(s) ? s : `.car ${s}`)).join(",")}{`);

if (import.meta.main) {
  if (css.includes("@")) throw new Error("car-build: the drawing's CSS has an at-rule now; `scoped` can't handle it");
  process.stdout.write(JSON.stringify({ svgSide, svgTop, defs, css: scoped(css), AXLES, SLIDES }));
}
