"""The pipeline's team allowlist must keep the whole grid for every season
it backfills (2023 onwards), under each season's own team names, as
OpenF1's /drivers spells them."""

import pytest

from backend.pipeline.fetch_laps import expected_grid_size
from backend.shared.openf1_endpoints import is_tracked_team

# team_name values from OpenF1 /v1/drivers, first and last race of each season
OPENF1_TEAMS = {
    2023: ["Alfa Romeo", "AlphaTauri", "Alpine", "Aston Martin", "Ferrari",
           "Haas F1 Team", "McLaren", "Mercedes", "Red Bull Racing", "Williams"],
    2024: ["Alpine", "Aston Martin", "Ferrari", "Haas F1 Team", "Kick Sauber",
           "McLaren", "Mercedes", "RB", "Red Bull Racing", "Williams"],
    2025: ["Alpine", "Aston Martin", "Ferrari", "Haas F1 Team", "Kick Sauber",
           "McLaren", "Mercedes", "Racing Bulls", "Red Bull Racing", "Williams"],
    2026: ["Alpine", "Aston Martin", "Audi", "Cadillac", "Ferrari",
           "Haas F1 Team", "McLaren", "Mercedes", "Racing Bulls",
           "Red Bull Racing", "Williams"],
}


@pytest.mark.parametrize("year", sorted(OPENF1_TEAMS))
def test_every_team_of_every_season_is_tracked(year):
    missing = [t for t in OPENF1_TEAMS[year] if not is_tracked_team(t)]
    assert missing == []


def test_grid_sizes_match_team_counts():
    for year, teams in OPENF1_TEAMS.items():
        assert expected_grid_size(year) == 2 * len(teams)


def test_rb_is_matched_whole_not_as_substring():
    assert is_tracked_team("RB")
    assert is_tracked_team(" rb ")
    assert not is_tracked_team("Herbie Racing")
    assert not is_tracked_team("RB Formula")


def test_unknown_and_missing_names_are_not_tracked():
    assert not is_tracked_team(None)
    assert not is_tracked_team("")
    assert not is_tracked_team("Toro Rosso")
