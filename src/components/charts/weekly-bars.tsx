"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Row = { week: string; value: number };

const label = (week: string) =>
  new Date(`${week}T12:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

export function WeeklyBars({
  data,
  unit,
  target,
  targetLabel,
}: {
  data: Row[];
  unit: string;
  target?: number | null;
  targetLabel?: string;
}) {
  if (data.every((d) => d.value === 0))
    return <p className="text-sm text-muted-foreground">Nothing logged yet.</p>;
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: -8 }}
        >
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="week"
            tickFormatter={label}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            tickLine={false}
            axisLine={false}
            width={56}
          />
          <Tooltip
            labelFormatter={(w) => `Week of ${label(String(w))}`}
            formatter={(v) => [`${Number(v).toLocaleString()} ${unit}`, ""]}
            contentStyle={{
              background: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            cursor={{ fill: "var(--muted)" }}
          />
          {target ? (
            <ReferenceLine
              y={target}
              stroke="var(--brand)"
              strokeDasharray="4 4"
              label={{
                value: targetLabel,
                position: "insideTopRight",
                fontSize: 11,
                fill: "var(--muted-foreground)",
              }}
            />
          ) : null}
          <Bar
            dataKey="value"
            fill="var(--brand)"
            fillOpacity={0.85}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
