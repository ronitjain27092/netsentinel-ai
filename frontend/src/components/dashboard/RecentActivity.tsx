
"use client";

import type { ThreatRecord } from "@/types/network";
import { severityColor } from "@/lib/utils";

export default function RecentActivity({
  records,
}: {
  records: ThreatRecord[];
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
      <h2 className="text-lg font-semibold text-white">
        Recent Network Activity
      </h2>

      <p className="mt-1 text-xs text-slate-500">
        Latest AI predictions and risk assessments
      </p>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800 text-xs text-slate-500">
              {[
                "Time",
                "Prediction",
                "Confidence",
                "Risk Score",
                "Severity",
                "Inference",
              ].map((heading) => (
                <th key={heading} className="px-3 py-4 font-medium">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {records.slice(0, 10).map((record) => (
              <tr
                key={record.id}
                className="border-b border-slate-800/60 hover:bg-slate-800/30"
              >
                <td className="whitespace-nowrap px-3 py-4 text-slate-400">
                  {new Date(record.timestamp).toLocaleTimeString()}
                </td>

                <td className={`px-3 py-4 font-medium ${
                  record.is_malicious
                    ? "text-red-400"
                    : "text-emerald-400"
                }`}>
                  {record.prediction}
                </td>

                <td className="px-3 py-4 text-slate-300">
                  {(record.confidence * 100).toFixed(1)}%
                </td>

                <td className="px-3 py-4 font-mono text-slate-300">
                  {record.risk_score.toFixed(1)}
                </td>

                <td className={`px-3 py-4 capitalize ${severityColor(record.severity)}`}>
                  {record.severity}
                </td>

                <td className="px-3 py-4 text-slate-400">
                  {record.inference_ms.toFixed(3)} ms
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {records.length === 0 && (
          <div className="py-12 text-center text-sm text-slate-500">
            No activity recorded. Start a traffic simulation.
          </div>
        )}
      </div>
    </div>
  );
}
