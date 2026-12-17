/**
 * Writes src/car/page/speedData.ts: each team's top speed in the race, 2025 and 2026, at every
 * circuit that held a race in both seasons. The /car page shows it one circuit at a time.
 *
 * The speed is the car's own: OpenF1's car data, about 3.7 samples a second. Not the three speed
 * sensors in the lap data: they sit at fixed points, and in 2026 the top speed is often reached
 * somewhere else (Baku: sensors +12 km/h, the cars -9). Only race laps count, from lap 1 to the end
 * of the car's last lap, so no laps to the grid, no formation lap and no lap back to the pits.
 * Teams and drivers come from Jolpica's result of each race, matched on car number, because a
 * driver can change team during a season.
 *
 * Both seasons are finished, so this runs once, by hand. Downloads are kept in
 * node_modules/.cache/car-speeds, so a second run is quick and makes no requests.
 *
 * Run in frontend/: `node scripts/car-speeds.ts` (about 4 minutes the first time).
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { TEAM_ORDER, type TeamSlug } from "../src/teams.ts";
import { YEARS, type SpeedCircuit, type TopSpeed, type Year } from "../src/car/page/speeds.ts";

const OPENF1 = "https://api.openf1.org/v1";
const JOLPICA = "https://api.jolpi.ca/ergast/f1";
const CACHE = fileURLToPath(new URL("../node_modules/.cache/car-speeds/", import.meta.url));
const OUT = fileURLToPath(new URL("../src/car/page/speedData.ts", import.meta.url));

/** Jolpica's constructorId -> the site's team. Sauber became Audi; RB is Racing Bulls. */
const TEAM: Record<string, TeamSlug> = {
  ferrari: "ferrari",
  mercedes: "mercedes",
  mclaren: "mclaren",
  red_bull: "redbull",
  aston_martin: "astonmartin",
  williams: "williams",
  rb: "racingbulls",
  sauber: "audi",
  audi: "audi",
  haas: "haas",
  alpine: "alpine",
  cadillac: "cadillac",
};

const SENSORS = ["i1_speed", "i2_speed", "st_speed"] as const;

// ---------- downloads ----------

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let lastRequest = 0;

/** GET as JSON, at most one request every 1.5 s, retrying on 429 and 5xx. OpenF1 answers an
 *  empty result with 404 "No results found.", which is an empty list here. */
async function getJson(url: string): Promise<unknown> {
  for (let attempt = 1; ; attempt++) {
    await sleep(Math.max(0, lastRequest + 1500 - Date.now()));
    lastRequest = Date.now();
    const res = await fetch(url, { headers: { "User-Agent": "data-script/1.0", Accept: "application/json" } });
    if (res.ok) return res.json();
    const body = await res.text();
    if (res.status === 404 && body.includes("No results found")) return [];
    if (attempt >= 6 || (res.status !== 429 && res.status < 500)) throw new Error(`${res.status} ${url}: ${body.slice(0, 200)}`);
    const wait = Number(res.headers.get("retry-after") ?? 0) * 1000 || 3000 * attempt;
    console.warn(`  ${res.status}, retrying in ${wait / 1000} s: ${url}`);
    await sleep(wait);
  }
}

/** A download, from the cache when it's there. */
async function cached<T>(name: string, get: () => Promise<T>): Promise<T> {
  const file = CACHE + name + ".json";
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8")) as T;
  const data = await get();
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(file, JSON.stringify(data));
  return data;
}

interface Session {
  session_key: number;
  location: string;
  date_start: string;
}

interface Lap {
  driver_number: number;
  lap_number: number;
  date_start: string | null;
  lap_duration: number | null;
  i1_speed: number | null;
  i2_speed: number | null;
  st_speed: number | null;
}

/** [car number, km/h, time] */
type Sample = [number, number, string];

interface Result {
  number: string;
  status: string;
  Driver: { familyName: string };
  Constructor: { constructorId: string };
}

interface Race {
  round: string;
  date: string;
  raceName: string;
  Circuit: { circuitId: string };
  Results: Result[];
}

/** Every race of a season with its full result: a round can start on one page and end on the next. */
async function seasonResults(year: Year): Promise<Race[]> {
  const pages = await cached(`results-${year}`, async () => {
    const out: unknown[] = [];
    for (let offset = 0; ; offset += 100) {
      const page = (await getJson(`${JOLPICA}/${year}/results.json?limit=100&offset=${offset}`)) as {
        MRData: { total: string; RaceTable: { Races: Race[] } };
      };
      out.push(page);
      if (offset + 100 >= Number(page.MRData.total)) return out;
    }
  });
  const races = new Map<string, Race>();
  for (const page of pages as { MRData: { RaceTable: { Races: Race[] } } }[]) {
    for (const race of page.MRData.RaceTable.Races) {
      if (!races.has(race.round)) races.set(race.round, { ...race, Results: [] });
      races.get(race.round)!.Results.push(...race.Results);
    }
  }
  return [...races.values()];
}

