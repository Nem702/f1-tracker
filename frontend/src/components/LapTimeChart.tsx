import { useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Lap, PitStop, RaceControlRow } from "../api/types";
import type { DriverPair } from "../teams";
import { useTheme } from "../hooks/useTheme";
import { useIsPhone } from "../hooks/useMediaQuery";
import { useDrawInOnce } from "../hooks/useDrawInOnce";
import { fmtLapTime } from "../format";
import { paceDomain, wholeSecondTicks } from "../lib/paceDomain";
import { lapStatuses, type LapStatus } from "../lib/racingLaps";
import { ChartCard } from "./ChartCard";
import { PairLegend } from "./DriverChip";
import { ChartTooltip, type TooltipRow } from "./ChartTooltip";

interface Props {
  laps: Lap[];
  pit: PitStop[];
  raceControl: RaceControlRow[];
  pair: DriverPair | null;
  loading: boolean;
  error: string | null;
}

interface LapPoint {
  lap: number;
  a: number | null;
  b: number | null;
  aPitOut: boolean;
  bPitOut: boolean;
}

/** A LapPoint as drawn: `a`/`b` turn null when the lap is off the scale, and
 *  the recorded times stay in `aTime`/`bTime` for the tooltip. */
interface PlotPoint extends LapPoint {
  aTime: number | null;
  bTime: number | null;
}

/** What to call the laps that are off the scale, in the order listed. */
const OFF_SCALE_NAMES: [LapStatus, string][] = [
  ["start", "lap 1"],
  ["pit", "pit laps"],
  ["safetyCar", "safety car laps"],
  ["slow", "very slow laps"],
  ["racing", "the slowest 2%"],
];

/** Merge the flat laps list into one row per lap number for the active pair.
 *  Laps without a recorded duration stay null so the line shows a gap, not
 *  an invented value. */
function mergeLaps(
  laps: Lap[],
  aNumber: number | null,
  bNumber: number | null,
): LapPoint[] {
  const byLap = new Map<number, LapPoint>();
  for (const lap of laps) {
    if (lap.driver_number !== aNumber && lap.driver_number !== bNumber) continue;
    let point = byLap.get(lap.lap_number);
    if (!point) {
      point = {
        lap: lap.lap_number,
        a: null,
        b: null,
        aPitOut: false,
        bPitOut: false,
      };
      byLap.set(lap.lap_number, point);
    }
    if (lap.driver_number === aNumber) {
      point.a = lap.lap_duration;
      point.aPitOut = lap.is_pit_out_lap === true;
    } else {
      point.b = lap.lap_duration;
      point.bPitOut = lap.is_pit_out_lap === true;
    }
  }
  return [...byLap.values()].sort((a, b) => a.lap - b.lap);
}

