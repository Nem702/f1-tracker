import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { MotionConfig, motion } from "framer-motion";
import { api } from "./api/client";
import { useApi, type ApiState } from "./hooks/useApi";
import type { Race } from "./api/types";
import { useScrollSpy } from "./hooks/useScrollSpy";
import { setTint, useMode, useTheme } from "./hooks/useTheme";
import { cssVars, tintForPair } from "./theme";
import {
  buildRosters,
  defaultTeam,
  findDriver,
  pairTeamSlug,
  raceEntrants,
  TEAM_ORDER,
  type DriverPair,
  type TeamSlug,
} from "./teams";
import { HERO_CIRCUITS_ATTRIBUTION } from "./data/heroCircuits";
import { deriveDelta } from "./lib/delta";
import { filterSelectableRaces } from "./lib/selectableRaces";
import {
  isSeasonOver,
  readSeasonParam,
  recapFromResult,
  resolveSeason,
  seasonsFromRaces,
  withSeasonParam,
} from "./lib/seasons";
import { fmtDate } from "./format";
import { MAKER } from "./maker";
import { Navbar } from "./components/Navbar";
import { SECTIONS, normalizeHash } from "./viewState";
import { AuroraBackground } from "./components/AuroraBackground";
import { Hero } from "./components/Hero";
import { NextRace } from "./components/NextRace";
import { LastRace } from "./components/LastRace";
import { Standings } from "./components/Standings";
import { Telemetry } from "./components/Telemetry";
import { About } from "./components/About";
import { entrance } from "./motion";

/* The selection persists as either a team ({"team":"redbull"} — the chip
   re-resolves to that team's two drivers in whichever race is selected) or a
   head-to-head pair ({"h2h":[a,b]} — exactly those two drivers, always).
   Older builds stored a bare [a,b]; it stays readable and is sorted into team
   or H2H once the rosters arrive (see the legacy branch in `pair`). Every stored
   value is validated against the fetched rosters on each resolve, so a bad
   one can never brick the dashboard — it falls back to the default team.
   Nothing is written until the user picks something. */
const PAIR_KEY = "f1-tracker-pair";

type Selection =
  | { team: TeamSlug }
  | { h2h: [number, number] }
  | { legacy: [number, number] };

const isPair = (v: unknown): v is [number, number] =>
  Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === "number");

