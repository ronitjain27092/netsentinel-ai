
"use client";

import { BrainCircuit, Trophy } from "lucide-react";

import {
  modelName,
  modelColor,
  type SupervisedModel,
} from "@/types/models";

interface Props {
  model: SupervisedModel;
  best: boolean;
}

export default function ModelCard({ model, best }: Props) {
  const color = modelColor(model.model);

  const metrics = [
    { label: "Accuracy", value: model.accuracy },
    { label: "Macro Precision", value: model.precision_macro },
    { label: "Macro Recall", value: model.recall_macro },
    { label: "Macro F1", value: model.f1_macro },
    { label: "Weighted F1", value: model.f1_weighted },
    { label: "ROC-AUC", value: model.roc_auc_macro },
  ];

  return (
    <div
      className="rounded-xl border bg-[#0f172a] p-5"
      style={{ borderColor: best ? color : "#1e293b" }}
    >
      <div className="flex items-center justify-between">
        <div
          className="rounded-lg p-3"
          style={{ backgroundColor: `${color}15`, color }}
        >
          <BrainCircuit size={24} />
        </div>

        {best && (
          <span className="flex items-center gap-1 rounded-full bg-cyan-500/10 px-3 py-1 text-xs text-cyan-400">
            <Trophy size={13} />
            Selected Model
          </span>
        )}
      </div>

      <h2 className="mt-5 text-xl font-bold text-white">
        {modelName(model.model)}
      </h2>

      <p className="mt-1 text-xs text-slate-500">
        Supervised classification
      </p>

      <div className="mt-6 space-y-4">
        {metrics.map((metric) => (
          <div key={metric.label}>
            <div className="mb-2 flex justify-between text-xs">
              <span className="text-slate-400">
                {metric.label}
              </span>

              <span style={{ color }}>
                {(metric.value * 100).toFixed(2)}%
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${metric.value * 100}%`,
                  backgroundColor: color,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-800 pt-5">
        <div>
          <p className="text-xs text-slate-500">
            Training Time
          </p>

          <p className="mt-2 font-semibold text-white">
            {model.training_time_seconds.toFixed(3)} s
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">
            Inference / Record
          </p>

          <p className="mt-2 font-semibold text-white">
            {model.inference_ms_per_record.toFixed(6)} ms
          </p>
        </div>
      </div>
    </div>
  );
}
