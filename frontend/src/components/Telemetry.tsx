import { Suspense, lazy, useEffect, useRef, useState, type CSSProperties } from "react";
import { useInView } from "framer-motion";
import type { ApiState } from "../hooks/useApi";
import type { Lap, PitStop, PositionRow, Race, RaceControlRow, Stint, WeatherRow } from "../api/types";
import type { DriverPair, TeamRoster, TeamSlug } from "../teams";
import type { PairDelta } from "../lib/delta";
import { summarizeRace, type RaceSummary } from "../lib/raceStory";
import { SectionHeading } from "./SectionHeading";
import { RaceSelector } from "./RaceSelector";
import { SeasonSelector } from "./SeasonSelector";
import { TeamSwitcher } from "./TeamSwitcher";
import { StatTiles } from "./StatTiles";
import { Reveal } from "./Reveal";
import { Skeleton } from "./Skeleton";
import { HeroCircuit } from "./HeroCircuit";
import { circuitForRace } from "../lib/heroCircuit";
import { normalizeHash } from "../viewState";

// Recharts is only ever needed for this one section — lazy-loading keeps it
// out of the initial bundle, and `near` below keeps these from rendering
// (which is what starts the download) until someone gets close to them.
const LapTimeChart = lazy(() => import("./LapTimeChart").then((m) => ({ default: m.LapTimeChart })));
const DeltaChart = lazy(() => import("./DeltaChart").then((m) => ({ default: m.DeltaChart })));
const TireStrategy = lazy(() => import("./TireStrategy").then((m) => ({ default: m.TireStrategy })));
const PitStopChart = lazy(() => import("./PitStopChart").then((m) => ({ default: m.PitStopChart })));
const PositionChart = lazy(() => import("./PositionChart").then((m) => ({ default: m.PositionChart })));
const WeatherChart = lazy(() => import("./WeatherChart").then((m) => ({ default: m.WeatherChart })));
const RaceControlFeed = lazy(() =>
  import("./RaceControlFeed").then((m) => ({ default: m.RaceControlFeed })),
);

/** How far below the screen the charts start loading: about a screenful, so
 *  they're usually in place by the time someone scrolls down to them. */
const CHARTS_NEAR = "800px 0px";

/** Each card's usual height in px, in the order they're rendered: two columns
 *  wide, in one column on a tablet, and on a phone. Only holds their place, so
 *  the page below doesn't jump when they load; the cards still size themselves. */
const CHART_PLATES: { wide?: boolean; heights: [desktop: number, tablet: number, phone: number] }[] = [
  { wide: true, heights: [409, 450, 418] }, // lap times
  { wide: true, heights: [369, 410, 418] }, // delta
  { heights: [390, 199, 250] }, // tire strategy
  { heights: [390, 349, 370] }, // pit stops
  { wide: true, heights: [349, 349, 342] }, // track position
  { heights: [476, 349, 342] }, // weather
  { heights: [476, 476, 506] }, // race control
];

function ChartPlates() {
  return CHART_PLATES.map(({ wide, heights: [desktop, tablet, phone] }, i) => (
    <div
      key={i}
      className={`chart-plate${wide ? " card--wide" : ""}`}
      style={
        {
          "--plate-h": `${desktop}px`,
          "--plate-h-tablet": `${tablet}px`,
          "--plate-h-phone": `${phone}px`,
        } as CSSProperties
      }
    >
      <Skeleton height="100%" />
    </div>
  ));
}

interface Props {
  seasons: number[];
  season: number | null;
  onSelectSeason: (season: number) => void;
  races: Race[];
  selected: number | null;
  onSelectRace: (sessionKey: number) => void;
  race: Race | null;
  raceLabel: string;
  racesError: string | null;
  pair: DriverPair | null;
  /** Rosters + the shared pair setter power the in-section pair switcher —
   *  the same TeamSwitcher the hero uses, wired to App's one setPair (no
   *  duplicate pair state), so a visitor can change the head-to-head pair
   *  without scrolling back up to Overview. */
  rosters: TeamRoster[];
  onSelectPair: (a: number, b: number) => void;
  onSelectTeam: (slug: TeamSlug) => void;
  laps: ApiState<Lap[]>;
  stints: ApiState<Stint[]>;
  pit: ApiState<PitStop[]>;
  positions: ApiState<PositionRow[]>;
  weather: ApiState<WeatherRow[]>;
  raceControl: ApiState<RaceControlRow[]>;
  deltaRows: PairDelta[];
}

/** #compare section body: pick a race and two drivers (a team's pair or any
 *  head-to-head), watch the race replay, then the StatTiles summary and every
 *  OpenF1 telemetry chart — laps, delta, tires, pit stops, track position,
 *  weather, race control. It's the one section where OpenF1's own gaps
 *  (Sakhir/Jeddah shipped a roster with zero telemetry) are visible and
 *  explained rather than silently empty. */
