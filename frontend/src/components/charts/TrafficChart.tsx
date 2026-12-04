
"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

import type { TrafficPoint } from "@/types/network";

export default function TrafficChart({
  data,
}: {
  data: TrafficPoint[];
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
      <h2 className="text-lg font-semibold text-white">
        Network Traffic Monitoring
      </h2>

      <p className="mt-1 text-xs text-slate-500">
        Cumulative simulated traffic activity
      </p>

      <div className="mt-6 h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="totalGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
              </linearGradient>

              <linearGradient id="maliciousGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f87171" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="#1e293b"
              strokeDasharray="4 4"
              vertical={false}
            />

            <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
            <YAxis stroke="#64748b" fontSize={11} />

            <Tooltip
              contentStyle={{
                background: "#0b1220",
                border: "1px solid #334155",
                borderRadius: "8px",
                color: "#e2e8f0",
              }}
            />

            <Legend />

            <Area
              type="monotone"
              dataKey="total"
              name="Total Traffic"
              stroke="#22d3ee"
              strokeWidth={2}
              fill="url(#totalGradient)"
              isAnimationActive={false}
            />

            <Area
              type="monotone"
              dataKey="malicious"
              name="Malicious Traffic"
              stroke="#f87171"
              strokeWidth={2}
              fill="url(#maliciousGradient)"
              isAnimationActive={false}
            />

            <Area
              type="monotone"
              dataKey="benign"
              name="Benign Traffic"
              stroke="#34d399"
              strokeWidth={2}
              fill="transparent"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
