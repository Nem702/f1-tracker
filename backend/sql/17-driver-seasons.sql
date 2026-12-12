-- Site rework phase 2: one driver row per season.
--
-- Run once in the Neon SQL Editor as the table owner (neondb_owner), BEFORE
-- the code that writes this table is merged: the Monday fetch upserts into
-- driver_seasons and fails if the table is missing. Safe to re-run.
--
-- Why: `drivers` has one row per car number and the pipeline overwrites the
-- team every run, so a team change in a new season would rewrite the old
-- season's history. `drivers` stays as it is (laps, stints, pit, positions and
-- race_control reference it); driver_seasons is what the API serves per season.
-- One row per season, so a mid-season team swap keeps the newer team.

-- as_of: start of the race the row was written from. The pipeline only
-- overwrites a row from a race at least as new, so a catch-up run over an
-- older race can't put back an old team. NULL (the backfill below) is
-- overwritten by the next fetch.
CREATE TABLE IF NOT EXISTS driver_seasons (
    year INTEGER NOT NULL,
    driver_number INTEGER NOT NULL REFERENCES drivers(driver_number),
    name TEXT NOT NULL,
    team_name TEXT,
    name_acronym TEXT,
    as_of TIMESTAMPTZ,
    PRIMARY KEY (year, driver_number)
);

-- Explicit, so the API's read path doesn't depend on default privileges.
GRANT SELECT ON driver_seasons TO f1_api_ro;

-- Backfill from what's stored: every driver with data in a season's races
-- gets a row for that season, with their current `drivers` details. All
-- stored data is 2026 so far, and `drivers` holds each car's latest (2026)
-- details, so this is accurate for 2026. Existing rows are left alone.
INSERT INTO driver_seasons (year, driver_number, name, team_name, name_acronym)
SELECT y.year, d.driver_number, d.name, d.team_name, d.name_acronym
FROM drivers d
CROSS JOIN (SELECT DISTINCT year FROM races WHERE year IS NOT NULL) y
WHERE EXISTS (
        SELECT 1 FROM laps l JOIN races r ON r.session_key = l.session_key
        WHERE l.driver_number = d.driver_number AND r.year = y.year
    )
   OR EXISTS (
        SELECT 1 FROM positions p JOIN races r ON r.session_key = p.session_key
        WHERE p.driver_number = d.driver_number AND r.year = y.year
    )
ON CONFLICT (year, driver_number) DO NOTHING;

-- Verification: one row per season with its driver count (2026 gave 25:
-- 22 regulars plus 3 stand-ins who raced at least once), then true, false.
SELECT year, count(*) AS drivers FROM driver_seasons GROUP BY year ORDER BY year;
SELECT
    has_table_privilege('f1_api_ro', 'driver_seasons', 'SELECT') AS ro_can_select,
    has_table_privilege('f1_api_ro', 'driver_seasons', 'INSERT') AS ro_can_insert;
