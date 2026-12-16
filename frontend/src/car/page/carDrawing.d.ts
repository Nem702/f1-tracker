/** The finished car drawing, written at build time by `scripts/car-build.ts` (see `carDrawing` in
 *  vite.config.ts). Building it in the browser would take about 1.5 s. */
declare module "virtual:car-drawing" {
  /** The two views as SVG text. Each part is a `<g data-part="…">`. */
  export const svgSide: string;
  export const svgTop: string;
  /** Colours, patterns and clip paths both views use: in the page once, outside `.car`. */
  export const defs: string;
  /** The drawing's CSS, every rule inside `.car`. */
  export const css: string;
  /** The numbers `poseFlaps` (src/car/pose.ts) needs for Corner / Straight mode. */
  export const AXLES: Record<string, { pivot: number[]; rod: number[]; deg: number }>;
  export const SLIDES: Record<string, number[][]>;
}
