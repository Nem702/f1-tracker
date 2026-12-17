import { useState, type CSSProperties } from "react";
import { GlassSelect } from "../../components/GlassSelect";
import { useMode } from "../../hooks/useTheme";
import { TEAM_NAMES } from "../../teams";
import { SPEED_LEAD, SPEED_NOTE, SPEED_TITLE } from "./facts";
import { Cite, RichText } from "./RichText";
import { SPEED_CIRCUITS } from "./speedData";
import { SCALE_SPAN, YEARS, scale, typical, type SpeedRow, type TopSpeed } from "./speeds";

const [BEFORE, AFTER] = YEARS;

/** 2025 recedes, 2026 is the point: the de-emphasis grey and the blue of the dataviz skill's
 *  palette, stepped for each mode. Both clear 3:1 on the card and stay apart for colour-blind
 *  readers (checked with the skill's validator); 2025 is also a ring and 2026 a dot. */
const SPEED_COLOURS = {
  light: { "--speed-before": "#7e818c", "--speed-after": "#257de0" },
  dark: { "--speed-before": "#8b8c94", "--speed-after": "#338ced" },
};

/** How many tens of km/h the scale spans: the CSS draws a hairline at each. */
const SCALE_STEPS = { "--speed-steps": String(SCALE_SPAN / 10) };

/** "+6", "−9", "0", with a real minus sign. */
const signed = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "0");

const kmh = (s: TopSpeed | null) => (s ? String(s.kmh) : "–");

function Row({ row, at }: { row: SpeedRow; at: (kmh: number) => number }) {
  const before = row.speed[BEFORE];
  const after = row.speed[AFTER];
  const shown = YEARS.filter((y) => row.speed[y]);
  const mid = shown.reduce((sum, y) => sum + at(row.speed[y]!.kmh), 0) / shown.length;

  return (
    // Focusable, so the keyboard reaches the same details as a pointer: whose car and which lap.
    <li className="car-speeds__row" tabIndex={0}>
      <span className="car-speeds__team">{TEAM_NAMES[row.team]}</span>
      <span className="car-speeds__track" aria-hidden="true">
        {before && after && (
          <span
            className="car-speeds__link"
            style={{ left: `${Math.min(at(before.kmh), at(after.kmh))}%`, width: `${Math.abs(at(after.kmh) - at(before.kmh))}%` }}
          />
        )}
        {before && <span className="car-speeds__dot car-speeds__dot--before" style={{ left: `${at(before.kmh)}%` }} />}
        {after && <span className="car-speeds__dot car-speeds__dot--after" style={{ left: `${at(after.kmh)}%` }} />}
        <span className="car-speeds__tip" style={{ "--x": `${mid}%` } as CSSProperties}>
          {[...shown].reverse().map((y) => (
            <span key={y} className="car-speeds__tip-row">
              <span className={`car-speeds__key car-speeds__key--${y === BEFORE ? "before" : "after"}`} />
              <span className="car-speeds__tip-year">{y}</span>
              <strong className="tabular">{row.speed[y]!.kmh} km/h</strong>
              <span>
                {row.speed[y]!.driver}, lap {row.speed[y]!.lap}
              </span>
            </span>
          ))}
        </span>
      </span>
      {[before, after].map((s, i) => (
        <span key={YEARS[i]} className={`car-speeds__num car-speeds__num--${i ? "after" : "before"} tabular`}>
          <span className="car-sr">{YEARS[i]}: </span>
          <span aria-hidden={!s}>{kmh(s)}</span>
          {!s && <span className="car-sr">none</span>}
        </span>
      ))}
      <span className="car-speeds__num car-speeds__change tabular">
        {before && after && (
          <>
            <span className="car-sr">change: </span>
            {signed(after.kmh - before.kmh)}
          </>
        )}
      </span>
      <span className="car-sr">
        {shown.map((y) => ` Fastest in ${y}: ${row.speed[y]!.driver}, lap ${row.speed[y]!.lap}.`).join("")}
      </span>
    </li>
  );
}

/** The top speed card: one circuit at a time, each team's 2025 and 2026 on one scale. Every circuit's
 *  scale is equally wide (SCALE_SPAN), so the same gap looks the same size at every circuit. */
export function CarSpeeds() {
  const mode = useMode();
  const [index, setIndex] = useState(0);
  const circuit = SPEED_CIRCUITS[index];
  const { ticks, at } = scale(circuit);
  const typ = YEARS.map((y) => typical(circuit, y));

  return (
    <div className="car-speeds" style={{ ...SPEED_COLOURS[mode], ...SCALE_STEPS } as CSSProperties}>
      <h2 id="car-speeds-title" className="car-facts__title">
        {SPEED_TITLE}
      </h2>
      <p className="car-facts__lead">
        <RichText text={SPEED_LEAD} />
      </p>

      <div className="car-speeds__bar">
        <GlassSelect
          ariaLabel="Circuit"
          label="Circuit"
          groups={[{ options: SPEED_CIRCUITS.map((c, i) => ({ value: i, label: c.location })) }]}
          value={index}
          onChange={setIndex}
        />
        <p className="car-speeds__typical">
          Typical team{" "}
          <strong className="tabular" aria-hidden="true">
            {typ[0]} → {typ[1]} km/h
          </strong>
          <span className="car-sr">
            {typ[0]} km/h in {BEFORE}, {typ[1]} km/h in {AFTER},
          </span>{" "}
          <span className="car-speeds__typical-change tabular">{signed(typ[1] - typ[0])}</span>
          <Cite ids={["openf1"]} />
        </p>
        <ul className="car-speeds__key-list" aria-label="Key">
          <li>
            <span className="car-speeds__key car-speeds__key--before" aria-hidden="true" />
            {BEFORE}
          </li>
          <li>
            <span className="car-speeds__key car-speeds__key--after" aria-hidden="true" />
            {AFTER}
          </li>
        </ul>
      </div>

      <div className="car-speeds__head" aria-hidden="true">
        <span />
        <span className="car-speeds__head-scale">Top speed, km/h</span>
        <span>{BEFORE}</span>
        <span>{AFTER}</span>
        <span>Change</span>
      </div>
      <ol className="car-speeds__rows" aria-label={`Top speed in km/h by team at ${circuit.location}`}>
        {circuit.rows.map((row) => (
          <Row key={row.team} row={row} at={at} />
        ))}
      </ol>
      <div className="car-speeds__axis" aria-hidden="true">
        <span />
        <span className="car-speeds__ticks">
          {ticks.map((t) => (
            <span key={t} className="car-speeds__tick tabular" style={{ left: `${at(t)}%` }}>
              {t}
            </span>
          ))}
        </span>
      </div>

      {circuit.didNotStart.map(({ team, year }) => (
        <p key={`${team}-${year}`} className="car-facts__note">
          {TEAM_NAMES[team]}'s cars didn't start the {year} race.
          <Cite ids={["jolpica"]} />
        </p>
      ))}
      <p className="car-facts__note">
        <RichText text={SPEED_NOTE} />
      </p>
    </div>
  );
}