function readStoredSelection(): Selection | null {
  try {
    const raw = localStorage.getItem(PAIR_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (isPair(parsed)) return { legacy: parsed };
    if (parsed && typeof parsed === "object") {
      const o = parsed as Record<string, unknown>;
      if (typeof o.team === "string" && (TEAM_ORDER as readonly string[]).includes(o.team)) {
        return { team: o.team as TeamSlug };
      }
      if (isPair(o.h2h)) return { h2h: o.h2h };
    }
  } catch {
    // Unparseable storage just means the default pair.
  }
  return null;
}

export default function App() {
  const mode = useMode();
  const active = useScrollSpy(SECTIONS, normalizeHash(window.location.hash));

  // On first load with a mid-page hash (a shared link, a reload after
  // scrolling), jump straight there with no animation instead of always
  // opening at the hero — same as a plain anchor link would. This can't
  // just scroll on the next frame: every section fetches its own data
  // independently (races, standings, official results, telemetry, …), each
  // resolving at its own pace — so the page's height grows in several
  // separate spurts over the first second or two rather than settling once.
  // The charts load later still, but plates of their size hold their place
  // until then (ChartPlates in Telemetry.tsx).
  // A ResizeObserver on <body> catches every one of those spurts — the jump
  // only fires once layout has gone quiet for 600ms (comfortably longer
  // than the gap between one section's data arriving and the next's), so it
  // lands on the section's final position instead of wherever it happened
  // to be after the first quiet moment. The hard timeout is a floor, not
  // the common case: it only matters if a fetch stalls badly enough that
  // layout never goes quiet.
  useEffect(() => {
    const target = normalizeHash(window.location.hash);
    if (target === "hero") return;

    let settled = false;
    let debounceId = 0;

    const land = () => {
      if (settled) return;
      settled = true;
      document.getElementById(target)?.scrollIntoView({ behavior: "auto", block: "start" });
    };
    const scheduleLand = () => {
      window.clearTimeout(debounceId);
      debounceId = window.setTimeout(land, 600);
    };

    // ResizeObserver reports once immediately on observe() (covers the
    // case where layout is already fully settled) and again on every
    // subsequent height change, so no separate initial call is needed here
    // — adding one would race the real first report and could fire `land`
    // before anything lazy has actually grown the page.
    const observer = new ResizeObserver(scheduleLand);
    observer.observe(document.body);

    const hardTimeout = window.setTimeout(land, 4500);

    return () => {
      settled = true;
      observer.disconnect();
      window.clearTimeout(debounceId);
      window.clearTimeout(hardTimeout);
    };
  }, []);

  // Every season's races in one fetch: the season list is derived from it
  // (see seasonsFromRaces), so nothing waits on a separate /api/seasons call.
  const races = useApi((_k) => api.races(), 0);
  // #hero, #last-race and #next-race all read this one payload: the last
  // race's podium, top-5 standings and the upcoming race, in one fetch.
  // It always describes the newest race overall, whatever season is picked.
  const raceWeekend = useApi((_k) => api.raceWeekend(), 0);

  // Computed once here, not inside RaceSelector, so the picker and the
  // default-selection effect below (and #last-race) all agree on
  // what's selectable — filtering inside RaceSelector would leave this
  // effect free to default to a race the user cannot see. `now` is evaluated
  // once per races.data change, not per row.
  const allSelectableRaces = useMemo(
    () => filterSelectableRaces(races.data ?? [], Date.now()),
    [races.data],
  );

  // ---- season ---------------------------------------------------------------
  // The picker in #compare sets it; the race list, #last-race and
  // #season-standings follow it. ?season= in the URL is what was asked for;
  // resolveSeason turns an unknown or missing one into the newest season
  // with a finished race. Null only until the races list arrives.
  const seasons = useMemo(() => seasonsFromRaces(allSelectableRaces), [allSelectableRaces]);
  const [requestedSeason, setRequestedSeason] = useState<number | null>(() =>
    readSeasonParam(window.location.search),
  );
  const season = resolveSeason(requestedSeason, seasons);
  const selectSeason = (year: number) => {
    setRequestedSeason(year);
    try {
      // replaceState, like every other picker here: a season switch is a
      // view change, not a page to go Back to. Keeps the #section hash.
      window.history.replaceState(window.history.state, "", withSeasonParam(window.location.href, year));
    } catch {
      // A URL that can't be rewritten only loses the shareable link.
    }
  };

  const selectableRaces = useMemo(
    () => allSelectableRaces.filter((r) => r.year === season),
    [allSelectableRaces, season],
  );

  const [selected, setSelected] = useState<number | null>(null);

  // Default to the season's most recent SELECTABLE race once the list
  // arrives, and again whenever the season changes: a selection that isn't
  // in this season's list (the previous season's race) is replaced.
  useEffect(() => {
    if (selectableRaces.length === 0) return;
    if (selected === null || !selectableRaces.some((r) => r.session_key === selected)) {
      setSelected(selectableRaces[0].session_key);
    }
  }, [selectableRaces, selected]);

  // That season's drivers with the team they drove for then. Rows are
  // filtered to the season because useApi holds the previous season's rows
  // while the new ones load — a roster mixing two seasons would be wrong.
  const drivers = useApi(api.drivers, season);
  const seasonDrivers = useMemo(
    () => (drivers.data ?? []).filter((d) => d.year === season),
    [drivers.data, season],
  );

  // ---- pair model -----------------------------------------------------------
  // Rosters come from the API (which resolved drivers per-session from
  // OpenF1) — same rule as the backend: numbers are never hardcoded. The
  // chip duos follow the selected race's official result, so a mid-season
  // swap resolves per race; the per-race fetches are declared here because
  // the pair depends on them.
  const laps = useApi(api.laps, selected);
  const officialResult = useApi(api.officialResult, selected);
  const raceResult = officialResult.data?.official_result?.race ?? null;
  const rosters = useMemo(
    () =>
      buildRosters(
        seasonDrivers,
        raceResult ? raceEntrants(raceResult, seasonDrivers) : undefined,
      ),
    [seasonDrivers, raceResult],
  );

  const [selection, setSelection] = useState<Selection | null>(readStoredSelection);
  const store = (next: Selection) => {
    setSelection(next);
    try {
      localStorage.setItem(PAIR_KEY, JSON.stringify(next));
    } catch {
      // Storage being unavailable only loses persistence, not the switch.
    }
  };
  const selectTeam = (slug: TeamSlug) => store({ team: slug });
  const selectH2h = (a: number, b: number) => store({ h2h: [a, b] });

  const pair: DriverPair | null = useMemo(() => {
    if (rosters.length === 0) return null;
    const teamPair = (slug: TeamSlug) => rosters.find((r) => r.slug === slug)?.duo ?? null;
    const exactPair = ([na, nb]: [number, number]): DriverPair | null => {
      const a = findDriver(rosters, na);
      const b = findDriver(rosters, nb);
      return a && b && a.number !== b.number ? [a, b] : null;
    };
    let resolved: DriverPair | null = null;
    if (selection && "team" in selection) resolved = teamPair(selection.team);
    else if (selection && "h2h" in selection) resolved = exactPair(selection.h2h);
    else if (selection) {
      // A bare [a,b] from an older build counts as a team
      // when both drivers are on the same team in the season roster (that's
      // what the old chip stored); anything else was a head-to-head pick.
      const legacy = exactPair(selection.legacy);
      resolved =
        legacy && legacy[0].teamSlug === legacy[1].teamSlug
          ? teamPair(legacy[0].teamSlug)
          : legacy;
    }
    if (resolved) return resolved;
    const slug = defaultTeam(rosters, laps.data ?? []);
    return slug ? teamPair(slug) : null;
  }, [rosters, selection, laps.data]);

  // Push the pair's tint (team chrome + slot colors) into the theme store so
  // every useTheme() consumer — charts, ribbons, CSS vars — retints together.
  const tint = useMemo(
    () => tintForPair(pair?.[0] ?? null, pair?.[1] ?? null),
    [pair],
  );
  useEffect(() => {
    setTint(tint);
  }, [tint]);
  const theme = useTheme();
  const teamSlug = pairTeamSlug(pair);

  const stints = useApi(api.stints, selected);
  const pit = useApi(api.pit, selected);
  const positions = useApi(api.positions, selected);
  const weather = useApi(api.weather, selected);
  const raceControl = useApi(api.raceControl, selected);

  // While the races list is still in flight nothing can be selected, so every
  // per-race fetch above sits idle (key null, loading false) — which reads
  // exactly like a loaded-but-empty race. Surface that bootstrap window as
  // loading so a slow first paint shows skeletons instead of "No data
  // recorded for this race". A races error leaves this false: the existing
  // empty/error states are then the truthful ones.
  const bootstrapping = selected === null && races.loading;
  const withBootstrap = <T,>(s: ApiState<T>): ApiState<T> =>
    bootstrapping && !s.loading ? { ...s, loading: true } : s;

  // Client-side teammate delta (the old /api/delta was only a join-and-
  // subtract over rows already in `laps`) — a pair switch recomputes it
  // instantly, no refetch.
  const deltaRows = useMemo(
    () =>
      deriveDelta(
        laps.data ?? [],
        pair?.[0].number ?? null,
        pair?.[1].number ?? null,
      ),
    [laps.data, pair],
  );

  const labelFor = (r: Race | null) =>
    r ? `${r.location ?? r.circuit_short_name ?? "?"} · ${fmtDate(r.date_start)}` : "";
  const race = races.data?.find((r) => r.session_key === selected) ?? null;
  const raceLabel = labelFor(race) || "Latest race";

  // #last-race shows the picked season's most recent race, whatever race
  // is picked in #compare. When the two are the same race they share one
  // request (api.officialResult asks once per race).
  const latestRace = selectableRaces[0] ?? null;
  const latestKey = latestRace?.session_key ?? null;
  const latestResult = useApi(api.officialResult, latestKey);

  // The header podium: race-weekend's recap when it's this season's (it
  // arrives first, with the page's first fetch), otherwise built from the
  // official result — previous_race only ever describes the newest race.
  // The season checks keep a held, previous-season payload from showing.
  const weekendRecap = raceWeekend.data?.race_weekend?.previous_race ?? null;
  const latestOfficial = latestResult.data?.official_result ?? null;
  const lastRaceRecap =
    weekendRecap && weekendRecap.season === season
      ? weekendRecap
      : latestOfficial && latestOfficial.season === season && latestRace?.date_start
        ? recapFromResult(latestOfficial, latestRace.date_start)
        : null;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="app-shell"
        data-team={teamSlug ?? undefined}
        style={{ ...cssVars(theme), colorScheme: mode } as CSSProperties}
      >
        <AuroraBackground />
        <Navbar active={active} />

        <div className="content">
          <section id="hero" className="hero-section">
            <Hero
              raceWeekend={raceWeekend.data?.race_weekend ?? null}
              loading={raceWeekend.loading}
            />
          </section>

          <section id="last-race" className="page-section" data-band="a">
            <LastRace
              recap={lastRaceRecap}
              recapLoading={raceWeekend.loading || latestResult.loading || races.loading}
              result={latestResult.data?.official_result ?? null}
              resultLoading={latestResult.loading || races.loading}
              resultError={latestResult.error}
              raceLabel={labelFor(latestRace)}
            />
          </section>

          <section id="season-standings" className="page-section" data-band="b">
            <Standings
              season={season}
              seasonLoading={races.loading}
              seasonOver={
                season === null
                  ? null
                  : isSeasonOver(season, raceWeekend.data?.race_weekend ?? null)
              }
            />
          </section>

          <section id="next-race" className="page-section" data-band="a">
            <NextRace
              data={raceWeekend.data?.race_weekend ?? null}
              loading={raceWeekend.loading}
              error={raceWeekend.error}
            />
          </section>

          <section id="compare" className="page-section" data-band="b">
            <Telemetry
              seasons={seasons}
              season={season}
              onSelectSeason={selectSeason}
              races={selectableRaces}
              selected={selected}
              onSelectRace={setSelected}
              race={race}
              raceLabel={raceLabel}
              racesError={races.error}
              pair={pair}
              rosters={rosters}
              onSelectPair={selectH2h}
              onSelectTeam={selectTeam}
              laps={withBootstrap(laps)}
              stints={withBootstrap(stints)}
              pit={withBootstrap(pit)}
              positions={withBootstrap(positions)}
              weather={withBootstrap(weather)}
              raceControl={withBootstrap(raceControl)}
              deltaRows={deltaRows}
            />
          </section>

          <About />

          <motion.footer
            className="footer"
            variants={entrance}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-60px" }}
          >
            <nav className="footer__social" aria-label="Social links">
              <a
                href="https://github.com/Nem702/f1-tracker"
                target="_blank"
                rel="noreferrer"
              >
                GitHub
              </a>
              {/* TODO: LinkedIn + X pills went here — re-add once the real
                  profile URLs exist (placeholder "#" links shipped to
                  production and read as broken). */}
            </nav>
            <p className="footer__credit">
              Data from{" "}
              <a href="https://openf1.org/" target="_blank" rel="noreferrer">
                OpenF1
              </a>{" "}
              and{" "}
              <a
                href="https://github.com/jolpica/jolpica-f1"
                target="_blank"
                rel="noreferrer"
              >
                Jolpica F1
              </a>
              , with lap data fetched twice a week · a hobby project by{" "}
              <a href={MAKER.url} target="_blank" rel="noreferrer">
                {MAKER.name}
              </a>
            </p>
            <p className="footer__credit footer__credit--attribution">
              {HERO_CIRCUITS_ATTRIBUTION}
            </p>
          </motion.footer>
        </div>
      </div>
    </MotionConfig>
  );
}
