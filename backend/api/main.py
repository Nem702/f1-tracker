"""
Read-only JSON API over the f1-tracker Postgres database, for the Part 6
frontend. Race telemetry is served from what the fetch pipeline has already
persisted, never from OpenF1 directly, so it's immune to rate limits and the
live-session lockout. Every public endpoint is a SELECT. The writes are admin-only: the
fetch trigger starts a GitHub Actions run, and the circuit-facts save
(PUT /api/admin/circuit-facts/{circuit_id}) is the one route that writes to
the database, through its own role that can touch only that table.

Several documented exceptions call out live instead of reading Postgres,
each through its own cache (persisted to disk so a restart keeps the
fallback), and each degrading to a stale cache or a null payload instead of
ever raising a 5xx:
  - GET /api/next-race: the races table has zero future rows (backfill only
    stores completed sessions), so this calls OpenF1 live. TTL-cached.
  - GET /api/race-weekend, GET /api/standings: season schedule, circuit
    info, standings, and historical results aren't OpenF1 concepts at all,
    so these call the free Jolpica F1 API (Ergast-schema) live instead.
    TTL-cached (this data changes at most weekly).
  - GET /api/races/{session_key}/official-result: also Jolpica-backed, but
    a *finished* race's result is immutable forever — cached with no TTL
    at all (see that endpoint's docstring for why a plain TTL cache isn't
    the right shape here).

Run from the repo root:
  $env:ALLOW_DEV_ORIGINS=1; .\\venv\\Scripts\\python.exe -m uvicorn backend.api.main:app --reload --reload-dir backend
(or just run dev.ps1, which starts this and the frontend together). The env var
opts the localhost dev origins into CORS — without it the API starts but
refuses the Vite dev server; see the CORS block below.
"""

import json
import os
import time
from collections import defaultdict, deque
from datetime import datetime, timezone
from pathlib import Path

import psycopg2
from fastapi import FastAPI, Depends, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from psycopg2.extras import RealDictCursor

from backend.api import circuit_facts, github_actions
from backend.api.admin_auth import require_admin
from backend.shared.db import get_admin_connection, get_readonly_connection
from backend.shared.logger import logger
from backend.shared.jolpica_lookup import find_jolpica_round
from backend.shared.jolpica_results import get_official_result
from backend.shared.next_race import find_next_race, get_upcoming_sessions, venue_date
from backend.shared.race_weekend import get_race_weekend, get_standings

app = FastAPI(title="f1-tracker API", version="0.1.0")

# Per-client rate limiting: an in-process sliding window, no external
# dependency — a single uvicorn process serves everything at this scale, so
# process-local state is the whole truth. It protects two things: free-tier
# Render/Neon capacity on the bulk endpoints, and the OpenF1/Jolpica
# upstreams reached on the cache-miss paths (without a cap, a request flood
# while a cache is cold turns this server into an amplifier against them).
# The ceiling is deliberately generous: a page load fires ~12 API calls and
# each race switch ~7 more, so a person flipping through races legitimately
# spikes well past 60/min. 120/min only stops scripted hammering.
_RATE_LIMIT_MAX_REQUESTS = 120
_RATE_LIMIT_WINDOW_SECONDS = 60.0
_RATE_SWEEP_EVERY = 1000
_rate_buckets: dict[str, deque] = defaultdict(deque)  # client -> request timestamps (monotonic)
_rate_sweep_countdown = _RATE_SWEEP_EVERY


