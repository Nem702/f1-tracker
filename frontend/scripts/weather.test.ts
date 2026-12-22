import { test } from "node:test";
import assert from "node:assert/strict";
import { withoutFalseZeros } from "../src/lib/weather.ts";
import type { WeatherRow } from "../src/api/types.ts";

const row = (track_temperature: number | null, air_temperature = 0): WeatherRow => ({
  session_key: 1,
  date: "2026-12-06T13:00:00+00:00",
  air_temperature,
  track_temperature,
  humidity: 0,
  pressure: null,
  rainfall: 0,
  wind_direction: 0,
  wind_speed: 0,
});

test("only a track temperature of exactly 0 becomes missing", () => {
  const track = withoutFalseZeros([row(28.3), row(0), row(13.1), row(null), row(0.4)]);
  assert.deepEqual(track.map((r) => r.track_temperature), [28.3, null, 13.1, null, 0.4]);
});

test("zeros in the other readings are real and stay", () => {
  const [r] = withoutFalseZeros([row(0)]);
  assert.deepEqual(
    [r.air_temperature, r.humidity, r.rainfall, r.wind_speed, r.wind_direction],
    [0, 0, 0, 0, 0],
  );
});
