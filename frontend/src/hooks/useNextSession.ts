import { useCallback, useRef, useState } from "react";
import { api } from "../api/client";
import { useApi } from "./useApi";

/** The next on-track session and the next Grand Prix from GET /api/next-race
 *  (OpenF1). Unlike the Jolpica calendar it already knows about pre-season
 *  testing and next season's races, so #next-race uses it both for the
 *  countdown and to say what's next in the off-season. `race` is undefined
 *  until the API has answered, null when it lists no race.
 *  `onReached` is called by the countdown when the session starts: it
 *  refetches once per session, so the card moves on to the following one. */
export function useNextSession() {
  // Bumping the epoch changes useApi's key, which re-runs the fetch.
  const [epoch, setEpoch] = useState(0);
  const result = useApi((_k) => api.nextRace(), epoch);
  const session = result.data?.next_session ?? null;
  const race = result.data?.next_race;

  const refetchedFor = useRef<string | null>(null);
  const onReached = useCallback(() => {
    if (!session || refetchedFor.current === session.date_start) return;
    refetchedFor.current = session.date_start;
    setEpoch((e) => e + 1);
  }, [session]);

  return { session, race, onReached };
}