// ---------- one race ----------

interface LapSpan {
  driver: number;
  lap: number;
  from: number;
  to: number;
}

/** Each lap's time span, per car: from its start to the next lap's start, or for the car's last
 *  lap, its start plus its duration. A lap without a start time is left out. */
function lapSpans(laps: Lap[]): Map<number, LapSpan[]> {
  const byCar = new Map<number, Lap[]>();
  for (const l of laps) {
    if (!l.date_start) continue;
    if (!byCar.has(l.driver_number)) byCar.set(l.driver_number, []);
    byCar.get(l.driver_number)!.push(l);
  }
  const spans = new Map<number, LapSpan[]>();
  for (const [car, ls] of byCar) {
    ls.sort((a, b) => a.lap_number - b.lap_number);
    spans.set(
      car,
      ls.map((l, i) => {
        const from = Date.parse(l.date_start!);
        const next = ls[i + 1];
        const to = next && next.lap_number === l.lap_number + 1 ? Date.parse(next.date_start!) : from + 1000 * (l.lap_duration ?? 150);
        return { driver: car, lap: l.lap_number, from, to };
      }),
    );
  }
  return spans;
}

/** The fastest of the three sensors over a car's laps. */
function sensorTop(laps: Lap[]): Map<number, number> {
  const top = new Map<number, number>();
  for (const l of laps) for (const s of SENSORS) if (l[s] != null) top.set(l.driver_number, Math.max(top.get(l.driver_number) ?? 0, l[s]!));
  return top;
}

interface RaceTop {
  session: number;
  location: string;
  teams: Map<TeamSlug, TopSpeed>;
  didNotStart: TeamSlug[];
}

const getLaps = (session: Session) =>
  cached(`laps-${session.session_key}`, () => getJson(`${OPENF1}/laps?session_key=${session.session_key}`) as Promise<Lap[]>);

async function raceTop(year: Year, session: Session, race: Race, laps: Lap[]): Promise<RaceTop> {
  const where = `${year} ${race.raceName}`;
  const cars = new Map(race.Results.map((r) => [Number(r.number), r]));
  const teamOf = (car: number) => {
    const r = cars.get(car);
    const team = r && TEAM[r.Constructor.constructorId];
    if (!team) throw new Error(`${where}: car ${car} has no team in the result`);
    return team;
  };

  const spans = lapSpans(laps);
  const sensors = sensorTop(laps);

  // Only the top of the range is needed. Every team's car top speed is at least its best sensor
  // reading (checked below), so 20 km/h under the slowest team's best sensor reading is enough.
  const teamSensor = new Map<TeamSlug, number>();
  for (const [car, v] of sensors) teamSensor.set(teamOf(car), Math.max(teamSensor.get(teamOf(car)) ?? 0, v));
  const floor = Math.min(...teamSensor.values()) - 20;
  const samples = await cached(`car-${session.session_key}-${floor}`, async () =>
    ((await getJson(`${OPENF1}/car_data?session_key=${session.session_key}&speed%3E=${floor}`)) as { driver_number: number; speed: number; date: string }[]).map(
      (s): Sample => [s.driver_number, s.speed, s.date],
    ),
  );

  const carTop = new Map<number, { kmh: number; lap: number; at: number }>();
  for (const [car, kmh, date] of samples) {
    const at = Date.parse(date);
    const span = spans.get(car)?.find((s) => at >= s.from && at < s.to);
    if (!span) continue; // before the start, after the car's last lap, or a lap without a start time
    const best = carTop.get(car);
    if (!best || kmh > best.kmh || (kmh === best.kmh && at < best.at)) carTop.set(car, { kmh, lap: span.lap, at });
  }

  // A gap in the car data would quietly lower a team's number: the car must reach its own best
  // sensor reading (less 4 km/h: the car samples about every 25 m at this speed).
  for (const [car, v] of sensors) {
    if (v < floor + 4) continue; // a car out early, never near the floor
    const got = carTop.get(car)?.kmh ?? 0;
    if (got < v - 4) throw new Error(`${where}: car ${car} reached ${v} km/h at a sensor but only ${got || "nothing"} in its car data`);
  }

  const teams = new Map<TeamSlug, TopSpeed>();
  const at = new Map<TeamSlug, number>();
  for (const [car, best] of carTop) {
    const team = teamOf(car);
    const cur = teams.get(team);
    if (!cur || best.kmh > cur.kmh || (best.kmh === cur.kmh && best.at < at.get(team)!)) {
      teams.set(team, { kmh: best.kmh, driver: cars.get(car)!.Driver.familyName, lap: best.lap });
      at.set(team, best.at);
    }
  }

  // A team in the result with no speed: fine only when none of its cars started.
  const didNotStart: TeamSlug[] = [];
  for (const r of race.Results) {
    const team = TEAM[r.Constructor.constructorId];
    if (teams.has(team) || didNotStart.includes(team)) continue;
    const all = race.Results.filter((x) => TEAM[x.Constructor.constructorId] === team);
    if (!all.every((x) => x.status === "Did not start")) throw new Error(`${where}: ${team} has no speed (${all.map((x) => x.status)})`);
    didNotStart.push(team);
  }

  return { session: session.session_key, location: session.location, teams, didNotStart };
}

