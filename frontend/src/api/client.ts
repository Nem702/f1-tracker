import type {
  Driver,
  Lap,
  NextRaceResponse,
  OfficialResultResponse,
  PitStop,
  PositionRow,
  Race,
  RaceControlRow,
  RaceWeekendResponse,
  StandingsResponse,
  Stint,
  WeatherRow,
} from "./types";

// One place to point the frontend at a different API host later (deployment);
// locally the FastAPI dev server default is used.
const BASE: string = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    throw new Error(`API ${res.status} ${res.statusText} for ${path}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  races: () => get<Race[]>("/api/races"),
  /** That season's drivers, with the team they drove for then. */
  drivers: (season: number) => get<Driver[]>(`/api/drivers?season=${season}`),
  laps: (sk: number) => get<Lap[]>(`/api/races/${sk}/laps`),
  stints: (sk: number) => get<Stint[]>(`/api/races/${sk}/stints`),
  pit: (sk: number) => get<PitStop[]>(`/api/races/${sk}/pit`),
  positions: (sk: number) => get<PositionRow[]>(`/api/races/${sk}/positions`),
  weather: (sk: number) => get<WeatherRow[]>(`/api/races/${sk}/weather`),
  raceControl: (sk: number) =>
    get<RaceControlRow[]>(`/api/races/${sk}/race-control`),
  nextRace: () => get<NextRaceResponse>("/api/next-race"),
  raceWeekend: () => get<RaceWeekendResponse>("/api/race-weekend"),
  officialResult: (sk: number) =>
    get<OfficialResultResponse>(`/api/races/${sk}/official-result`),
  standings: (season: number) => get<StandingsResponse>(`/api/standings?season=${season}`),
};
