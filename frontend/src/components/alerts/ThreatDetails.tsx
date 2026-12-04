
"use client";

import { useEffect } from "react";
import { X, ShieldAlert, BrainCircuit } from "lucide-react";
import type { ThreatRecord } from "@/types/network";
import { severityColor } from "@/lib/utils";

type DetailedThreat = ThreatRecord & {
  top_feature_deviations?: {
    feature: string;
    value: number;
    standardized_deviation: number;
  }[];
};

interface Props {
  alert: DetailedThreat;
  onClose: () => void;
}

export default function ThreatDetails({
  alert,
  onClose,
}: Props) {
  const probabilities = Object.entries(
    alert.probabilities ?? {}
  ).sort((a, b) => b[1] - a[1]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handler);

    return () =>
      window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Threat investigation details"
        onClick={(e) => e.stopPropagation()}
        className="h-full w-full max-w-2xl overflow-y-auto border-l border-slate-800 bg-[#0b1220] p-7"
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3">
              <ShieldAlert className="text-red-400" />

              <h2 className="text-xl font-bold text-white">
                Threat Investigation
              </h2>
            </div>

            <p className="mt-2 break-all font-mono text-xs text-slate-500">
              {alert.id}
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close investigation"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800"
          >
            <X size={22} />
          </button>
        </div>

        <div className="mt-7 rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-xs text-slate-500">
            Predicted Classification
          </p>

          <h3 className="mt-2 text-2xl font-bold text-white">
            {alert.prediction}
          </h3>

          <p className={`mt-2 capitalize ${severityColor(alert.severity)}`}>
            {alert.severity} severity
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4">
          {[
            {
              name: "Model Confidence",
              value: `${(alert.confidence * 100).toFixed(2)}%`,
            },
            {
              name: "Risk Score",
              value: `${alert.risk_score.toFixed(1)}/100`,
            },
            {
              name: "Anomaly Score",
              value: alert.anomaly_score.toFixed(4),
            },
            {
              name: "Inference Time",
              value: `${alert.inference_ms.toFixed(3)} ms`,
            },
            {
              name: "Detection Model",
              value: alert.model,
            },
            {
              name: "Actual Dataset Label",
              value: alert.actual_label ?? "Unavailable",
            },
          ].map((item) => (
            <div
              key={item.name}
              className="rounded-xl border border-slate-800 bg-slate-900 p-4"
            >
              <p className="text-xs text-slate-500">
                {item.name}
              </p>

              <p className="mt-2 break-words text-lg font-semibold text-cyan-400">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-7 rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center gap-2">
            <BrainCircuit className="text-purple-400" size={20} />

            <h3 className="font-semibold text-white">
              Classification Probabilities
            </h3>
          </div>

          <div className="mt-5 space-y-4">
            {probabilities.map(([label, probability]) => (
              <div key={label}>
                <div className="mb-2 flex justify-between gap-3 text-xs">
                  <span className="text-slate-300">
                    {label}
                  </span>

                  <span className="text-cyan-400">
                    {(probability * 100).toFixed(3)}%
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-cyan-400"
                    style={{ width: `${probability * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-7 rounded-xl border border-slate-800 bg-slate-900 p-5">
          <h3 className="font-semibold text-white">
            Top Feature Deviations
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Features with the largest standardized deviations.
            These are descriptive indicators, not causal model explanations.
          </p>

          <div className="mt-5 space-y-3">
            {(alert.top_feature_deviations ?? []).map(
              (feature) => (
                <div
                  key={feature.feature}
                  className="rounded-lg bg-slate-950 p-4"
                >
                  <div className="flex justify-between gap-3">
                    <span className="text-sm text-slate-300">
                      {feature.feature}
                    </span>

                    <span className="font-mono text-sm text-amber-400">
                      {feature.standardized_deviation.toFixed(3)} σ
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    Observed value: {feature.value.toLocaleString()}
                  </p>
                </div>
              )
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