def _client_id(request: Request) -> str:
    """Render terminates TLS at its proxy, so request.client holds the
    proxy's address — the real caller is the first X-Forwarded-For hop. A
    direct connection (local dev) has no such header. The leftmost entry is
    client-controllable in principle, but spoofing it only rotates buckets,
    which is no worse than the same flood from genuinely distinct IPs."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


# Registered before the CORS middleware below, which makes CORS the outer
# layer — that ordering matters: a 429 produced here still passes through
# CORSMiddleware on the way out, so the browser lets the frontend read the
# status instead of surfacing an opaque CORS failure.
@app.middleware("http")
async def rate_limit(request: Request, call_next):
    # /health is exempt so Render's health checker can never be locked out
    # by (or counted toward) visitor traffic.
    if request.url.path == "/health":
        return await call_next(request)

    global _rate_sweep_countdown
    now = time.monotonic()
    bucket = _rate_buckets[_client_id(request)]
    while bucket and now - bucket[0] > _RATE_LIMIT_WINDOW_SECONDS:
        bucket.popleft()
    if len(bucket) >= _RATE_LIMIT_MAX_REQUESTS:
        retry_after = max(1, round(_RATE_LIMIT_WINDOW_SECONDS - (now - bucket[0])))
        logger.warning("rate limit exceeded by %s on %s", _client_id(request), request.url.path)
        return JSONResponse(
            {"detail": "Too many requests"},
            status_code=429,
            headers={"Retry-After": str(retry_after), "X-Content-Type-Options": "nosniff"},
        )
    bucket.append(now)

    # Every _RATE_SWEEP_EVERY requests, drop clients idle for a full window
    # so the bucket dict can't grow unbounded across weeks of uptime.
    _rate_sweep_countdown -= 1
    if _rate_sweep_countdown <= 0:
        _rate_sweep_countdown = _RATE_SWEEP_EVERY
        stale = [c for c, b in _rate_buckets.items() if not b or now - b[-1] > _RATE_LIMIT_WINDOW_SECONDS]
        for c in stale:
            del _rate_buckets[c]

    response = await call_next(request)
    # nosniff on every response: near-zero cost, and stops a browser from
    # ever second-guessing the JSON content type.
    response.headers["X-Content-Type-Options"] = "nosniff"
    # Admin responses are per-user: never stored by a browser or proxy.
    # Set here rather than per route so 401/403/503 carry it too.
    if request.url.path.startswith("/api/admin/"):
        response.headers["Cache-Control"] = "no-store"
    return response


# Every allowed origin is named exactly, via ALLOWED_ORIGINS (comma-separated),
# so the deployed frontend's domain can change without a code change.
#
# Deliberately no allow_origin_regex for Vercel preview deploys, even though
# their per-branch subdomains can't be enumerated ahead of time: *.vercel.app
# names are globally unique across every Vercel account, and the whole project
# slug is chosen by whoever registers it. Any pattern over that domain is
# therefore claimable by a stranger — including one requiring the team-scope
# suffix, since a project named f1-tracker-<anything>-xct-f1-tracker produces a
# matching origin. A preview that genuinely needs the live API gets a temporary
# ALLOWED_ORIGINS entry instead. This is also why f1-tracker-mu.vercel.app is
# no longer allowed: production is served from f1-tracker.dev, which arrives
# through ALLOWED_ORIGINS like everything else.
_extra_origins = [o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o.strip()]

# The Vite dev origins are opt-in and fail closed, so production never carries
# allow-list entries only a developer's laptop can use. dev.ps1 sets the var;
# anything but an explicit yes leaves them out.
_default_origins = ["http://localhost:5173", "http://127.0.0.1:5173"]
_allow_dev_origins = os.environ.get("ALLOW_DEV_ORIGINS", "").strip().lower() in {"1", "true", "yes"}
_allowed_origins = _extra_origins + (_default_origins if _allow_dev_origins else [])
if not _allowed_origins:
    # An empty list is a silent misconfiguration: the API starts fine and
    # refuses every browser, and the only symptom is a CORS error in someone
    # else's console. Say so in the logs Render captures.
    logger.warning(
        "CORS allow-list is empty - set ALLOWED_ORIGINS (or ALLOW_DEV_ORIGINS=1 for local dev); "
        "every browser origin will be refused"
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    # POST is for the admin fetch routes and PUT for the admin circuit-facts
    # save; every public route is GET-only.
    allow_methods=["GET", "POST", "PUT"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=500)


@app.get("/health")
def health():
    """Liveness/readiness probe for Render. Deliberately doesn't touch the
    DB — Neon's free tier cold-starts on the first connection (can take a
    few seconds), and a health check that depends on that would flap the
    service as unhealthy right after a deploy or idle period."""
    return {"status": "ok"}


def get_db():
    """One connection per request, always closed — no pooling needed at this scale.

    Read-only by construction: this connects as a Postgres role with SELECT and
    nothing else, so the API cannot write even if a future endpoint tries to.
    A missing NEON_DATABASE_URL_RO surfaces here as a 503 with a KeyError in
    the logs — never as a quiet fall back to the pipeline's write connection.
    """
    try:
        conn = get_readonly_connection()
    except Exception:
        logger.exception("Failed to connect to the database")
        raise HTTPException(status_code=503, detail="Database unavailable")
    try:
        yield conn
    finally:
        conn.close()


def query(conn, sql, params=()):
    with conn.cursor(cursor_factory=RealDictCursor) as cur:
        cur.execute(sql, params)
        return cur.fetchall()


def require_race(conn, session_key):
    rows = query(conn, "SELECT 1 FROM races WHERE session_key = %s", (session_key,))
    if not rows:
        raise HTTPException(status_code=404, detail=f"Unknown session_key {session_key}")


def _cache_immutable(response: Response):
    """Per-session telemetry never changes once backfilled, so the browser
    can cache it indefinitely without any invalidation logic."""
    response.headers["Cache-Control"] = "public, max-age=3600"


_NEXT_RACE_TTL_SECONDS = 60 * 60
_next_race_cache = {"payload": None, "fetched_at": 0.0}

# The last good payload also persists to disk: during a race weekend OpenF1
# 401s every unauthenticated request, so a process that starts mid-weekend
# (uvicorn --reload on every save, a Render restart) has an empty in-process
# cache and would serve null for the whole weekend. Loading the file gives
# the stale-fallback tier back; fetched_at stays 0.0 so the first request
# still tries a fresh fetch and only falls back to the loaded payload if
# that fails.
_NEXT_RACE_CACHE_FILE = Path(__file__).resolve().parents[1] / ".next_race_cache.json"


def _load_next_race_cache():
    try:
        payload = json.loads(_NEXT_RACE_CACHE_FILE.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return
    except Exception:
        logger.exception("next-race cache file unreadable - ignoring it")
        return
    if isinstance(payload, dict) and "next_session" in payload:
        _next_race_cache["payload"] = payload


def _save_next_race_cache(payload):
    try:
        _NEXT_RACE_CACHE_FILE.write_text(json.dumps(payload), encoding="utf-8")
    except Exception:
        logger.exception("next-race cache file unwritable - continuing without persistence")


_load_next_race_cache()


def _utc_now_iso():
    return datetime.now(timezone.utc).isoformat()


def _session_passed(payload):
    """True when the payload names a session whose start time has passed —
    refetch (or, failing that, hide the card) instead of serving a countdown
    frozen at 00:00:00. A malformed entry counts as passed: never worth
    serving. A null next_session is NOT passed — it's a valid 'nothing
    upcoming' answer that the TTL window may serve as-is."""
    session = payload.get("next_session")
    if session is None:
        return False
    try:
        starts = datetime.fromisoformat(session["date_start"])
    except (KeyError, TypeError, ValueError):
        return True
    return starts <= datetime.now(timezone.utc)


