import type { RaceWeekend } from "../api/types";
import { useNextSession } from "../hooks/useNextSession";
import { offSeasonCopy } from "../lib/offSeason";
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

/** #next-race section body: round progress, circuit fast facts (+ last-year
 *  winner), and the weekend session schedule for the upcoming race, from the
 *  /api/race-weekend payload App.tsx fetches. In the off-season `next_race`
 *  is null and the heading says so, naming the next on-track session and the
 *  next race from the countdown's own source (see lib/offSeason.ts). */
export function NextRace({ data, loading, error }: Props) {
  const { session, race, onReached } = useNextSession();
  const next = data?.next_race ?? null;
  const offSeason = data !== null && next === null ? offSeasonCopy(data, session, race) : null;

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
