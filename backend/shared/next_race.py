"""
next_race.py

Finds the upcoming F1 sessions from OpenF1, soonest first. Runnable as a CLI
(`py -m backend.shared.next_race` from the repo root, prints a countdown
to stdout) and importable — `get_upcoming_sessions()` has no side effects at
import time or on call, so the API's `/api/next-race` endpoint calls it
directly.
"""
from datetime import datetime, timedelta, timezone
from backend.shared.openf1_client import request_with_retry
from backend.shared.logger import logger

BASE_URL = "https://api.openf1.org/v1"

# Order sessions logically within a race weekend
SESSION_ORDER = [
    "Practice 1", "Practice 2", "Practice 3",
    "Sprint Qualifying", "Sprint",
    "Qualifying", "Race"
]


def get_upcoming_sessions():
    """Every session that hasn't started, as (start, session) pairs, soonest
    first. OpenF1 keeps cancelled sessions in its answer; they're left out."""
    now = datetime.now(timezone.utc)
    now_str = now.strftime("%Y-%m-%dT%H:%M:%S")

    logger.debug("Fetching upcoming sessions from OpenF1")
    sessions = request_with_retry(
        f"{BASE_URL}/sessions?date_start>{now_str}"
    )

    if not sessions:
        logger.warning("No upcoming sessions found")
        return []

    parsed = []
    for s in sessions:
        if s.get("is_cancelled"):
            continue
        try:
            dt = datetime.fromisoformat(s["date_start"])
            # Make timezone-aware if it isn't (OpenF1 usually includes +00:00)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            parsed.append((dt, s))
        except (TypeError, ValueError):
            continue

    parsed.sort(key=lambda x: x[0])
    return parsed


def find_next_race(upcoming):
    """The first Grand Prix in get_upcoming_sessions()'s answer, or None.
    Matched on the name: OpenF1 gives a Sprint the session_type "Race" too."""
    return next((pair for pair in upcoming if pair[1].get("session_name") == "Race"), None)


def venue_date(start, session):
    """The calendar date at the circuit when the session starts, as
    "2027-02-24", or None without a usable gmt_offset ("03:00:00",
    "-05:00:00"). A visitor's own date can be a day off: 04:00 UTC in Bahrain
    is still the evening before in the US."""
    try:
        offset = session["gmt_offset"]
        hours, minutes, seconds = (int(part) for part in offset.lstrip("+-").split(":"))
    except (AttributeError, KeyError, TypeError, ValueError):
        return None
    shift = timedelta(hours=hours, minutes=minutes, seconds=seconds)
    local = start.astimezone(timezone.utc) + (-shift if offset.startswith("-") else shift)
    return local.date().isoformat()


def format_countdown(delta_seconds):
    total = int(delta_seconds)
    days = total // 86400
    hours = (total % 86400) // 3600
    minutes = (total % 3600) // 60

    parts = []
    if days:
        parts.append(f"{days}d")
    if hours:
        parts.append(f"{hours}h")
    parts.append(f"{minutes}m")
    return " ".join(parts)


def main():
    upcoming = get_upcoming_sessions()
    if not upcoming:
        print("No upcoming sessions found.")
        return

    next_dt, session = upcoming[0]
    now = datetime.now(timezone.utc)
    delta = (next_dt - now).total_seconds()

    gp_name = session.get("circuit_short_name") or session.get("location") or "Unknown GP"
    session_name = session.get("session_name", "Unknown Session")
    location = session.get("country_name", "")
    countdown = format_countdown(delta)

    print(f"\n  Next F1 Session")
    print(f"  {'─' * 30}")
    print(f"  {gp_name} — {location}")
    print(f"  {session_name}")
    print(f"  Starts: {next_dt.strftime('%a %d %b %Y, %H:%M UTC')}")
    print(f"  In:     {countdown}\n")

    logger.info(
        "Next session: %s %s in %s",
        gp_name, session_name, countdown
    )


if __name__ == "__main__":
    main()