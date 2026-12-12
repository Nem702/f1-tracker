"""get_race_weekend() across the season boundary, with Jolpica replaced by
canned schedules and standings. The clock is pinned so the schedules can
use fixed dates."""

from datetime import datetime, timezone

import pytest

from backend.shared import race_weekend as rw


class FixedDatetime(datetime):
    now_value = datetime(2026, 12, 11, 12, 0, tzinfo=timezone.utc)

    @classmethod
    def now(cls, tz=None):
        return cls.now_value


def race(season, rnd, date, circuit_id="yas_marina"):
    return {
        "season": str(season),
        "round": str(rnd),
        "raceName": f"Race {rnd}",
        "date": date,
        "time": "13:00:00Z",
        "Circuit": {
            "circuitId": circuit_id,
            "circuitName": "Circuit",
            "Location": {"locality": "Town", "country": "Land", "lat": "1.0", "long": "2.0"},
        },
    }


def standings_list(kind, leader):
    if kind == "driverstandings":
        return {"DriverStandings": [{
            "position": "1", "points": "400",
            "Driver": {"givenName": leader, "familyName": "X", "code": "XXX"},
            "Constructors": [{"name": "Team"}],
        }]}
    return {"ConstructorStandings": [{"position": "1", "points": "700", "Constructor": {"name": "Team"}}]}


@pytest.fixture
def jolpica(monkeypatch):
    """Returns a setup(schedules, standings_seasons) function. `schedules`
    maps year -> list of races; `standings_seasons` is the set of seasons
    with at least one race run."""
    monkeypatch.setattr(rw, "datetime", FixedDatetime)
    monkeypatch.setattr(rw, "_get_previous_race_recap", lambda now: {"race_name": "Abu Dhabi"})
    monkeypatch.setattr(rw, "_get_last_year_winner", lambda season, cid: None)

    def setup(schedules, standings_seasons):
        monkeypatch.setattr(
            rw, "get_season_schedule",
            lambda year: (schedules.get(year, []), len(schedules.get(year, []))),
        )
        monkeypatch.setattr(
            rw, "_get_standings",
            lambda kind, season: standings_list(kind, f"Leader{season}") if season in standings_seasons else None,
        )

    return setup


def test_off_season_without_next_calendar_still_returns_last_race_and_standings(jolpica):
    jolpica({2026: [race(2026, 24, "2026-12-06")]}, {2026})

    result = rw.get_race_weekend()

    assert result["next_race"] is None
    assert result["previous_race"] == {"race_name": "Abu Dhabi"}
    assert result["standings_season"] == 2026
    assert result["season_complete"] is True
    assert result["driver_standings"][0]["driver_name"] == "Leader2026 X"


def test_off_season_with_next_calendar_published(jolpica):
    jolpica({2026: [race(2026, 24, "2026-12-06")], 2027: [race(2027, 1, "2027-03-14", "albert_park")]}, {2026})

    result = rw.get_race_weekend()

    assert result["next_race"]["season"] == 2027
    assert result["next_race"]["round"] == 1
    assert result["next_race"]["circuit"]["circuit_id"] == "albert_park"
    # 2027 has no standings yet, so the finished 2026 table is shown.
    assert result["standings_season"] == 2026
    assert result["season_complete"] is True


def test_new_season_before_round_one_shows_last_seasons_champion(jolpica):
    FixedDatetime.now_value = datetime(2027, 3, 1, tzinfo=timezone.utc)
    try:
        jolpica({2026: [race(2026, 24, "2026-12-06")], 2027: [race(2027, 1, "2027-03-14")]}, {2026})
        result = rw.get_race_weekend()
    finally:
        FixedDatetime.now_value = datetime(2026, 12, 11, 12, 0, tzinfo=timezone.utc)

    assert result["next_race"]["season"] == 2027
    assert result["standings_season"] == 2026
    assert result["season_complete"] is True


def test_mid_season(jolpica):
    jolpica({2026: [race(2026, 23, "2026-11-29"), race(2026, 24, "2026-12-20")]}, {2026})

    result = rw.get_race_weekend()

    assert result["next_race"]["round"] == 24
    assert result["next_race"]["total_rounds"] == 2
    assert result["standings_season"] == 2026
    assert result["season_complete"] is False


def test_standings_for_a_named_season_never_falls_back(jolpica):
    jolpica({}, {2025, 2026})

    assert rw.get_standings(season=2025)["driver_standings"][0]["driver_name"] == "Leader2025 X"

    # 2027 has no race run: an empty 2027 table, not 2026's.
    empty = rw.get_standings(season=2027)
    assert empty == {"season": 2027, "driver_standings": [], "constructor_standings": []}


def test_standings_without_a_season_falls_back_before_round_one(jolpica):
    FixedDatetime.now_value = datetime(2027, 3, 1, tzinfo=timezone.utc)
    try:
        jolpica({}, {2026})
        result = rw.get_standings()
    finally:
        FixedDatetime.now_value = datetime(2026, 12, 11, 12, 0, tzinfo=timezone.utc)

    assert result["season"] == 2026