export function Telemetry({
  seasons,
  season,
  onSelectSeason,
  races,
  selected,
  onSelectRace,
  race,
  raceLabel,
  racesError,
  pair,
  rosters,
  onSelectPair,
  onSelectTeam,
  laps,
  stints,
  pit,
  positions,
  weather,
  raceControl,
  deltaRows,
}: Props) {
  const emptyRace = laps.data !== null && laps.data.length === 0;

  // Atomic per-race snapshot for the header insight + stat tiles: the race
  // label and every derived number are captured together, and only once
  // every fetch they read from has settled — so a race switch can never
  // show a fresh label over stale values (or one tile ahead of another).
  // While the next race's data is in flight the previous snapshot holds,
  // dimmed. Charts keep their own per-fetch hold-previous behavior — each
  // is self-consistent; the lie was only ever in this cross-referenced
  // summary.
  const [snap, setSnap] = useState<{ summary: RaceSummary; raceLabel: string } | null>(null);
  useEffect(() => {
    if (laps.loading || pit.loading || raceControl.loading || laps.data === null) return;
    // Guard the one-render gap right after a race switch: `selected` (and
    // raceLabel with it) has already moved, but useApi hasn't flipped
    // `loading` yet, so the held data still belongs to the previous race —
    // capturing in that frame would recreate the exact fresh-label/
    // stale-numbers mix this snapshot exists to prevent. The rows carry
    // their own session_key, so only capture when the data agrees with the
    // selection. (An empty payload has no rows to check — but also no stale
    // numbers to lie with; its "no lap data" story is safe either way.)
    const dataMatchesSelection = (rows: { session_key: number }[] | null) =>
      rows === null || rows.length === 0 || selected === null || rows[0].session_key === selected;
    if (
      !dataMatchesSelection(laps.data) ||
      !dataMatchesSelection(pit.data) ||
      !dataMatchesSelection(raceControl.data)
    )
      return;
    setSnap({
      summary: summarizeRace(laps.data, pit.data ?? [], raceControl.data ?? [], deltaRows, pair),
      raceLabel,
    });
  }, [laps, pit, raceControl, deltaRows, pair, raceLabel, selected]);
  const summaryStale = laps.loading || pit.loading || raceControl.loading;

  const chartsRef = useRef<HTMLElement>(null);
  const scrolledNear = useInView(chartsRef, { once: true, margin: CHARTS_NEAR });
  // A link to #about ends up right below the charts, so they load straight
  // away: App.tsx jumps there once the page's height has settled, and charts
  // arriving after the jump would move it.
  const [opensBelow] = useState(() => normalizeHash(window.location.hash) === "about");
  const near = scrolledNear || opensBelow;

  return (
    <>
      <SectionHeading
        index={5}
        eyebrow="Compare drivers"
        title="Pick a race and two drivers."
        description="Choose a team to compare its two drivers, or pick Head-to-Head for any two. Everything below is real timing data from that race: pace, tires, pit stops, running order, weather and race control."
        aside={
          snap && (
            <div
              className="overview__insight glass overview__insight--aside"
              style={{
                filter: summaryStale ? "opacity(0.55)" : "opacity(1)",
                transition: "filter 0.2s ease",
              }}
            >
              <p className="overview__insight-eyebrow">{snap.raceLabel}</p>
              <p className="overview__insight-text">{snap.summary.story}</p>
            </div>
          )
        }
      />

      <div className="filters">
        <SeasonSelector seasons={seasons} value={season} onChange={onSelectSeason} />
        <RaceSelector races={races} value={selected} onChange={onSelectRace} />
        {race && (
          <span className="filters__meta">
            {race.country_name} · {race.circuit_short_name}
          </span>
        )}
        {emptyRace && (
          <span className="filters__note">
            OpenF1 published no telemetry for this race — every panel below is
            empty by design, not by error.
          </span>
        )}
        {racesError && <span className="filters__note">{racesError}</span>}
      </div>

      {rosters.length > 0 && pair && (
        <div className="telemetry__pair-switcher">
          <TeamSwitcher
            rosters={rosters}
            pair={pair}
            onSelectPair={onSelectPair}
            onSelectTeam={onSelectTeam}
          />
        </div>
      )}

      {/* Race replay: the whole card, caption included, is left out for a
          circuit without an outline (older seasons' venues may have none). */}
      {race && circuitForRace(race) && (
        <Reveal>
          <div className="replay glass">
            <HeroCircuit
              race={race}
              laps={laps.data ?? []}
              pit={pit.data ?? []}
              raceControl={raceControl.data ?? []}
              pair={pair}
            />
            {pair && !emptyRace && (
              <p className="replay__caption">
                <strong>Race replay.</strong> The two dots are {pair[0].acronym} and{" "}
                {pair[1].acronym}, moving at their real lap-by-lap pace through
                the stretch of this race with the most pit stops, one loop per
                race lap. The coloured arc between them is the time gap.
              </p>
            )}
          </div>
        </Reveal>
      )}

      <StatTiles summary={snap?.summary ?? null} loading={summaryStale} />

      <main className="grid" ref={chartsRef}>
        {near ? (
          <Suspense fallback={<ChartPlates />}>
            <Reveal wide>
              <LapTimeChart
                laps={laps.data ?? []}
                pit={pit.data ?? []}
                raceControl={raceControl.data ?? []}
                pair={pair}
                loading={laps.loading}
                error={laps.error}
              />
            </Reveal>
            <Reveal wide>
              <DeltaChart rows={deltaRows} pair={pair} loading={laps.loading} error={laps.error} />
            </Reveal>
            <Reveal>
              <TireStrategy stints={stints.data ?? []} pair={pair} loading={stints.loading} error={stints.error} />
            </Reveal>
            <Reveal delay={0.08}>
              <PitStopChart pit={pit.data ?? []} pair={pair} loading={pit.loading} error={pit.error} />
            </Reveal>
            <Reveal wide>
              <PositionChart
                positions={positions.data ?? []}
                pair={pair}
                loading={positions.loading}
                error={positions.error}
              />
            </Reveal>
            <Reveal>
              <WeatherChart weather={weather.data ?? []} loading={weather.loading} error={weather.error} />
            </Reveal>
            <Reveal delay={0.08}>
              <RaceControlFeed
                raceControl={raceControl.data ?? []}
                loading={raceControl.loading}
                error={raceControl.error}
              />
            </Reveal>
          </Suspense>
        ) : (
          <ChartPlates />
        )}
      </main>
    </>
  );
}
