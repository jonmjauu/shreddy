"use client";

import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Point = { day: string; value: number; avg: number };

const short = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

/** Daily weigh-ins as dots, the 7-day average as the line that matters. */
export function WeightChart({
  data,
  targetKg,
}: {
  data: Point[];
  targetKg?: number | null;
}) {
  if (data.length < 2)
    return (
      <p className="text-sm text-muted-foreground">
        Log at least two weigh-ins to see a trend.
      </p>
    );
  const values = data
    .flatMap((d) => [d.value, d.avg])
    .concat(targetKg ? [targetKg] : []);
  const lo = Math.floor(Math.min(...values) - 0.5);
  const hi = Math.ceil(Math.max(...values) + 0.5);
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <ComposedChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: -16 }}
        >
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="day"
            tickFormatter={short}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            tickLine={false}
            axisLine={false}
            minTickGap={24}
          />
          <YAxis
            domain={[lo, hi]}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            tickLine={false}
            axisLine={false}
            unit=" kg"
            width={64}
          />
          <Tooltip
            labelFormatter={(d) => short(String(d))}
            formatter={(v, name) => [
              `${Number(v).toFixed(1)} kg`,
              name === "avg" ? "7-day average" : "Weigh-in",
            ]}
            contentStyle={{
              background: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
          />
          <Line
            dataKey="value"
            stroke="none"
            dot={{
              r: 3,
              fill: "var(--muted-foreground)",
              fillOpacity: 0.5,
              strokeWidth: 0,
            }}
            activeDot={{ r: 4 }}
            isAnimationActive={false}
          />
          <Line
            dataKey="avg"
            stroke="var(--brand)"
            strokeWidth={2.5}
            dot={false}
            isAnimationActive={false}
            type="monotone"
          />
          {targetKg ? (
            <ReferenceLine
              y={targetKg}
              stroke="var(--brand)"
              strokeDasharray="4 4"
              label={{
                value: `goal ${targetKg} kg`,
                position: "insideBottomRight",
                fontSize: 11,
                fill: "var(--muted-foreground)",
              }}
            />
          ) : null}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
