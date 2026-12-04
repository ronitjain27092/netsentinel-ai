
"use client";

import { BrainCircuit, Loader2 } from "lucide-react";

interface Props {
  processed: number;
  total: number;
  running: boolean;
}

export default function AnalysisProgress({
  processed,
  total,
  running,
}: Props) {
  const progress = total
    ? Math.round((processed / total) * 100)
    : 0;

  return (
    <div className="rounded-xl border border-cyan-500/20 bg-[#0f172a] p-6">
      <div className="flex items-center gap-4">
        <div className="rounded-lg bg-cyan-500/10 p-3 text-cyan-400">
          {running ? (
            <Loader2 size={24} className="animate-spin" />
          ) : (
            <BrainCircuit size={24} />
          )}
        </div>

        <div className="flex-1">
          <h2 className="font-semibold text-white">
            {running
              ? "AI Analysis in Progress"
              : processed === total && total > 0
                ? "Analysis Completed"
                : "Analysis Stopped"}
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            {processed.toLocaleString()} of{" "}
            {total.toLocaleString()} records processed
          </p>
        </div>

        <span className="text-2xl font-bold text-cyan-400">
          {progress}%
        </span>
      </div>

      <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-cyan-600 to-cyan-400 transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