// ---------- both seasons ----------

const DAY = 86_400_000;

/** Each race of a season with data, keyed by Jolpica's circuitId, matched to its result by date. */
async function season(year: Year): Promise<Map<string, RaceTop>> {
  const sessions = (await cached(`sessions-${year}`, () => getJson(`${OPENF1}/sessions?year=${year}&session_name=Race`))) as Session[];
  const races = await seasonResults(year);
  const out = new Map<string, RaceTop>();
  for (const s of sessions.sort((a, b) => a.date_start.localeCompare(b.date_start))) {
    // A race that was called off (2026: Bahrain, Saudi Arabia) is still a session, with no laps.
    const laps = await getLaps(s);
    if (laps.length === 0) {
      console.log(`${year} ${s.location}: no laps, left out`);
      continue;
    }
    const day = Date.parse(s.date_start.slice(0, 10));
    const match = races.filter((r) => Math.abs(Date.parse(r.date) - day) <= DAY);
    if (match.length !== 1) throw new Error(`${year} ${s.location}: ${match.length} results match its date`);
    const top = await raceTop(year, s, match[0], laps);
    if (top.teams.size === 0) throw new Error(`${year} ${s.location}: laps but no car data`);
    out.set(match[0].Circuit.circuitId, top);
    console.log(`${year} ${s.location}: ${top.teams.size} teams`);
  }
  return out;
}

// One season after the other: getJson's pacing assumes one request at a time.
const seasons = {} as Record<Year, Map<string, RaceTop>>;
for (const y of YEARS) seasons[y] = await season(y);
const [first, last] = YEARS;

// In the newer season's order, so the list follows its calendar.
const circuits: SpeedCircuit[] = [...seasons[last].keys()]
  .filter((id) => seasons[first].has(id))
  .map((id) => {
    const race = (y: Year) => seasons[y].get(id)!;
    return {
      id,
      location: race(last).location,
      sessions: { [first]: race(first).session, [last]: race(last).session } as Record<Year, number>,
      rows: TEAM_ORDER.filter((t) => YEARS.some((y) => race(y).teams.has(t))).map((team) => ({
        team,
        speed: Object.fromEntries(YEARS.map((y) => [y, race(y).teams.get(team) ?? null])) as Record<Year, TopSpeed | null>,
      })),
      didNotStart: YEARS.flatMap((year) => race(year).didNotStart.map((team) => ({ team, year }))),
    };
  });

// One circuit's details on a line, then one team per line, so a rerun's diff is easy to read.
const lines = circuits.map((c) => {
  const head = JSON.stringify({ id: c.id, location: c.location, sessions: c.sessions, didNotStart: c.didNotStart });
  const rows = c.rows.map((r) => `      ${JSON.stringify(r)},`).join("\n");
  return `  {\n    ${head.slice(1, -1)},\n    "rows": [\n${rows}\n    ],\n  },`;
});

writeFileSync(
  OUT,
  `// GENERATED by scripts/car-speeds.ts: don't edit by hand, run it again.
// Each team's top speed in the race, ${first} and ${last}, at every circuit that held a race in both:
// the fastest sample of the team's cars over the race laps, from OpenF1's car data and laps. Teams
// and drivers from Jolpica's result of each race. Both seasons are finished, so it doesn't change.
import type { SpeedCircuit } from "./speeds.ts";

export const SPEED_CIRCUITS: SpeedCircuit[] = [
${lines.join("\n")}
];
`,
);
console.log(`wrote ${circuits.length} circuits to src/car/page/speedData.ts`);
