"""API endpoints through TestClient, with get_db swapped for a fake
connection — no Postgres, no Jolpica."""

import json

import pytest
from fastapi.testclient import TestClient

from backend.api import main
from backend.api.main import app, get_db


class FakeConnection:
    """Just enough of a psycopg2 connection for query(): every SELECT
    returns the same canned rows."""

    def __init__(self, rows):
        self.rows = rows
        self.executed = []  # (sql, params) per execute(), for tests that check the query

    def cursor(self, cursor_factory=None):
        return self

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def execute(self, sql, params=()):
        self.executed.append((sql, params))

    def fetchall(self):
        return self.rows


@pytest.fixture
def client_with_rows():
    """Returns a factory: client_with_rows([...]) gives a TestClient whose
    get_db yields a FakeConnection over those rows."""
    def make(rows):
        conn = FakeConnection(rows)
        app.dependency_overrides[get_db] = lambda: conn
        client = TestClient(app)
        client.conn = conn
        return client
    yield make
    app.dependency_overrides.clear()


def test_health():
    response = TestClient(app).get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_races_returns_db_rows(client_with_rows):
    rows = [{"session_key": 11300, "location": "Sepang", "has_laps": True}]
    response = client_with_rows(rows).get("/api/races")
    assert response.status_code == 200
    assert response.json() == rows


def test_official_result_caches_only_a_published_race(client_with_rows, monkeypatch):
    # Never touch the real backend/.official_result_cache.json.
    monkeypatch.setattr(main, "_official_result_cache", {})
    monkeypatch.setattr(main, "_save_official_result_cache", lambda: None)
    monkeypatch.setattr(
        main, "find_jolpica_round",
        lambda year, date_start: {"season": 2026, "round": 18, "race_name": "Malaysian GP", "has_sprint": False},
    )
    published = {"race": []}
    calls = []

    def fake_official_result(season, round_, has_sprint):
        calls.append(round_)
        return {"race": published["race"], "qualifying": [], "sprint": None}

    monkeypatch.setattr(main, "get_official_result", fake_official_result)
    client = client_with_rows([{"date_start": "2026-10-04T07:00:00+00:00", "year": 2026}])

    # Not published yet: served, not cached, so the next request asks again.
    for _ in range(2):
        response = client.get("/api/races/11300/official-result")
        assert response.status_code == 200
        assert response.json()["official_result"]["race"] == []
    assert len(calls) == 2
    assert main._official_result_cache == {}

    # Published: cached, so a repeat request doesn't fetch again.
    published["race"] = [{"position": 1}]
    client.get("/api/races/11300/official-result")
    client.get("/api/races/11300/official-result")
    assert len(calls) == 3
    assert "11300" in main._official_result_cache


def test_seasons_lists_years_newest_first(client_with_rows):
    rows = [{"year": 2026, "races": 24, "latest_race": "2026-12-06T13:00:00+00:00"}]
    client = client_with_rows(rows)
    response = client.get("/api/seasons")
    assert response.status_code == 200
    assert response.json() == rows
    sql, _ = client.conn.executed[0]
    assert "GROUP BY year" in sql and "ORDER BY year DESC" in sql


def test_races_filters_by_season(client_with_rows):
    client = client_with_rows([])
    client.get("/api/races?season=2026")
    client.get("/api/races")
    assert [params for _, params in client.conn.executed] == [{"season": 2026}, {"season": None}]


def test_drivers_with_season_reads_driver_seasons(client_with_rows):
    client = client_with_rows([])
    client.get("/api/drivers?season=2026")
    client.get("/api/drivers")
    (season_sql, season_params), (plain_sql, _) = client.conn.executed
    assert "FROM driver_seasons" in season_sql and season_params == (2026,)
    assert "FROM drivers" in plain_sql


def test_season_out_of_range_is_rejected(client_with_rows):
    client = client_with_rows([])
    assert client.get("/api/races?season=1900").status_code == 422
    assert client.get("/api/drivers?season=abc").status_code == 422
    assert client.get("/api/standings?season=2099").status_code == 422


def test_standings_caches_each_season_separately(monkeypatch):
    # Never touch the real backend/.standings_cache.json.
    monkeypatch.setattr(main, "_standings_cache", {})
    monkeypatch.setattr(main, "_save_standings_cache", lambda: None)
    calls = []

    def fake_get_standings(limit=30, season=None):
        calls.append(season)
        return {"season": season or 2026, "driver_standings": [], "constructor_standings": []}

    monkeypatch.setattr(main, "get_standings", fake_get_standings)
    client = TestClient(app)

    assert client.get("/api/standings?season=2025").json()["standings"]["season"] == 2025
    assert client.get("/api/standings").json()["standings"]["season"] == 2026
    client.get("/api/standings?season=2025")
    client.get("/api/standings")
    assert calls == [2025, None]
    assert set(main._standings_cache) == {"2025", "current"}


def test_standings_cache_file_from_before_seasons_loads_as_current(monkeypatch, tmp_path):
    old = {"standings": {"season": 2026}, "fetched_at": "2026-12-01T00:00:00+00:00"}
    cache_file = tmp_path / "standings.json"
    cache_file.write_text(json.dumps(old), encoding="utf-8")
    monkeypatch.setattr(main, "_STANDINGS_CACHE_FILE", cache_file)
    monkeypatch.setattr(main, "_standings_cache", {})
    main._load_standings_cache()
    assert main._standings_cache == {"current": {"payload": old, "fetched_at": 0.0}}
