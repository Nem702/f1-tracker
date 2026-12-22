import { motion } from "framer-motion";
import type { RaceResultRow, RaceWeekend } from "../api/types";
import { TeamDot } from "./TeamDot";
import { Skeleton } from "./Skeleton";
import { teamLabel } from "../teams";
import { entrance, homeCascade, staggerContainer, stagger } from "../motion";

interface Props {
  raceWeekend: RaceWeekend | null;
  loading: boolean;
}

function Podium({ rows }: { rows: RaceResultRow[] }) {
  return (
    <ol className="hero-result__podium">
      {rows.map((row) => (
        <li key={row.position} className="hero-result__podium-row">
          <span className="hero-result__pos">{row.position}</span>
          <span className="hero-result__driver">
            <TeamDot teamName={row.constructor_name} />
            {row.driver_name}
          </span>
          <span className="hero-result__team">{teamLabel(row.constructor_name)}</span>
        </li>
      ))}
    </ol>
  );
}

/** The one result a newcomer should see first. Off-season (the standings
 *  season is finished): the champion, then the final race's podium. In
 *  season: the latest race's podium. */
function HeadlineResult({ data }: { data: RaceWeekend }) {
  const last = data.previous_race;
  const leader = data.driver_standings[0];
  const champion = data.season_complete && leader ? leader : null;

  return (
    <div className="hero-result glass">
      {champion && (
        <div className="hero-result__champion">
          <p className="hero-result__eyebrow">{data.standings_season} World Champion</p>
          <p className="hero-result__champion-name">
            <TeamDot teamName={champion.team_name} />
            {champion.driver_name}
          </p>
          <p className="hero-result__meta">
            {teamLabel(champion.team_name)} · {champion.points} points
          </p>
        </div>
      )}
      {last && last.top3.length > 0 && (
        <div className="hero-result__race">
          <p className="hero-result__eyebrow">
            {champion ? "Final race" : "Latest race"} · {last.race_name}
          </p>
          <Podium rows={last.top3} />
        </div>
      )}
    </div>
  );
}

/** #hero: what the site is, in one sentence; the headline result; and the
 *  two things to do next. The race replay that used to live here moved to
 *  #compare, where it has a caption saying what it shows. */
export function Hero({ raceWeekend, loading }: Props) {
  const hasResult =
    raceWeekend !== null &&
    ((raceWeekend.previous_race?.top3.length ?? 0) > 0 || raceWeekend.season_complete);

  return (
    <motion.div
      className="hero-intro"
      variants={staggerContainer(stagger.base, homeCascade.introTitle)}
      initial="hidden"
      animate="show"
    >
      <motion.h1 variants={entrance}>Formula 1 results, standings and race data.</motion.h1>
      <motion.p variants={entrance} custom={homeCascade.introText - homeCascade.introTitle}>
        F1 Tracker follows every Grand Prix of the season: who won, how the
        championship stands, and lap-by-lap data to compare any two drivers.
      </motion.p>

      <motion.div
        className="hero-intro__result"
        variants={entrance}
        custom={homeCascade.introText - homeCascade.introTitle}
      >
        {raceWeekend && hasResult ? (
          <HeadlineResult data={raceWeekend} />
        ) : (
          loading && <Skeleton height={220} />
        )}
      </motion.div>

      <motion.div
        className="hero-intro__actions"
        variants={entrance}
        custom={homeCascade.introText - homeCascade.introTitle}
      >
        <a className="btn-pill btn-pill--accent btn-pill--lg" href="#last-race">
          See the full result
        </a>
        <a className="btn-pill btn-pill--lg" href="#compare">
          Compare drivers
        </a>
      </motion.div>
    </motion.div>
  );
}
