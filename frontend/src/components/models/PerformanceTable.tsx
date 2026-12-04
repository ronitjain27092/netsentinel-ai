
"use client";

import {
  modelName,
  type SupervisedModel,
} from "@/types/models";

interface Props {
  models: SupervisedModel[];
  bestModel: string;
}

export default function PerformanceTable({
  models,
  bestModel,
}: Props) {
  const metrics: {
    label: string;
    key: keyof SupervisedModel;
    percentage: boolean;
    lowerBetter?: boolean;
  }[] = [
    { label: "Accuracy", key: "accuracy", percentage: true },
    { label: "Macro Precision", key: "precision_macro", percentage: true },
    { label: "Macro Recall", key: "recall_macro", percentage: true },
    { label: "Macro F1", key: "f1_macro", percentage: true },
    { label: "Weighted F1", key: "f1_weighted", percentage: true },
    { label: "ROC-AUC", key: "roc_auc_macro", percentage: true },
    {
      label: "Training Time (s)",
      key: "training_time_seconds",
      percentage: false,
      lowerBetter: true,
    },
    {
      label: "Inference (ms/record)",
      key: "inference_ms_per_record",
      percentage: false,
      lowerBetter: true,
    },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0f172a]">
      <div className="border-b border-slate-800 p-6">
        <h2 className="font-semibold text-white">
          Detailed Performance Comparison
        </h2>

        <p className="mt-1 text-xs text-slate-500">
          Best value for each metric is highlighted in green.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-950/50">
            <tr>
              <th className="px-5 py-4 text-slate-400">
                Evaluation Metric
              </th>

              {models.map((model) => (
                <th
                  key={model.model}
                  className={`whitespace-nowrap px-5 py-4 ${
                    model.model === bestModel
                      ? "text-cyan-400"
                      : "text-slate-300"
                  }`}
                >
                  {modelName(model.model)}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {metrics.map((metric) => {
              const values = models.map(
                (model) => Number(model[metric.key])
              );

              const best = metric.lowerBetter
                ? Math.min(...values)
                : Math.max(...values);

              return (
                <tr
                  key={metric.key}
                  className="border-t border-slate-800 hover:bg-slate-800/30"
                >
                  <td className="px-5 py-4 text-slate-300">
                    {metric.label}
                  </td>

                  {models.map((model) => {
                    const value = Number(model[metric.key]);

                    return (
                      <td
                        key={model.model}
                        className={`px-5 py-4 font-mono ${
                          value === best
                            ? "font-semibold text-green-400"
                            : "text-slate-400"
                        }`}
                      >
                        {metric.percentage
                          ? `${(value * 100).toFixed(2)}%`
                          : value.toFixed(
                              metric.key === "inference_ms_per_record"
                                ? 6
                                : 3
                            )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
