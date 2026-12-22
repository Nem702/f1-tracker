import { test } from "node:test";
import assert from "node:assert/strict";

import { offSeasonCopy, venueDay } from "../src/lib/offSeason.ts";
import type { NextSession } from "../src/api/types.ts";

// Both as /api/next-race builds them from OpenF1's 2027 sessions, fetched on
// December 22, 2026. The race's own location is "Bahrain", like the country.
const TESTING: NextSession = {
  session_name: "Day 1",
  circuit_short_name: "Sakhir",
  location: "Sakhir",
  country_name: "Bahrain",
  date_start: "2027-02-24T04:00:00+00:00",
  venue_date: "2027-02-24",
};
const RACE: NextSession = {
  session_name: "Race",
  circuit_short_name: "Sakhir",
  location: "Bahrain",
  country_name: "Bahrain",
  date_start: "2027-03-14T15:00:00+00:00",
  venue_date: "2027-03-14",
};
const OVER = { season_complete: true, standings_season: 2026 };

const describe = (...[session, race]: [NextSession | null, NextSession | null | undefined]) =>
  offSeasonCopy(OVER, session, race, "en-US").description;

test("a visitor in the US sees Bahrain's date", () => {
  const zone = process.env.TZ;
  process.env.TZ = "America/New_York";
  try {
    // The start really is the evening before there.
    assert.equal(new Date(TESTING.date_start).getDate(), 23);
    assert.equal(venueDay(TESTING, "en-US"), "February 24, 2027");
    // Without the circuit's date, the visitor's own is all there is.
    assert.equal(venueDay({ ...TESTING, venue_date: null }, "en-US"), "February 23, 2027");
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
});

test("the season is over, with testing and the next race ahead", () => {
  assert.deepEqual(offSeasonCopy(OVER, TESTING, RACE, "en-US"), {
    title: "Season over",
    description:
      "The 2026 season is over. " +
      "Next on track: pre-season testing (Day 1) at Sakhir, Bahrain, on February 24, 2027. " +
      "The next race is at Sakhir, Bahrain, on March 14, 2027.",
  });
});

test("a race that is itself next on track is named once", () => {
  assert.equal(
    describe(RACE, RACE),
    "The 2026 season is over. The next race is at Sakhir, Bahrain, on March 14, 2027.",
  );
});

test("no race listed: the dates aren't in the data, not unpublished", () => {
  assert.equal(
    describe(null, null),
    "The 2026 season is over. The 2027 race dates aren't in this site's data yet.",
  );
});

test("nothing is claimed about the next race before the answer arrives", () => {
  assert.equal(describe(null, undefined), "The 2026 season is over.");
});

test("no race in a season that isn't over", () => {
  assert.deepEqual(
    offSeasonCopy({ season_complete: false, standings_season: null }, null, null, "en-US"),
    { title: "No race scheduled yet", description: "There's no upcoming race in this site's data yet." },
  );
});