export function LapTimeChart({ laps, pit, raceControl, pair, loading, error }: Props) {
  const theme = useTheme();
  // Phone tier: shorter plot, compact margins/axis, fewer ticks — and no
  // in-plot acronym end-labels (the header PairLegend already names the two
  // lines; the wide right margin exists solely for those labels).
  const narrow = useIsPhone();
  const aNumber = pair?.[0].number ?? null;
  const bNumber = pair?.[1].number ?? null;
  const merged = useMemo(
    () => mergeLaps(laps, aNumber, bNumber),
    [laps, aNumber, bNumber],
  );
  const drawIn = useDrawInOnce(merged.length > 0);
  const missing = laps.some(
    (l) =>
      l.lap_duration === null && (l.driver_number === aNumber || l.driver_number === bNumber),
  );

  // The scale fits the racing laps (lib/racingLaps.ts), not every lap: a pit
  // stop costs 20s and a red flag half an hour, and either would squash the
  // pace battle into a sliver. Laps outside it read as gaps, like missing
  // times (connectNulls stays false). Their times stay in the tooltip and the
  // table, and the subtitle says how many there are and why.
  const { data, offScale, offScaleNames, domain } = useMemo(() => {
    const statuses = lapStatuses(laps, pit, raceControl, aNumber, bNumber);
    const all: number[] = [];
    const racing: number[] = [];
    for (const [driver, series] of [[aNumber, "a"], [bNumber, "b"]] as const) {
      for (const p of merged) {
        const time = p[series];
        if (time === null || driver === null) continue;
        all.push(time);
        if (statuses.get(driver)?.get(p.lap) === "racing") racing.push(time);
      }
    }
    // A pair that never got to race still gets a chart of what it did.
    const pool = racing.length > 0 ? racing : all;
    const domain = pool.length > 0 ? paceDomain(pool) : null;

    let offScale = 0;
    const seen = new Set<LapStatus | undefined>();
    const plotted = (driver: number | null, lap: number, time: number | null) => {
      if (time === null || domain === null) return time;
      if (time >= domain.lo && time <= domain.hi) return time;
      offScale++;
      if (driver !== null) seen.add(statuses.get(driver)?.get(lap));
      return null;
    };
    const data: PlotPoint[] = merged.map((p) => ({
      ...p,
      a: plotted(aNumber, p.lap, p.a),
      b: plotted(bNumber, p.lap, p.b),
      aTime: p.a,
      bTime: p.b,
    }));
    const offScaleNames = OFF_SCALE_NAMES.filter(([status]) => seen.has(status)).map(
      ([, name]) => name,
    );
    return { data, offScale, offScaleNames, domain };
  }, [merged, laps, pit, raceControl, aNumber, bNumber]);

  // Same stops as the pit stop chart and the tile. `pit` can still hold the
  // previous race's rows while the new ones load, hence the session check.
  const stops = useMemo(() => {
    const session = laps[0]?.session_key;
    const inRace = pit.filter((p) => p.pit_duration !== null && p.session_key === session);
    const lapsOf = (driver: number | null) =>
      new Set(inRace.filter((p) => p.driver_number === driver).map((p) => p.lap_number));
    return { a: lapsOf(aNumber), b: lapsOf(bNumber) };
  }, [laps, pit, aNumber, bNumber]);

  // Index of each series' last real point, so the direct end-label sits on
  // the line's actual end (a line stops early on a DNF).
  const lastIdx = useMemo(() => {
    let a = -1;
    let b = -1;
    data.forEach((p, i) => {
      if (p.a !== null) a = i;
      if (p.b !== null) b = i;
    });
    return { a, b };
  }, [data]);

  // The 2px line carries the series, so points get no dot. The exception is a
  // lap with a gap on both sides, which has no line to show it.
  const loneDot =
    (series: "a" | "b", color: string) =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (props: any) => {
      const i: number = props.index;
      const alone =
        props.value != null && data[i - 1]?.[series] == null && data[i + 1]?.[series] == null;
      return (
        <circle
          key={`${series}-${i}`}
          cx={props.cx}
          cy={props.cy}
          r={alone ? 2 : 0}
          fill={color}
        />
      );
    };

  // Pit stops sit on the lap axis, where they show however slow the lap was.
  // Tall and narrow, so stops on neighbouring laps stay apart on a phone. When
  // both drivers stop on one lap, B's mark stands on top of A's.
  const stopMarks = (series: "a" | "b", color: string) =>
    domain === null
      ? null
      : [...stops[series]].map((lap) => (
          <ReferenceDot
            key={`${series}-stop-${lap}`}
            x={lap}
            y={domain.lo}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            shape={(props: any) => (
              <rect
                x={props.cx - (narrow ? 1.5 : 2.5)}
                y={props.cy - 6 - (series === "b" && stops.a.has(lap) ? 12 : 0)}
                width={narrow ? 3 : 5}
                height={12}
                rx={1.5}
                fill={color}
                stroke={theme.surface}
                strokeWidth={1}
              />
            )}
          />
        ));

  // Direct end-labels wear the driver's acronym from the API data.
  const endLabel =
    (series: "a" | "b", text: string) =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (props: any) => {
      if (props.index !== lastIdx[series] || props.value == null) {
        return <g key={`${series}-lbl-${props.index}`} />;
      }
      return (
        <text
          key={`${series}-lbl-${props.index}`}
          x={props.x + 8}
          y={props.y}
          fill={theme.inkSecondary}
          fontSize={11}
          dominantBaseline="middle"
        >
          {text}
        </text>
      );
    };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length || !pair) return null;
    const point: PlotPoint | undefined = payload[0]?.payload;
    if (!point) return null;
    const note = (stopped: boolean, pitOut: boolean) =>
      stopped ? " · pit stop" : pitOut ? " · pit out" : "";
    const rows: TooltipRow[] = [];
    if (point.aTime !== null) {
      rows.push({
        color: theme.driver1,
        value: fmtLapTime(point.aTime),
        label: `${pair[0].lastName}${note(stops.a.has(point.lap), point.aPitOut)}`,
      });
    }
    if (point.bTime !== null) {
      rows.push({
        color: theme.driver2,
        value: fmtLapTime(point.bTime),
        label: `${pair[1].lastName}${note(stops.b.has(point.lap), point.bPitOut)}`,
      });
    }
    if (rows.length === 0) return null;
    return <ChartTooltip title={`Lap ${label}`} rows={rows} />;
  };

  return (
    <ChartCard
      title="Lap times"
      subtitle={[
        stops.a.size + stops.b.size > 0 ? "Marks on the lap axis are pit stops." : "",
        offScale > 0
          ? `${offScale} ${offScale === 1 ? "lap is" : "laps are"} off the scale (${offScaleNames.join(", ")}); the table has every time.`
          : "",
        missing ? `${offScale > 0 ? "Other gaps" : "Gaps"} are missing times.` : "",
      ]
        .filter(Boolean)
        .join(" ")}
      legend={<PairLegend pair={pair} />}
      loading={loading}
      error={error}
      hasData={data.length > 0}
      wide
      table={{
        columns: [
          { key: "lap", label: "Lap" },
          {
            key: "a",
            label: pair?.[0].lastName ?? "Driver A",
            format: (v) => fmtLapTime(v as number),
          },
          {
            key: "b",
            label: pair?.[1].lastName ?? "Driver B",
            format: (v) => fmtLapTime(v as number),
          },
        ],
        rows: merged as unknown as Record<string, unknown>[],
      }}
    >
      <ResponsiveContainer width="100%" height={narrow ? 240 : 300}>
        <LineChart data={data} margin={{ top: 8, right: narrow ? 12 : 46, bottom: 4, left: 8 }}>
          {/* syncWithTicks: no unlabelled extra line at the top edge. */}
          <CartesianGrid stroke={theme.grid} strokeWidth={1} vertical={false} syncWithTicks />
          <XAxis
            dataKey="lap"
            type="number"
            domain={[1, "dataMax"]}
            allowDecimals={false}
            tickCount={narrow ? 6 : undefined}
            tickLine={false}
            axisLine={{ stroke: theme.axis }}
            tick={{ fill: theme.inkMuted, fontSize: 11 }}
          />
          <YAxis
            domain={domain ? [domain.lo, domain.hi] : ["auto", "auto"]}
            ticks={domain ? wholeSecondTicks(domain.lo, domain.hi) : undefined}
            tickFormatter={(v: number) => fmtLapTime(v, 0)}
            tickLine={false}
            axisLine={false}
            tick={{ fill: theme.inkMuted, fontSize: 11 }}
            width={narrow ? 38 : 44}
          />
          <Tooltip
            content={renderTooltip}
            // Off-scale laps are null in the data; their times still show.
            filterNull={false}
            cursor={{ stroke: theme.axis, strokeWidth: 1 }}
          />
          <Line
            dataKey="a"
            stroke={theme.driver1}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            connectNulls={false}
            dot={loneDot("a", theme.driver1)}
            activeDot={{ r: 4, stroke: theme.surface, strokeWidth: 2 }}
            label={narrow ? undefined : endLabel("a", pair?.[0].acronym ?? "")}
            {...drawIn}
          />
          <Line
            dataKey="b"
            stroke={theme.driver2}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            connectNulls={false}
            dot={loneDot("b", theme.driver2)}
            activeDot={{ r: 4, stroke: theme.surface, strokeWidth: 2 }}
            label={narrow ? undefined : endLabel("b", pair?.[1].acronym ?? "")}
            {...drawIn}
          />
          {stopMarks("a", theme.driver1)}
          {stopMarks("b", theme.driver2)}
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
