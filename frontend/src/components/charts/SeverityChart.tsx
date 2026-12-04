
"use client";

const SEVERITIES = [
  { name: "critical", color: "#ef4444" },
  { name: "high", color: "#fb923c" },
  { name: "medium", color: "#facc15" },
  { name: "low", color: "#60a5fa" },
  { name: "normal", color: "#34d399" },
];

export default function SeverityChart({
  distribution,
}: {
  distribution: Record<string, number>;
}) {
  const normalized = Object.fromEntries(
    Object.entries(distribution ?? {}).map(
      ([key, value]) => [key.toLowerCase(), value]
    )
  );

  const total = Object.values(normalized).reduce(
    (sum, value) => sum + value,
    0
  );

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
      <h2 className="text-lg font-semibold text-white">
        Severity Breakdown
      </h2>

      <p className="mt-1 text-xs text-slate-500">
        Risk classification across processed traffic
      </p>

      <div className="mt-8 space-y-6">
        {SEVERITIES.map(({ name, color }) => {
          const count = normalized[name] ?? 0;
          const percentage = total ? (count / total) * 100 : 0;

          return (
            <div key={name}>
              <div className="mb-2 flex justify-between text-sm">
                <span className="capitalize text-slate-300">
                  {name}
                </span>

                <span style={{ color }}>
                  {count} · {percentage.toFixed(1)}%
                </span>
              </div>

              <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${percentage}%`,
                    background: color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
