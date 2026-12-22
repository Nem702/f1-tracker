"""Upcoming sessions from OpenF1 and GET /api/next-race, with OpenF1 replaced
by canned sessions — the real 2027 testing and Bahrain ones, trimmed."""

from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from backend.api import main
from backend.shared import next_race as nr


class FixedDatetime(datetime):
    @classmethod
    def now(cls, tz=None):
        return cls(2026, 12, 22, 12, 0, tzinfo=timezone.utc)


def session(name, date_start, **extra):
    return {
        "session_name": name,
        "date_start": date_start,
        "circuit_short_name": "Sakhir",
        "location": "Bahrain",
        "country_name": "Bahrain",
        "gmt_offset": "03:00:00",
        "is_cancelled": False,
        **extra,
    }


TESTING = session("Day 1", "2027-02-24T04:00:00+00:00", location="Sakhir", gmt_offset="04:00:00")
# OpenF1's session_type is "Race" for the Sprint as well.
SPRINT = session("Sprint", "2027-03-13T12:00:00+00:00", session_type="Race")
RACE = session("Race", "2027-03-14T15:00:00+00:00", session_type="Race")


@pytest.fixture
def openf1(monkeypatch):
    def setup(sessions):
        monkeypatch.setattr(nr, "request_with_retry", lambda url: sessions)
    return setup


@pytest.fixture
def client(monkeypatch, tmp_path):
    """A TestClient with an empty next-race cache that never touches the real file."""
    monkeypatch.setattr(main, "_NEXT_RACE_CACHE_FILE", tmp_path / "next_race.json")
    monkeypatch.setattr(main, "_next_race_cache", {"payload": None, "fetched_at": 0.0})
    monkeypatch.setattr(main, "datetime", FixedDatetime)
    return TestClient(main.app)


def test_upcoming_sessions_are_sorted(openf1):
    openf1([RACE, TESTING, SPRINT])
    assert [s["session_name"] for _, s in nr.get_upcoming_sessions()] == ["Day 1", "Sprint", "Race"]


def test_cancelled_and_undated_sessions_are_left_out(openf1):
    openf1([{**TESTING, "is_cancelled": True}, {**SPRINT, "date_start": None}, RACE])
    assert [s["session_name"] for _, s in nr.get_upcoming_sessions()] == ["Race"]


def test_no_sessions_is_an_empty_list(openf1):
    openf1([])
    assert nr.get_upcoming_sessions() == []


def test_next_race_is_the_grand_prix_not_the_sprint(openf1):
    openf1([TESTING, SPRINT, RACE])
    assert nr.find_next_race(nr.get_upcoming_sessions())[1] is RACE


@pytest.mark.parametrize(
    "start, offset, expected",
    [
        ("2027-02-24T04:00:00+00:00", "04:00:00", "2027-02-24"),
        ("2026-11-22T04:00:00+00:00", "-08:00:00", "2026-11-21"),  # Las Vegas: Saturday night
        ("2027-04-02T22:30:00+00:00", "10:00:00", "2027-04-03"),
        ("2027-02-24T04:00:00+00:00", None, None),
        ("2027-02-24T04:00:00+00:00", "", None),
    ],
)
def test_venue_date(start, offset, expected):
    assert nr.venue_date(datetime.fromisoformat(start), {"gmt_offset": offset}) == expected


def test_venue_date_without_an_offset_field():
    assert nr.venue_date(datetime(2027, 2, 24, 4, tzinfo=timezone.utc), {}) is None


def test_endpoint_returns_the_next_session_and_the_next_race(openf1, client):
    openf1([TESTING, SPRINT, RACE])
    body = client.get("/api/next-race").json()
    assert body["next_session"] == {
        "session_name": "Day 1",
        "circuit_short_name": "Sakhir",
        "location": "Sakhir",
        "country_name": "Bahrain",
        "date_start": "2027-02-24T04:00:00+00:00",
        "venue_date": "2027-02-24",
    }
    assert body["next_race"]["session_name"] == "Race"
    assert body["next_race"]["venue_date"] == "2027-03-14"


def test_endpoint_with_testing_only_has_no_next_race(openf1, client):
    openf1([TESTING])
    body = client.get("/api/next-race").json()
    assert body["next_session"]["session_name"] == "Day 1"
    assert body["next_race"] is None


def test_endpoint_when_openf1_fails_is_null_not_an_error(monkeypatch, client):
    def fail(url):
        raise RuntimeError("401")
    monkeypatch.setattr(nr, "request_with_retry", fail)
    response = client.get("/api/next-race")
    assert response.status_code == 200
    assert response.json()["next_session"] is None
    assert response.json()["next_race"] is None
