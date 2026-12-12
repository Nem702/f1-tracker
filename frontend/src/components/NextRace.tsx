import type { NextSession, RaceWeekend } from "../api/types";
import { useNextSession } from "../hooks/useNextSession";
import { SectionHeading } from "./SectionHeading";
import { RaceWeekendSchedule } from "./RaceWeekendSchedule";
import { CircuitCard } from "./CircuitCard";
import { Countdown } from "./Countdown";
import { Reveal } from "./Reveal";
import { Skeleton } from "./Skeleton";

interface Props {
  data: RaceWeekend | null;
  loading: boolean;
  error: string | null;
}

function fmtDay(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
}

/** "Next on track: pre-season testing (Day 1) at Sakhir, Bahrain, on 24 February 2027." */
function nextOnTrack(session: NextSession): string {
  const where = [session.location ?? session.circuit_short_name, session.country_name]
    .filter(Boolean)
    .join(", ");
  // OpenF1 names pre-season testing sessions "Day 1", "Day 2", …
  const name = session.session_name;
  const what = !name ? "the next session" : /^Day \d/.test(name) ? `pre-season testing (${name})` : name;
  return `Next on track: ${what}${where ? ` at ${where}` : ""}, on ${fmtDay(session.date_start)}.`;
}

/** Heading copy for the off-season, when there is no Grand Prix on the
 *  published calendar yet. */
function offSeasonCopy(data: RaceWeekend, session: NextSession | null) {
  const finished =
    data.season_complete && data.standings_season !== null
      ? `The ${data.standings_season} season is over and the ${data.standings_season + 1} calendar isn't published yet.`
      : "There's no upcoming race on the published calendar yet.";
  return {
    title: data.season_complete ? "Season over" : "No race scheduled yet",
    description: session ? `${finished} ${nextOnTrack(session)}` : finished,
  };
}

/** #next-race section body: round progress, circuit fast facts (+ last-year
 *  winner), and the weekend session schedule for the upcoming race, from the
 *  /api/race-weekend payload App.tsx fetches. In the off-season `next_race`
 *  is null and the heading says so, naming the next on-track session from
 *  the countdown's own source (OpenF1 knows about testing before the
 *  Jolpica calendar is out). */
export function NextRace({ data, loading, error }: Props) {
  const { session, onReached } = useNextSession();
  const next = data?.next_race ?? null;
  const offSeason = data !== null && next === null ? offSeasonCopy(data, session) : null;

  return (
    <>
      <SectionHeading
        index={4}
        eyebrow="Next race"
        title={next?.race_name ?? offSeason?.title ?? "Up next on the calendar"}
        description={
          offSeason?.description ??
          "Every session in your local time, plus circuit context and who won here last year."
        }
        meta={
          next && (
            <p className="section-meta">
              {[next.circuit.locality, next.circuit.country].filter(Boolean).join(", ")}
            </p>
          )
        }
        aside={
          next && (
            <div className="round-progress">
              <p className="round-progress__label">
                Round <strong>{next.round}</strong> of {next.total_rounds}
              </p>
              <div
                className="round-progress__track"
                role="img"
                aria-label={`Season progress: round ${next.round} of ${next.total_rounds}`}
              >
                <div
                  className="round-progress__fill"
                  style={{ width: `${Math.round((next.round / next.total_rounds) * 100)}%` }}
                />
              </div>
            </div>
          )
        }
      />

      <div className="next-race__countdown">
        <Countdown session={session} onReached={onReached} />
      </div>

      {!data && !loading && (
        <p className="section-empty">
          {error
            ? "Couldn't load race weekend data — try again shortly."
            : "Race weekend data isn't available right now — try again shortly."}
        </p>
      )}

      {/* First load: hold the two-column grid's shape so the schedule and
          circuit cards don't pop the layout open when the payload lands. */}
      {!data && loading && (
        <div className="next-race__grid" aria-hidden="true">
          <Skeleton height={340} />
          <Skeleton height={340} />
        </div>
      )}

      {next && (
        <div className="next-race__grid">
          <Reveal>
            <RaceWeekendSchedule sessions={next.sessions} />
          </Reveal>
          <Reveal delay={0.08}>
            <CircuitCard circuit={next.circuit} lastYearWinner={next.last_year_winner} />
          </Reveal>
        </div>
      )}
    </>
  );
}
