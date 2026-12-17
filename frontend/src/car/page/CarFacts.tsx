import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import { useMode } from "../../hooks/useTheme";
import { entrance } from "../../motion";
import { DRAWING_NOTE, FACTS, OVERTAKE, SOURCES, SPLITS, SPLIT_LEAD, SPLIT_NOTE, engineShare, type Split } from "./facts";
import { CarSpeeds } from "./CarSpeeds";
import { Cite, RichText } from "./RichText";

const reveal = { variants: entrance, initial: "hidden", whileInView: "show", viewport: { once: true, margin: "-80px" } } as const;

/** The power split's two colours: the first two slots of the dataviz skill's validated palette,
 *  stepped for each mode. Text on them is near-black, which clears 4.5:1 on both. */
const SPLIT_COLOURS = {
  light: { "--split-engine": "#f47230", "--split-electric": "#257de0" },
  dark: { "--split-engine": "#e76624", "--split-electric": "#338ced" },
};

const kw = (v: Split["engine"]) => (typeof v === "number" ? `${v}` : `${v[0]}–${v[1]}`);

function SplitRow({ split }: { split: Split }) {
  const engine = split.stated ?? engineShare(split);
  const electric = 100 - engine;
  const label = `${split.year}: engine ${engine}%, ${kw(split.engine)} kW; electric motor ${electric}%, ${split.electric} kW`;
  return (
    <li className="car-split__row">
      <span className="car-split__year tabular">{split.year}</span>
      <div className="car-split__bar" role="img" aria-label={label} title={label}>
        <span className="car-split__part car-split__part--engine" style={{ flexGrow: engine }}>
          {engine}%
        </span>
        <span className="car-split__part car-split__part--electric" style={{ flexGrow: electric }}>
          {electric}%
        </span>
      </div>
      <span className="car-split__kw tabular">
        {kw(split.engine)} + {split.electric} kW
        <Cite ids={split.cite} />
      </span>
    </li>
  );
}

/** Below the car: the numbers that changed, where the power comes from, how overtaking works now,
 *  top speeds in 2025 and 2026, and every source. All words come from facts.ts; the speeds from
 *  speedData.ts. */
export function CarFacts() {
  const mode = useMode();

  return (
    <>
      <div className="car-facts">
        <motion.section className="glass card car-facts__card" aria-labelledby="car-numbers-title" {...reveal}>
          <h2 id="car-numbers-title" className="car-facts__title">
            Smaller, lighter, more electric
          </h2>
          <table className="car-table">
            <thead>
              <tr>
                <th scope="col">
                  <span className="car-sr">Fact</span>
                </th>
                <th scope="col" className="car-table__num">
                  2025
                </th>
                <th scope="col" className="car-table__num">
                  2026
                </th>
              </tr>
            </thead>
            <tbody>
              {FACTS.map((f) => (
                <tr key={f.name}>
                  <th scope="row">
                    {f.name}
                    <Cite ids={f.cite} />
                  </th>
                  <td className="car-table__num car-table__before">{f.before}</td>
                  <td className="car-table__num car-table__after">{f.after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.section>

        <motion.section
          className="glass card car-facts__card car-split"
          aria-labelledby="car-split-title"
          style={SPLIT_COLOURS[mode] as CSSProperties}
          {...reveal}
        >
          <h2 id="car-split-title" className="car-facts__title">
            Where the power comes from
          </h2>
          <p className="car-facts__lead">
            <RichText text={SPLIT_LEAD} />
          </p>
          <ul className="car-split__key" aria-label="Colours">
            <li>
              <span className="car-split__swatch car-split__swatch--engine" aria-hidden="true" />
              Engine
            </li>
            <li>
              <span className="car-split__swatch car-split__swatch--electric" aria-hidden="true" />
              Electric motor
            </li>
          </ul>
          <ol className="car-split__rows">
            {SPLITS.map((s) => (
              <SplitRow key={s.year} split={s} />
            ))}
          </ol>
          <p className="car-facts__note">
            <RichText text={SPLIT_NOTE} />
          </p>
        </motion.section>
      </div>

      <div className="car-facts car-facts--cards">
        {OVERTAKE.map((card) => (
          <motion.section key={card.title} className="glass card car-facts__card" {...reveal}>
            <h2 className="car-facts__title">{card.title}</h2>
            <p className="car-facts__text">
              <RichText text={card.text} />
            </p>
          </motion.section>
        ))}
      </div>

      <div className="car-facts car-facts--wide">
        <motion.section className="glass card car-facts__card" aria-labelledby="car-speeds-title" {...reveal}>
          <CarSpeeds />
        </motion.section>
      </div>

      <motion.section className="car-sources" aria-labelledby="car-sources-title" {...reveal}>
        <h2 id="car-sources-title" className="car-section__title">
          Sources
        </h2>
        <p className="car-facts__note">
          <RichText text={DRAWING_NOTE} />
        </p>
        <ol className="car-sources__list">
          {SOURCES.map((s, i) => (
            <li key={s.id} id={`source-${i + 1}`}>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.title}
              </a>
              <span className="car-sources__meta">
                {" "}
                · {s.site}
                {s.date && <> · {s.date}</>}
              </span>
            </li>
          ))}
        </ol>
      </motion.section>
    </>
  );
}
