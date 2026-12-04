
import Link from "next/link";

import { ShieldCheck, Code2 } from "lucide-react";

import { IS_PUBLIC_DEMO } from "@/lib/config";

import LocalAnalysis from "./LocalAnalysis";

export default function AnalysisPage() {
  if (!IS_PUBLIC_DEMO) {
    return <LocalAnalysis />;
  }

  return (
    <div className="space-y-7 p-6">

      <div>
        <p className="mb-2 text-xs font-semibold tracking-widest text-cyan-400">
          AI ANALYSIS
        </p>

        <h1 className="text-3xl font-bold text-white">
          CSV Traffic Analyzer
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          Batch network traffic classification and anomaly detection.
        </p>
      </div>

      <div className="rounded-xl border border-cyan-500/20 bg-[#0f172a] p-10">

        <ShieldCheck className="mb-5 h-12 w-12 text-cyan-400" />

        <h2 className="text-xl font-semibold text-white">
          Available in Local Mode
        </h2>

        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
          Custom CSV uploads are disabled in the public demonstration
          to protect user data and shared server resources.
          Run NetSentinel AI locally to access the complete analysis engine.
        </p>

        <div className="mt-6 space-y-3 text-sm text-slate-300">
          {[
            "Analyze up to 10,000 network traffic records",
            "Validate CSV files up to 20 MB",
            "Classify network threats using XGBoost",
            "Detect anomalies using Isolation Forest",
            "Filter and export detailed analysis results",
          ].map((feature) => (
            <div key={feature} className="flex items-center gap-3">
              <span className="text-cyan-400">✓</span>
              {feature}
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">

          <Link
            href="/"
            className="rounded-lg bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
          >
            Explore Traffic Simulation
          </Link>

          <a
            href="https://github.com/ronitjain27092/netsentinel-ai"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-lg border border-slate-700 px-5 py-3 text-sm text-slate-300 hover:border-cyan-400"
          >
            <Code2 size={16} />
            Run Locally
          </a>

        </div>
      </div>
    </div>
  );
}
