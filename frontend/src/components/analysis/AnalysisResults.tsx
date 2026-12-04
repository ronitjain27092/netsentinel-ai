
"use client";

import { useMemo, useState } from "react";

import {
  Download,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { severityColor } from "@/lib/utils";
import { exportAnalysis } from "@/lib/csv";

import type { AnalysisRecord } from "@/types/analysis";

interface Props {
  records: AnalysisRecord[];
}

const PAGE_SIZE = 20;

export default function AnalysisResults({
  records,
}: Props) {
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("all");
  const [page, setPage] = useState(1);

  const filtered = useMemo(
    () =>
      records.filter((record) => {
        const query = search.toLowerCase();

        const matchesSearch =
          record.prediction.toLowerCase().includes(query) ||
          String(record.rowNumber).includes(query);

        const matchesSeverity =
          severity === "all" ||
          record.severity.toLowerCase() === severity;

        return matchesSearch && matchesSeverity;
      }),
    [records, search, severity]
  );

  const pages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, pages);

  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0f172a]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-6">
        <div>
          <h2 className="font-semibold text-white">
            Detailed Analysis Results
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            {filtered.length.toLocaleString()} matching records
          </p>
        </div>

        <button
          disabled={filtered.length === 0}
          onClick={() => exportAnalysis(filtered)}
          className="flex items-center gap-2 rounded-lg border border-cyan-500/30 px-4 py-2 text-sm text-cyan-400 disabled:opacity-50"
        >
          <Download size={16} />
          Export Filtered CSV
        </button>
      </div>

      <div className="flex flex-wrap gap-4 p-5">
        <div className="flex flex-1 items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3">
          <Search size={16} className="text-slate-500" />

          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search prediction or record number..."
            className="w-full bg-transparent py-3 text-sm text-white outline-none"
          />
        </div>

        <select
          value={severity}
          onChange={(event) => {
            setSeverity(event.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-300"
        >
          <option value="all">All Severities</option>

          {["critical", "high", "medium", "low", "normal"].map(
            (value) => (
              <option key={value} value={value}>
                {value[0].toUpperCase() + value.slice(1)}
              </option>
            )
          )}
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-left text-sm">
          <thead className="bg-slate-950/50 text-xs text-slate-500">
            <tr>
              {[
                "Record",
                "Prediction",
                "Confidence",
                "Risk Score",
                "Severity",
                "Anomaly",
                "Inference",
              ].map((heading) => (
                <th key={heading} className="px-5 py-4">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {visible.map((record) => (
              <tr
                key={record.rowNumber}
                className="border-t border-slate-800 hover:bg-slate-800/30"
              >
                <td className="px-5 py-4 text-slate-500">
                  #{record.rowNumber}
                </td>

                <td
                  className={`px-5 py-4 font-medium ${
                    record.is_malicious
                      ? "text-red-400"
                      : "text-green-400"
                  }`}
                >
                  {record.prediction.replace(
                    /^Web Attack.*?(Brute Force|Sql Injection|XSS)$/,
                    "Web Attack - $1"
                  )}
                </td>

                <td className="px-5 py-4 text-slate-300">
                  {(record.confidence * 100).toFixed(2)}%
                </td>

                <td className="px-5 py-4 text-slate-300">
                  {record.risk_score.toFixed(2)}
                </td>

                <td
                  className={`px-5 py-4 capitalize ${severityColor(
                    record.severity
                  )}`}
                >
                  {record.severity}
                </td>

                <td className="px-5 py-4">
                  <span
                    className={
                      record.is_anomaly
                        ? "text-amber-400"
                        : "text-slate-500"
                    }
                  >
                    {record.is_anomaly ? "Detected" : "No"}
                  </span>
                </td>

                <td className="px-5 py-4 text-slate-400">
                  {record.inference_ms.toFixed(3)} ms
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {visible.length === 0 && (
          <p className="py-12 text-center text-sm text-slate-500">
            No matching records.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-slate-800 p-5">
        <p className="text-xs text-slate-500">
          Page {currentPage} of {pages}
        </p>

        <div className="flex gap-2">
          <button
            disabled={currentPage <= 1}
            onClick={() => setPage(currentPage - 1)}
            className="rounded-lg border border-slate-700 p-2 text-slate-300 disabled:opacity-30"
          >
            <ChevronLeft size={18} />
          </button>

          <button
            disabled={currentPage >= pages}
            onClick={() => setPage(currentPage + 1)}
            className="rounded-lg border border-slate-700 p-2 text-slate-300 disabled:opacity-30"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
