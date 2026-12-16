import { useEffect, useRef, useState } from "react";
import { AXLES, SLIDES, css, defs, svgSide, svgTop } from "virtual:car-drawing";
import { MOVE_MS, poseFlaps } from "../pose";

type View = "side" | "top";

/** Made once: React compares `dangerouslySetInnerHTML` by object, so a new one each render would
 *  re-parse all 290 KB of drawing and throw away the flaps' pose. */
const HTML = { defs: { __html: defs }, side: { __html: svgSide }, top: { __html: svgTop } };

const CAPTION = {
  corner: "Corner mode: the flaps stand steep, pressing the car onto the road for grip.",
  straight: "Straight mode: the flaps lie flatter, so the car slips through the air faster.",
};

/** The car drawing and its three switches: Corner / Straight mode, See-through, Side / Top.
 *
 *  The drawing arrives as finished SVG text (`virtual:car-drawing`, written at build time) and is
 *  set once; nothing here re-renders it. The switches only change a class (`see`), which view is
 *  shown, and the flaps' transforms (`poseFlaps`). Every part keeps its `data-part` name, so
 *  labels can point at it later.
 *
 *  Like the countdown card, it stays dark in light mode: the drawing's greys are made for a dark
 *  background. Its colours are fixed in car-page.css to match the drawing; only its shadow follows
 *  the page's mode. */
export function CarFigure() {
  const [view, setView] = useState<View>("side");
  const [straight, setStraight] = useState(false);
  const [see, setSee] = useState(false);
  const carRef = useRef<HTMLDivElement>(null);
  const flaps = useRef(0); // where the flaps are now: 0 corner, 1 straight
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const setMode = (toStraight: boolean) => {
    setStraight(toStraight);
    const root = carRef.current;
    if (!root) return;
    cancelAnimationFrame(frame.current);
    const to = toStraight ? 1 : 0;
    const from = flaps.current;
    const pose = (k: number) => {
      flaps.current = k;
      poseFlaps(root, k, AXLES, SLIDES);
    };
    // Real time: the rules allow 0.4 s for the whole move. Turning back halfway takes half as long.
    const ms = MOVE_MS * Math.abs(to - from);
    if (ms === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      pose(to);
      return;
    }
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / ms));
      pose(from + (to - from) * p * p * (3 - 2 * p));
      if (p < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  return (
    <section className="car-figure" aria-label="The car">
      <style>{css}</style>

      <div className="car-figure__bar">
        <div className="car-seg car-seg--mode" role="group" aria-label="Wing mode">
          <button type="button" aria-pressed={!straight} onClick={() => setMode(false)}>
            Corner mode
          </button>
          <button type="button" aria-pressed={straight} onClick={() => setMode(true)}>
            Straight mode
          </button>
        </div>
        <button
          type="button"
          className="car-toggle car-toggle--see"
          aria-pressed={see}
          onClick={() => setSee((on) => !on)}
        >
          See-through
        </button>
        <div className="car-seg car-seg--view" role="group" aria-label="View">
          {(["side", "top"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>
              {v === "side" ? "Side" : "Top"}
            </button>
          ))}
        </div>
      </div>

      {/* Outside .car: the drawing's `.car svg` rule would stretch this hidden one. */}
      <div className="car-figure__defs" dangerouslySetInnerHTML={HTML.defs} />
      <div ref={carRef} className={see ? "car see" : "car"}>
        <div className="car-figure__view" hidden={view !== "side"} dangerouslySetInnerHTML={HTML.side} />
        <div className="car-figure__view" hidden={view !== "top"} dangerouslySetInnerHTML={HTML.top} />
      </div>

      <div className="car-figure__foot">
        <p className="car-figure__caption" aria-live="polite">
          {straight ? CAPTION.straight : CAPTION.corner}
        </p>
        {/* Only the colours on screen: See-through brings both, and the top view has no windows.
            Hidden ones keep their space, so the card doesn't change height. */}
        <ul className="car-figure__key" aria-label="Colours">
          <li data-off={!see || undefined}>
            <span className="car-figure__swatch car-figure__swatch--moves" aria-hidden="true" />
            Moves with the mode
          </li>
          <li data-off={!see || view !== "side" || undefined}>
            <span className="car-figure__swatch car-figure__swatch--inside" aria-hidden="true" />
            See-through window
          </li>
        </ul>
      </div>
    </section>
  );
}
