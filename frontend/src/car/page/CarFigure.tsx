import { useEffect, useRef, useState, type PointerEvent } from "react";
import { AXLES, SLIDES, css, defs, svgSide, svgTop } from "virtual:car-drawing";
import { MOVE_MS, poseFlaps } from "../pose";
import { CAPTION, CLOSE_BOX, INSIDE_NOTE, PARTS, type NumberedPart } from "./facts";
import { RichText } from "./RichText";

type View = "side" | "top";
type Box = { x: number; y: number; w: number; h: number };

/** Made once: React compares `dangerouslySetInnerHTML` by object, so a new one each render would
 *  re-parse all 290 KB of drawing and throw away the flaps' pose. */
const HTML = { defs: { __html: defs }, side: { __html: svgSide }, top: { __html: svgTop } };

const viewBox = (svg: string): Box => {
  const [x, y, w, h] = /viewBox="([^"]+)"/.exec(svg)![1].split(/[\s,]+/).map(Number);
  return { x, y, w, h };
};
const BOX: Record<View, Box> = { side: viewBox(svgSide), top: viewBox(svgTop) };

/** The numbered dots over one picture of the car, placed in the drawing's own units. They only
 *  point; the list under the card carries the words. */
function Dots({ parts, at, box, lit }: { parts: NumberedPart[]; at: View; box: Box; lit: number | null }) {
  const shown = parts.filter((p) => p[at]);
  return (
    <ol className="car-dots" aria-hidden="true" data-lit={shown.some((p) => p.n === lit) || undefined}>
      {shown.map((p) => {
        const [x, y] = p[at]!;
        return (
          <li
            key={p.n}
            className="car-dot"
            data-lit={p.n === lit || undefined}
            style={{ left: `${((x - box.x) / box.w) * 100}%`, top: `${((y - box.y) / box.h) * 100}%` }}
          >
            {p.n}
          </li>
        );
      })}
    </ol>
  );
}

/** The car drawing and its three switches: Corner / Straight mode, See-through, Side / Top, with
 *  numbered dots on what changed and, under the card, the list that explains them.
 *
 *  The drawing arrives as finished SVG text (`virtual:car-drawing`, written at build time) and is
 *  set once; nothing here re-renders it. The switches only change a class (`see`), which view is
 *  shown, and the flaps' transforms (`poseFlaps`).
 *
 *  The dots follow what's on screen: the outside parts, or with See-through from the side, the
 *  parts under the engine cover. On a phone those are too small to point at, so an enlarged copy
 *  of the engine window (a `<use>` of the side view) shows under the car with its own dots.
 *
 *  Like the countdown card, it stays dark in light mode: the drawing's greys are made for a dark
 *  background. Its colours are fixed in car-page.css to match the drawing; only its shadow follows
 *  the page's mode. */
export function CarFigure() {
  const [view, setView] = useState<View>("side");
  const [straight, setStraight] = useState(false);
  const [see, setSee] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const figureRef = useRef<HTMLElement>(null);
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

  const inside = see && view === "side";
  const group = inside ? "inside" : "outside";
  const shown = PARTS.filter((p) => p.group === group);
  const lit = hover ?? picked;

  /** Light a part's dot, turning the car so it can be seen, and bring the card into view. */
  const pick = (part: NumberedPart) => {
    if (picked === part.n) {
      setPicked(null);
      return;
    }
    setPicked(part.n);
    if (part.group === "inside") {
      setSee(true);
      setView("side");
    } else {
      if (inside) setSee(false);
      if (!part[view]) setView("side");
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    figureRef.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  };

  // A mouse lights the dot while it points; a keyboard while the name has focus. Touch only picks,
  // so a tapped name doesn't stay lit after its dot is turned off.
  const point = (n: number | null) => (e: PointerEvent) => {
    if (e.pointerType === "mouse") setHover(n);
  };

  return (
    <>
      <section ref={figureRef} className="car-figure" aria-label="The car">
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
          {(["side", "top"] as const).map((v) => (
            <div key={v} className="car-figure__view" hidden={view !== v} data-group={group}>
              <div dangerouslySetInnerHTML={HTML[v]} />
              <Dots parts={shown} at={v} box={BOX[v]} lit={lit} />
            </div>
          ))}
          {/* Phones only (car-page.css): the engine window enlarged, so its parts can be pointed at.
              A <use> copy, so the See-through state reaches it as the --x variable, not a class. */}
          {inside && (
            <figure className="car-figure__close">
              <figcaption>Under the engine cover</figcaption>
              <div className="car-figure__view">
                <svg viewBox={`${CLOSE_BOX.x} ${CLOSE_BOX.y} ${CLOSE_BOX.w} ${CLOSE_BOX.h}`} aria-hidden="true">
                  <use href="#carSide" />
                </svg>
                <Dots parts={shown} at="side" box={CLOSE_BOX} lit={lit} />
              </div>
            </figure>
          )}
        </div>

        <div className="car-figure__foot">
          <p className="car-figure__caption" aria-live="polite">
            <RichText text={straight ? CAPTION.straight : CAPTION.corner} />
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

      <section className="car-parts" aria-labelledby="car-parts-title">
        <h2 id="car-parts-title" className="car-section__title">
          What changed, part by part
        </h2>
        <div className="car-parts__groups">
          {(["outside", "inside"] as const).map((g) => (
            <div key={g} className="car-parts__group" data-shown={g === group || undefined}>
              <h3 className="car-parts__heading">
                {g === "outside" ? "On the outside" : "Under the engine cover"}
                {g === "inside" && <span className="car-parts__hint">with See-through</span>}
              </h3>
              <ol className="car-parts__list" start={g === "outside" ? 1 : PARTS.find((p) => p.group === g)!.n}>
                {PARTS.filter((p) => p.group === g).map((p) => (
                  <li key={p.n} className="car-part" data-lit={p.n === lit || undefined}>
                    <span className="car-part__num" aria-hidden="true">
                      {p.n}
                    </span>
                    <div className="car-part__body">
                      <button
                        type="button"
                        className="car-part__name"
                        aria-pressed={picked === p.n}
                        onClick={() => pick(p)}
                        onPointerEnter={point(p.n)}
                        onPointerLeave={point(null)}
                        onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHover(p.n)}
                        onBlur={() => setHover(null)}
                      >
                        {p.name}
                      </button>
                      <p className="car-part__text">
                        <RichText text={p.text} />
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              {g === "inside" && <p className="car-parts__note">{INSIDE_NOTE}</p>}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
