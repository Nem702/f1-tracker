import type { WeatherRow } from "../api/types";

/** OpenF1 sometimes sends a track temperature of exactly 0 for one reading in
 *  the middle of a normal run. No race comes near freezing (the lowest real
 *  reading of 2026 is 13.1°C), so a 0 is a missing reading. */
export function withoutFalseZeros(rows: WeatherRow[]): WeatherRow[] {
  return rows.map((row) =>
    row.track_temperature === 0 ? { ...row, track_temperature: null } : row,
  );
}
