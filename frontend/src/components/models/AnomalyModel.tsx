
"use client";

import { Activity, Info } from "lucide-react";

import type {
  AnomalyDetectionModel,
} from "@/types/models";

interface Props {
  model: AnomalyDetectionModel;
}

export default function AnomalyModel({ model }: Props) {
  const metrics = [
    { label: "Accuracy", value: model.accuracy },
    { label: "Precision", value: model.precision },
    { label: "Recall", value: model.recall },
    { label: "F1 Score", value: model.f1 },
    { label: "ROC-AUC", value: model.roc_auc },
  ];

  return (
    <div className="rounded-xl border border-amber-500/20 bg-[#0f172a] p-6">
      <div className="flex items-center gap-4">
        <div className="rounded-xl bg-amber-500/10 p-3 text-amber-400">
          <Activity size={26} />
        </div>

        <div>
          <h2 className="text-xl font-bold text-white">
            Isolation Forest
          </h2>

          <p className="mt-1 text-xs text-amber-400">
            Unsupervised Anomaly Detection
          </p>
        </div>
      </div>

      <div className="mt-7 grid gap-4 md:grid-cols-3 xl:grid-cols-5">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-slate-800 bg-slate-950 p-4"
          >
            <p className="text-xs text-slate-500">
              {metric.label}
            </p>

            <p className="mt-3 text-2xl font-bold text-amber-400">
              {(metric.value * 100).toFixed(2)}%
            </p>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-amber-400"
                style={{
                  width: `${metric.value * 100}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <p className="mt-5 text-sm text-slate-400">
        Training time:{" "}
        <span className="font-semibold text-white">
          {model.training_time_seconds.toFixed(3)} seconds
        </span>
      </p>

      <div className="mt-6 flex items-start gap-3 rounded-lg border border-amber-500/10 bg-amber-500/5 p-4">
        <Info
          size={20}
          className="shrink-0 text-amber-400"
        />

        <div className="space-y-2 text-xs leading-relaxed text-slate-400">
          <p>
            Isolation Forest was trained on benign traffic
            and evaluated as a binary anomaly detector.
          </p>

          <p>
            Its high precision indicates relatively few
            false positives among flagged records on this
            evaluation split. However, its lower recall
            indicates that many malicious records were missed.
          </p>

          <p>
            It is therefore used as a supplementary anomaly
            signal rather than the primary classifier.
          </p>

          <p>
            Binary anomaly detection metrics are not directly
            comparable to multiclass macro-averaged metrics.
          </p>
        </div>
      </div>
    </div>
  );
}
