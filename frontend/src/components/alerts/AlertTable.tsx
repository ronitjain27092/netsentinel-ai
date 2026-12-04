
"use client";

import { Eye, ShieldAlert } from "lucide-react";
import type { ThreatRecord } from "@/types/network";
import { severityColor } from "@/lib/utils";

interface Props {
  alerts: ThreatRecord[];
  onSelect: (alert: ThreatRecord) => void;
}

export default function AlertTable({
  alerts,
  onSelect,
}: Props) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0f172a]">
      <div className="border-b border-slate-800 p-5">
        <h2 className="font-semibold text-white">
          Detected Threats
        </h2>

        <p className="mt-1 text-xs text-slate-500">
          {alerts.length} matching alerts
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-950/40 text-xs text-slate-400">
            <tr>
              {[
                "Timestamp",
                "Threat",
                "Confidence",
                "Severity",
                "Risk Score",
                "Anomaly",
                "Action",
              ].map((heading) => (
                <th
                  key={heading}
                  className="whitespace-nowrap px-5 py-4 font-medium"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {alerts.map((alert) => (
              <tr
                key={alert.id}
                className="border-t border-slate-800 hover:bg-slate-800/40"
              >
                <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-400">
                  {new Date(alert.timestamp).toLocaleString()}
                </td>

                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    <ShieldAlert
                      size={16}
                      className="text-red-400"
                    />

                    <span className="font-medium text-white">
                      {alert.prediction}
                    </span>
                  </div>
                </td>

                <td className="px-5 py-4 text-slate-300">
                  {(alert.confidence * 100).toFixed(2)}%
                </td>

                <td className={`px-5 py-4 capitalize ${severityColor(alert.severity)}`}>
                  {alert.severity}
                </td>

                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-red-400"
                        style={{ width: `${alert.risk_score}%` }}
                      />
                    </div>

                    <span className="font-mono text-slate-300">
                      {alert.risk_score.toFixed(1)}
                    </span>
                  </div>
                </td>

                <td className="px-5 py-4">
                  <span className={
                    alert.is_anomaly
                      ? "text-amber-400"
                      : "text-slate-500"
                  }>
                    {alert.is_anomaly ? "Detected" : "No"}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <button
                    onClick={() => onSelect(alert)}
                    className="flex items-center gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-400 hover:bg-cyan-500/20"
                  >
                    <Eye size={15} />
                    Investigate
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {alerts.length === 0 && (
          <div className="py-16 text-center text-sm text-slate-500">
            No matching alerts found.
          </div>
        )}
      </div>
    </div>
  );
}