def _usable_fallback(payload):
    """A stale payload only helps the frontend if it still names a future
    session — a cached null would render the same hidden card as no cache."""
    return payload.get("next_session") is not None and not _session_passed(payload)


def _next_race_payload(next_dt, session):
    return {
        "session_name": session.get("session_name"),
        "circuit_short_name": session.get("circuit_short_name"),
        "location": session.get("location"),
        "country_name": session.get("country_name"),
        "date_start": next_dt.isoformat(),
        "venue_date": venue_date(next_dt, session),
    }


@app.get("/api/next-race")
def next_race():
    """Live OpenF1 lookup, cached for _NEXT_RACE_TTL_SECONDS — see module
    docstring. `next_session` is whatever is on track next, testing included;
    `next_race` is the next Grand Prix, which OpenF1 lists months before
    Jolpica does. Any OpenF1 failure (including the free-tier 401 lockout
    while a session is live) falls back to the last good cache, or to null
    for both if nothing has ever been cached. Never a 5xx."""
    now = time.monotonic()
    cached = _next_race_cache["payload"]
    cache_age = now - _next_race_cache["fetched_at"]

    # A cached session whose start has passed bypasses the TTL: the moment a
    # session begins, the *next* one is the right answer (the frontend
    # refetches exactly once when its countdown hits zero and expects this).
    if (
        cached is not None
        and cache_age < _NEXT_RACE_TTL_SECONDS
        and not _session_passed(cached)
    ):
        logger.debug("GET /api/next-race - cache hit (age %.0fs)", cache_age)
        return cached

    try:
        upcoming = get_upcoming_sessions()
    except Exception:
        logger.exception("GET /api/next-race - OpenF1 fetch failed")
        if cached is not None and _usable_fallback(cached):
            logger.warning("GET /api/next-race - serving stale cache after fetch error")
            return cached
        logger.warning("GET /api/next-race - no usable cache, returning null")
        return {"next_session": None, "next_race": None, "fetched_at": _utc_now_iso()}

    race = find_next_race(upcoming)
    payload = {
        "next_session": _next_race_payload(*upcoming[0]) if upcoming else None,
        "next_race": _next_race_payload(*race) if race else None,
        "fetched_at": _utc_now_iso(),
    }
    _next_race_cache["payload"] = payload
    _next_race_cache["fetched_at"] = now
    _save_next_race_cache(payload)
    logger.debug("GET /api/next-race - fetched fresh from OpenF1")
    return payload


