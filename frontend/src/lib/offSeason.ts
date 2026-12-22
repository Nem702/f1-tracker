// What #next-race says between seasons, when Jolpica's calendar has no
// upcoming Grand Prix. OpenF1 lists the next season's sessions months
// earlier, so the dates come from there. DOM-free, so node --test reaches it.

import type { NextSession, RaceWeekend } from "../api/types";

/** The session's date at the circuit, in the visitor's language: a 04:00 UTC
 *  start in Bahrain on 24 February is still the 23rd in the US. Falls back to
 *  the visitor's own date when the circuit's isn't known. */
export function venueDay(session: NextSession, locale?: string): string {
  const format: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };
  // A bare date parses as midnight UTC, so it has to be printed in UTC too.
  return session.venue_date
    ? new Date(session.venue_date).toLocaleDateString(locale, { ...format, timeZone: "UTC" })
    : new Date(session.date_start).toLocaleDateString(locale, format);
}

/** "Sakhir, Bahrain". OpenF1 gives the race there the location "Bahrain" as
 *  well, so the circuit's name stands in when the two would repeat. */
function placeOf(session: NextSession): string {
  const { location, country_name: country, circuit_short_name: circuit } = session;
  const town = location && location !== country ? location : circuit;
  return [...new Set([town, country])].filter(Boolean).join(", ");
}

function at(session: NextSession): string {
  const place = placeOf(session);
  return place ? ` at ${place}` : "";
}

/** "Next on track: pre-season testing (Day 1) at Sakhir, Bahrain, on 24 February 2027." */
function nextOnTrack(session: NextSession, locale?: string): string {
  // OpenF1 names pre-season testing sessions "Day 1", "Day 2", …
  const name = session.session_name;
  const what = !name ? "the next session" : /^Day \d/.test(name) ? `pre-season testing (${name})` : name;
  return `Next on track: ${what}${at(session)}, on ${venueDay(session, locale)}.`;
}

/** Title and lead for #next-race without an upcoming Grand Prix in the
 *  race-weekend payload. `race` is undefined until /api/next-race has
 *  answered, and null once it has and lists no race. */
export function offSeasonCopy(
  data: Pick<RaceWeekend, "season_complete" | "standings_season">,
  session: NextSession | null,
  race: NextSession | null | undefined,
  locale?: string,
): { title: string; description: string } {
  const over = data.season_complete && data.standings_season !== null ? data.standings_season : null;
  const lines: string[] = [];
  if (over !== null) lines.push(`The ${over} season is over.`);
  if (race === null) {
    lines.push(
      over !== null
        ? `The ${over + 1} race dates aren't in this site's data yet.`
        : "There's no upcoming race in this site's data yet.",
    );
  }
  if (session && session.date_start !== race?.date_start) lines.push(nextOnTrack(session, locale));
  if (race) lines.push(`The next race is${at(race)}, on ${venueDay(race, locale)}.`);
  return {
    title: over !== null ? "Season over" : race === null ? "No race scheduled yet" : "Up next on the calendar",
    description: lines.join(" "),
  };
}
