
"use client";

import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import {
  modelName,
  type SupervisedModel,
} from "@/types/models";

interface Props {
  models: SupervisedModel[];
}

const tooltipStyle = {
  backgroundColor: "#0f172a",
  border: "1px solid #334155",
  borderRadius: "10px",
  color: "#e2e8f0",
};

export default function ModelComparison({ models }: Props) {
  const data = models.map((model) => ({
    name: modelName(model.model),
    accuracy: Number((model.accuracy * 100).toFixed(2)),
    precision: Number((model.precision_macro * 100).toFixed(2)),
    recall: Number((model.recall_macro * 100).toFixed(2)),
    f1: Number((model.f1_macro * 100).toFixed(2)),
    auc: Number((model.roc_auc_macro * 100).toFixed(2)),
    training: model.training_time_seconds,
    inference: model.inference_ms_per_record * 1000,
  }));

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
        <h2 className="font-semibold text-white">
          Classification Performance
        </h2>

        <p className="mt-1 text-xs text-slate-500">
          Supervised model evaluation metrics
        </p>

        <div className="mt-6 h-[360px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid
                stroke="#1e293b"
                strokeDasharray="3 3"
              />

              <XAxis
                dataKey="name"
                stroke="#94a3b8"
                fontSize={12}
              />

              <YAxis
                domain={[0, 100]}
                stroke="#64748b"
                fontSize={11}
                tickFormatter={(value) => `${value}%`}
              />

              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ fill: "#1e293b" }}
              />

              <Legend />

              <Bar
                dataKey="accuracy"
                name="Accuracy"
                fill="#22d3ee"
                radius={[4, 4, 0, 0]}
              />

              <Bar
                dataKey="precision"
                name="Macro Precision"
                fill="#a78bfa"
                radius={[4, 4, 0, 0]}
              />

              <Bar
                dataKey="recall"
                name="Macro Recall"
                fill="#4ade80"
                radius={[4, 4, 0, 0]}
              />

              <Bar
                dataKey="f1"
                name="Macro F1"
                fill="#fbbf24"
                radius={[4, 4, 0, 0]}
              />

              <Bar
                dataKey="auc"
                name="ROC-AUC"
                fill="#fb7185"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
          <h2 className="font-semibold text-white">
            Training Time
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Seconds — lower is better
          </p>

          <div className="mt-6 h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid
                  stroke="#1e293b"
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  fontSize={10}
                />

                <YAxis stroke="#64748b" fontSize={11} />

                <Tooltip
                  contentStyle={tooltipStyle}
                  cursor={{ fill: "#1e293b" }}
                />

                <Bar
                  dataKey="training"
                  name="Training (seconds)"
                  fill="#a78bfa"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
          <h2 className="font-semibold text-white">
            Inference Performance
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Microseconds per record — lower is better
          </p>

          <div className="mt-6 h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid
                  stroke="#1e293b"
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  fontSize={10}
                />

                <YAxis stroke="#64748b" fontSize={11} />

                <Tooltip
                  contentStyle={tooltipStyle}
                  cursor={{ fill: "#1e293b" }}
                />

                <Bar
                  dataKey="inference"
                  name="Inference (µs)"
                  fill="#22d3ee"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