# Race-weekend detail (schedule/circuit/standings/last-year-winner) changes
# at most once a week, so this gets a much longer TTL than /api/next-race —
# no point re-fetching four Jolpica endpoints on every page load.
_RACE_WEEKEND_TTL_SECONDS = 6 * 60 * 60
_race_weekend_cache = {"payload": None, "fetched_at": 0.0}
_RACE_WEEKEND_CACHE_FILE = Path(__file__).resolve().parents[1] / ".race_weekend_cache.json"


def _load_race_weekend_cache():
    try:
        payload = json.loads(_RACE_WEEKEND_CACHE_FILE.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return
    except Exception:
        logger.exception("race-weekend cache file unreadable - ignoring it")
        return
    # Only the current shape (next_race nested, always a dict) is usable —
    # a file written by an older build would crash the frontend.
    if (
        isinstance(payload, dict)
        and isinstance(payload.get("race_weekend"), dict)
        and "next_race" in payload["race_weekend"]
    ):
        _race_weekend_cache["payload"] = payload


def _save_race_weekend_cache(payload):
    try:
        _RACE_WEEKEND_CACHE_FILE.write_text(json.dumps(payload), encoding="utf-8")
    except Exception:
        logger.exception("race-weekend cache file unwritable - continuing without persistence")


_load_race_weekend_cache()


def _apply_circuit_facts_row(result):
    """Swap in the admin-edited facts for this circuit, if there's a row.
    Any DB failure keeps the JSON facts get_race_weekend() already set: an
    unreachable or not-yet-migrated table must never cost the card its facts,
    let alone turn this endpoint into a 5xx."""
    next_race = result.get("next_race")
    if not next_race:
        return
    circuit_id = next_race["circuit"]["circuit_id"]
    try:
        conn = get_readonly_connection()
        try:
            rows = query(conn, "SELECT * FROM circuit_facts WHERE circuit_id = %s", (circuit_id,))
        finally:
            conn.close()
    except Exception:
        logger.exception("GET /api/race-weekend - circuit_facts lookup failed, keeping the JSON facts")
        return
    if rows:
        next_race["circuit"]["facts"] = circuit_facts.row_to_facts(rows[0])


@app.get("/api/race-weekend")
def race_weekend():
    """Jolpica-backed aggregate for the home page: the next race (round,
    circuit, session times, last year's winner — null in the off-season),
    the last race's podium, and top-5 driver/constructor standings. Cached for _RACE_WEEKEND_TTL_SECONDS with
    the same disk-persisted stale-fallback pattern as /api/next-race, so a
    Jolpica hiccup never 5xx's — see that endpoint's docstring above."""
    now = time.monotonic()
    cached = _race_weekend_cache["payload"]
    cache_age = now - _race_weekend_cache["fetched_at"]

    if cached is not None and cache_age < _RACE_WEEKEND_TTL_SECONDS:
        logger.debug("GET /api/race-weekend - cache hit (age %.0fs)", cache_age)
        return cached

    try:
        result = get_race_weekend()
    except Exception:
        logger.exception("GET /api/race-weekend - Jolpica fetch failed")
        if cached is not None:
            logger.warning("GET /api/race-weekend - serving stale cache after fetch error")
            return cached
        logger.warning("GET /api/race-weekend - no usable cache, returning null")
        return {"race_weekend": None, "fetched_at": _utc_now_iso()}

    _apply_circuit_facts_row(result)
    payload = {"race_weekend": result, "fetched_at": _utc_now_iso()}
    _race_weekend_cache["payload"] = payload
    _race_weekend_cache["fetched_at"] = now
    _save_race_weekend_cache(payload)
    logger.debug("GET /api/race-weekend - fetched fresh from Jolpica")
    return payload


# Full/uncapped standings changes on the same cadence as race-weekend's
# top-5 cards, so it gets the same TTL. One cache slot per requested season:
# "current" for no ?season= (which can fall back a year before round 1),
# otherwise the year. The years are bounded by _require_known_season, so the dict is too.
_STANDINGS_TTL_SECONDS = 6 * 60 * 60
_standings_cache: dict[str, dict] = {}  # key -> {"payload", "fetched_at"}
_STANDINGS_CACHE_FILE = Path(__file__).resolve().parents[1] / ".standings_cache.json"


def _load_standings_cache():
    """The file maps cache key -> payload. A file from before per-season
    caching holds one payload (the current season); it's kept as "current"."""
    try:
        data = json.loads(_STANDINGS_CACHE_FILE.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return
    except Exception:
        logger.exception("standings cache file unreadable - ignoring it")
        return
    if not isinstance(data, dict):
        return
    if "standings" in data:
        data = {"current": data}
    for key, payload in data.items():
        if isinstance(payload, dict) and "standings" in payload:
            _standings_cache[key] = {"payload": payload, "fetched_at": 0.0}


def _save_standings_cache():
    try:
        data = {key: slot["payload"] for key, slot in _standings_cache.items()}
        _STANDINGS_CACHE_FILE.write_text(json.dumps(data), encoding="utf-8")
    except Exception:
        logger.exception("standings cache file unwritable - continuing without persistence")


_load_standings_cache()


# ?season= as used by /api/races, /api/drivers and /api/standings. The World
# Championship started in 1950; the upper bound is loose here and tightened
# to "next year" at request time by _require_known_season (a bound computed
# at import would go stale in a process that runs past New Year).
SeasonParam = Query(None, ge=1950, le=2100)


def _require_known_season(season):
    """A year past next year has no calendar anywhere: a 422, not a Jolpica
    call or a cache slot."""
    if season is not None and season > datetime.now(timezone.utc).year + 1:
        raise HTTPException(status_code=422, detail=f"No season {season} yet")


@app.get("/api/seasons")
def seasons(conn=Depends(get_db)):
    """Seasons with stored races, newest first. The races table only holds
    completed races, so every season listed has at least one finished race."""
    logger.debug("GET /api/seasons")
    return query(
        conn,
        """
        SELECT year, count(*) AS races, max(date_start) AS latest_race
        FROM races
        WHERE year IS NOT NULL
        GROUP BY year
        ORDER BY year DESC
        """,
    )


@app.get("/api/standings")
def standings(season: int | None = SeasonParam):
    """Full/uncapped driver + constructor standings, for the Standings
    section (Race Weekend's own standings cards stay top-5, unaffected by
    this). No ?season= means the current season (last season before round
    1); ?season=YYYY means exactly that one. Same TTL + disk-fallback cache
    shape as /api/race-weekend, never a 5xx."""
    _require_known_season(season)
    key = "current" if season is None else str(season)
    now = time.monotonic()
    slot = _standings_cache.get(key)
    cached = slot["payload"] if slot else None
    cache_age = now - slot["fetched_at"] if slot else 0.0

    if cached is not None and cache_age < _STANDINGS_TTL_SECONDS:
        logger.debug("GET /api/standings?season=%s - cache hit (age %.0fs)", key, cache_age)
        return cached

    try:
        result = get_standings(season=season)
    except Exception:
        logger.exception("GET /api/standings?season=%s - Jolpica fetch failed", key)
        if cached is not None:
            logger.warning("GET /api/standings?season=%s - serving stale cache after fetch error", key)
            return cached
        logger.warning("GET /api/standings?season=%s - no usable cache, returning null", key)
        return {"standings": None, "fetched_at": _utc_now_iso()}

    payload = {"standings": result, "fetched_at": _utc_now_iso()}
    _standings_cache[key] = {"payload": payload, "fetched_at": now}
    _save_standings_cache()
    logger.debug("GET /api/standings?season=%s - fetched fresh from Jolpica", key)
    return payload


# Official race results are immutable once a race has finished, unlike
# every other Jolpica-backed cache above — so this one has no TTL at all,
# keyed per session_key instead of a single slot. Critically: only a
# SUCCESSFUL lookup ever gets cached (see official_result() below) — the
# other caches can safely hold a stale/null payload because their TTL
# guarantees a retry later; this cache has no TTL, so caching a failure
# would hide the data forever even after Jolpica recovers.
_official_result_cache: dict[str, dict] = {}
_OFFICIAL_RESULT_CACHE_FILE = Path(__file__).resolve().parents[1] / ".official_result_cache.json"


def _load_official_result_cache():
    try:
        payload = json.loads(_OFFICIAL_RESULT_CACHE_FILE.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return
    except Exception:
        logger.exception("official-result cache file unreadable - ignoring it")
        return
    if isinstance(payload, dict):
        _official_result_cache.update(payload)


def _save_official_result_cache():
    try:
        _OFFICIAL_RESULT_CACHE_FILE.write_text(json.dumps(_official_result_cache), encoding="utf-8")
    except Exception:
        logger.exception("official-result cache file unwritable - continuing without persistence")


_load_official_result_cache()


def _get_race_row(conn, session_key):
    rows = query(conn, "SELECT date_start, year FROM races WHERE session_key = %s", (session_key,))
    return rows[0] if rows else None


@app.get("/api/races/{session_key}/official-result")
def official_result(session_key: int, conn=Depends(get_db)):
    """Official classification + qualifying (+ sprint, when applicable)
    for a past race, joined from our own `races` row to its Jolpica
    season/round via find_jolpica_round() (date-matched — see that
    function's docstring). Cached forever once resolved (immutable data);
    a lookup miss or Jolpica error returns a null payload WITHOUT caching
    it, so the next request tries again instead of being stuck null."""
    row = _get_race_row(conn, session_key)
    if row is None:
        raise HTTPException(status_code=404, detail=f"Unknown session_key {session_key}")

    cache_key = str(session_key)
    cached = _official_result_cache.get(cache_key)
    if cached is not None:
        logger.debug("GET /api/races/%s/official-result - cache hit", session_key)
        return cached

    try:
        ref = find_jolpica_round(row["year"], row["date_start"])
        if ref is None:
            logger.warning("GET /api/races/%s/official-result - no Jolpica round matched", session_key)
            return {"official_result": None, "fetched_at": _utc_now_iso()}
        result = get_official_result(ref["season"], ref["round"], ref["has_sprint"])
    except Exception:
        logger.exception("GET /api/races/%s/official-result - Jolpica fetch failed", session_key)
        return {"official_result": None, "fetched_at": _utc_now_iso()}

    payload = {
        "official_result": {
            "season": ref["season"],
            "round": ref["round"],
            "race_name": ref["race_name"],
            "has_sprint": ref["has_sprint"],
            "qualifying": result["qualifying"],
            "race": result["race"],
            "sprint": result["sprint"],
        },
        "fetched_at": _utc_now_iso(),
    }
    # An empty race classification means Jolpica hasn't published the result
    # yet — serve it, but don't cache it, or the no-TTL cache would hold the
    # empty result forever.
    if not result["race"]:
        logger.debug("GET /api/races/%s/official-result - race result not published yet, not caching", session_key)
        return payload
    _official_result_cache[cache_key] = payload
    _save_official_result_cache()
    logger.debug("GET /api/races/%s/official-result - fetched fresh from Jolpica", session_key)
    return payload


@app.get("/api/races")
def races(season: int | None = SeasonParam, conn=Depends(get_db)):
    """Stored races, newest first: every season, or one with ?season=."""
    logger.debug("GET /api/races?season=%s", season)
    # EXISTS, not a COUNT join — this endpoint is called on every page load
    # and a semi-join stops at the first matching lap row instead of
    # aggregating the full laps table (~14k rows) per race.
    return query(
        conn,
        """
        SELECT r.*,
               EXISTS (SELECT 1 FROM laps l WHERE l.session_key = r.session_key) AS has_laps
        FROM races r
        WHERE %(season)s::int IS NULL OR r.year = %(season)s
        ORDER BY r.date_start DESC
        """,
        {"season": season},
    )


@app.get("/api/drivers")
def drivers(season: int | None = SeasonParam, conn=Depends(get_db)):
    """With ?season=: that season's drivers with the team they drove for
    then (driver_seasons; an unknown season is an empty list). Without it:
    each car number's latest details, as before seasons existed."""
    logger.debug("GET /api/drivers?season=%s", season)
    if season is None:
        return query(conn, "SELECT * FROM drivers ORDER BY driver_number")
    return query(
        conn,
        """
        SELECT year, driver_number, name, team_name, name_acronym
        FROM driver_seasons
        WHERE year = %s
        ORDER BY driver_number
        """,
        (season,),
    )


@app.get("/api/races/{session_key}/laps")
def laps(session_key: int, response: Response, conn=Depends(get_db)):
    logger.debug("GET /api/races/%s/laps", session_key)
    require_race(conn, session_key)
    _cache_immutable(response)
    return query(
        conn,
        "SELECT * FROM laps WHERE session_key = %s ORDER BY driver_number, lap_number",
        (session_key,),
    )


@app.get("/api/races/{session_key}/stints")
def stints(session_key: int, response: Response, conn=Depends(get_db)):
    logger.debug("GET /api/races/%s/stints", session_key)
    require_race(conn, session_key)
    _cache_immutable(response)
    return query(
        conn,
        "SELECT * FROM stints WHERE session_key = %s ORDER BY driver_number, stint_number",
        (session_key,),
    )


@app.get("/api/races/{session_key}/pit")
def pit(session_key: int, response: Response, conn=Depends(get_db)):
    logger.debug("GET /api/races/%s/pit", session_key)
    require_race(conn, session_key)
    _cache_immutable(response)
    return query(
        conn,
        "SELECT * FROM pit WHERE session_key = %s ORDER BY driver_number, lap_number",
        (session_key,),
    )


@app.get("/api/races/{session_key}/positions")
def positions(session_key: int, response: Response, conn=Depends(get_db)):
    logger.debug("GET /api/races/%s/positions", session_key)
    require_race(conn, session_key)
    _cache_immutable(response)
    return query(
        conn,
        "SELECT * FROM positions WHERE session_key = %s ORDER BY driver_number, date",
        (session_key,),
    )


@app.get("/api/races/{session_key}/weather")
def weather(session_key: int, response: Response, conn=Depends(get_db)):
    logger.debug("GET /api/races/%s/weather", session_key)
    require_race(conn, session_key)
    _cache_immutable(response)
    return query(
        conn,
        "SELECT * FROM weather WHERE session_key = %s ORDER BY date",
        (session_key,),
    )


@app.get("/api/races/{session_key}/race-control")
def race_control(session_key: int, response: Response, conn=Depends(get_db)):
    logger.debug("GET /api/races/%s/race-control", session_key)
    require_race(conn, session_key)
    _cache_immutable(response)
    return query(
        conn,
        "SELECT * FROM race_control WHERE session_key = %s ORDER BY date",
        (session_key,),
    )


# Admin routes, gated by require_admin (see admin_auth.py). /me, /status and
# the circuit-facts list are read-only; the /fetch routes call GitHub Actions
# (github_actions.py); the circuit-facts PUT is the one route that writes to
# the database, through get_admin_connection() and nothing else.
# Cache-Control: no-store comes from the middleware.

@app.get("/api/admin/me")
def admin_me(admin=Depends(require_admin)):
    claims = admin["claims"]
    return {
        "user_id": claims["sub"],
        "email": claims.get("email"),
        "iat": claims["iat"],
        "exp": claims["exp"],
        "checks": admin["checks"],
        "claims": claims,
    }


@app.get("/api/admin/status", dependencies=[Depends(require_admin)])
def admin_status(conn=Depends(get_db)):
    # One query: every stored race with its per-table row counts, newest
    # first, so the first row is also the latest stored race.
    races = query(
        conn,
        """
        SELECT r.session_key, r.location, r.country_name, r.date_start,
               (SELECT count(*) FROM laps l WHERE l.session_key = r.session_key) AS laps,
               (SELECT count(*) FROM pit p WHERE p.session_key = r.session_key) AS pit,
               (SELECT count(*) FROM stints s WHERE s.session_key = r.session_key) AS stints,
               (SELECT count(*) FROM positions po WHERE po.session_key = r.session_key) AS positions,
               (SELECT count(*) FROM race_control rc WHERE rc.session_key = r.session_key) AS race_control,
               (SELECT count(*) FROM weather w WHERE w.session_key = r.session_key) AS weather
        FROM races r
        ORDER BY r.date_start DESC NULLS LAST
        """,
    )
    # Next race from the in-process cache only — no upstream call from here.
    cached = _next_race_cache["payload"]
    return {
        "latest_race": races[0] if races else None,
        "races": races,
        "next_race": cached.get("next_session") if cached else None,
        "next_race_fetched_at": cached.get("fetched_at") if cached else None,
    }


@app.post("/api/admin/fetch", status_code=202, dependencies=[Depends(require_admin)])
def admin_fetch():
    # GitHub won't run a disabled workflow; say so rather than re-enabling
    # it behind the admin's back.
    state = github_actions.workflow_state()
    if state != "active":
        raise HTTPException(status_code=409, detail=f"Workflow is {state}; re-enable it first")
    github_actions.dispatch()
    logger.info("admin: fetch workflow dispatched")
    return {"detail": "Run requested"}


@app.get("/api/admin/runs", dependencies=[Depends(require_admin)])
def admin_runs():
    return {"state": github_actions.workflow_state(), "runs": github_actions.list_runs()}


@app.post("/api/admin/fetch/enable", dependencies=[Depends(require_admin)])
def admin_fetch_enable():
    github_actions.enable()
    logger.info("admin: fetch workflow enabled")
    return {"state": "active"}


@app.get("/api/admin/circuit-facts", dependencies=[Depends(require_admin)])
def admin_circuit_facts(conn=Depends(get_db)):
    rows = {r["circuit_id"]: r for r in query(conn, "SELECT * FROM circuit_facts")}
    return [circuit_facts.effective(cid, rows.get(cid)) for cid in circuit_facts.JSON_FACTS]


def _patch_race_weekend_cache(circuit_id, facts):
    """Update the cached race-weekend payload in place, in memory and on
    disk, when it shows this circuit. Deliberately not a cache clear: that
    forces a full Jolpica refetch, and if Jolpica is down the card goes blank
    instead of serving the stale copy."""
    payload = _race_weekend_cache["payload"]
    next_race = ((payload or {}).get("race_weekend") or {}).get("next_race") or {}
    circuit = next_race.get("circuit") or {}
    if circuit.get("circuit_id") == circuit_id:
        circuit["facts"] = facts
        _save_race_weekend_cache(payload)


@app.put("/api/admin/circuit-facts/{circuit_id}")
def admin_save_circuit_facts(circuit_id: str, facts: circuit_facts.CircuitFacts, admin=Depends(require_admin)):
    if circuit_id not in circuit_facts.JSON_FACTS:
        raise HTTPException(status_code=404, detail=f"Unknown circuit {circuit_id}")
    try:
        conn = get_admin_connection()
    except Exception:
        # An unset NEON_DATABASE_URL_ADMIN lands here as a KeyError.
        logger.exception("admin: circuit-facts connection failed")
        raise HTTPException(status_code=503, detail="Database unavailable")
    try:
        row = circuit_facts.upsert(conn, circuit_id, facts, admin["claims"]["sub"])
    except psycopg2.Error:
        # E.g. the table or a grant is missing: a 503 the page can show,
        # rather than a bare 500 that never reaches the CORS layer.
        logger.exception("admin: circuit-facts save failed")
        raise HTTPException(status_code=503, detail="Database unavailable")
    finally:
        conn.close()
    item = circuit_facts.effective(circuit_id, row)
    _patch_race_weekend_cache(circuit_id, item["facts"])
    logger.info("admin: circuit facts saved for %s", circuit_id)
    return item
