
"use client";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const COLORS = [
  "#22d3ee",
  "#f87171",
  "#a78bfa",
  "#fbbf24",
  "#34d399",
  "#fb923c",
  "#60a5fa",
  "#f472b6",
];

export default function ThreatDistribution({
  distribution,
}: {
  distribution: Record<string, number>;
}) {
  const data = Object.entries(distribution ?? {})
    .filter(([name, value]) =>
      name.toUpperCase() !== "BENIGN" && value > 0
    )
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
      <h2 className="text-lg font-semibold text-white">
        Attack Distribution
      </h2>

      <p className="mt-1 text-xs text-slate-500">
        AI-classified attack categories
      </p>

      {total === 0 ? (
        <div className="flex h-[300px] items-center justify-center text-sm text-slate-500">
          Simulate traffic to view attack distribution.
        </div>
      ) : (
        <>
          <div className="relative mt-4 h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={2}
                  stroke="none"
                >
                  {data.map((item, index) => (
                    <Cell
                      key={item.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  contentStyle={{
                    background: "#0b1220",
                    border: "1px solid #334155",
                    borderRadius: "8px",
                  }}
                  itemStyle={{ color: "#e2e8f0" }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-white">
                {total.toLocaleString()}
              </span>
              <span className="text-xs text-slate-500">
                Detected threats
              </span>
            </div>
          </div>

          <div className="max-h-48 space-y-3 overflow-y-auto">
            {data.map((item, index) => (
              <div
                key={item.name}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      background: COLORS[index % COLORS.length],
                    }}
                  />
                  <span className="text-slate-300">
                    {item.name}
                  </span>
                </div>

                <span className="text-slate-400">
                  {item.value} ({((item.value / total) * 100).toFixed(1)}%)
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
