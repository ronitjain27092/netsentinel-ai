
"use client";

import {
  Activity,
  ShieldCheck,
  ShieldAlert,
  TriangleAlert,
  Siren,
  Gauge,
} from "lucide-react";

import MetricCard from "@/components/dashboard/MetricCard";
import ThreatDistribution from "@/components/charts/ThreatDistribution";

import type {
  AnalysisSummaryData,
} from "@/types/analysis";

interface Props {
  summary: AnalysisSummaryData;
}

export default function AnalysisSummary({
  summary,
}: Props) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          title="Analyzed Records"
          value={summary.total}
          description="Successfully processed records"
          icon={Activity}
          color="#22d3ee"
        />

        <MetricCard
          title="Benign Traffic"
          value={summary.benign}
          description="Predicted benign records"
          icon={ShieldCheck}
          color="#4ade80"
        />

        <MetricCard
          title="Malicious Traffic"
          value={summary.malicious}
          description="Predicted attack records"
          icon={ShieldAlert}
          color="#f87171"
        />

        <MetricCard
          title="Anomalies"
          value={summary.anomalies}
          description="Isolation Forest detections"
          icon={TriangleAlert}
          color="#fbbf24"
        />

        <MetricCard
          title="Critical Threats"
          value={summary.critical}
          description="Critical severity predictions"
          icon={Siren}
          color="#fb7185"
        />

        <MetricCard
          title="Average Risk"
          value={summary.averageRisk.toFixed(2)}
          description="Average heuristic risk score"
          icon={Gauge}
          color="#a78bfa"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <ThreatDistribution
          distribution={summary.distribution}
        />

        <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
          <h2 className="font-semibold text-white">
            Analysis Intelligence
          </h2>

          <div className="mt-6 space-y-6">
            {[
              {
                label: "Malicious Traffic Ratio",
                value: (
                  (summary.malicious /
                    (summary.total || 1)) *
                  100
                ).toFixed(2) + "%",
                color: "text-red-400",
              },
              {
                label: "Average Prediction Confidence",
                value:
                  (summary.averageConfidence * 100).toFixed(2) +
                  "%",
                color: "text-cyan-400",
              },
              {
                label: "Average Inference Time",
                value:
                  summary.averageInference.toFixed(3) + " ms",
                color: "text-purple-400",
              },
              {
                label: "Detected Attack Categories",
                value: Object.keys(summary.distribution)
                  .filter((label) => label !== "BENIGN")
                  .length,
                color: "text-amber-400",
              },
            ].map((metric) => (
              <div
                key={metric.label}
                className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4"
              >
                <span className="text-sm text-slate-400">
                  {metric.label}
                </span>

                <span className={`font-bold ${metric.color}`}>
                  {metric.value}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-5 text-xs text-slate-500">
            Prediction confidence is not a verified measure of
            accuracy on uploaded data.
          </p>
        </div>
      </div>
    </div>
  );
}
