
"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  BrainCircuit,
  Database,
  Layers,
  Target,
  RefreshCw,
  Trophy,
  Info,
} from "lucide-react";

import MetricCard from "@/components/dashboard/MetricCard";
import ModelCard from "@/components/models/ModelCard";
import ModelComparison from "@/components/models/ModelComparison";
import PerformanceTable from "@/components/models/PerformanceTable";
import AnomalyModel from "@/components/models/AnomalyModel";

import {
  modelName,
  type ModelsResponse,
} from "@/types/models";

import { networkAPI } from "@/services/api";

export default function ModelsPage() {
  const [data, setData] =
    useState<ModelsResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);

    try {
      const result: ModelsResponse =
        await networkAPI.models();

      setData(result);
      setError("");
    } catch {
      setError("Unable to retrieve model performance data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialRefresh = setTimeout(() => { void refresh(); }, 0); return () => clearTimeout(initialRefresh);
  }, [refresh]);

  const bestModel = data?.supervised_models.find(
    (model) => model.model === data.best_model
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold tracking-widest text-purple-400">
            MACHINE LEARNING INTELLIGENCE
          </p>

          <h1 className="text-3xl font-bold text-white">
            AI Model Performance
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Training results, comparative evaluation and
            anomaly detection performance.
          </p>
        </div>

        <button
          onClick={refresh}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-3 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />

          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {loading && !data && (
        <div className="py-20 text-center text-slate-500">
          Loading model performance...
        </div>
      )}

      {data && (
        <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Training Records"
              value={data.training_records.toLocaleString()}
              description="Processed training samples"
              icon={Database}
              color="#22d3ee"
            />

            <MetricCard
              title="Testing Records"
              value={data.testing_records.toLocaleString()}
              description="Sampled evaluation records"
              icon={Target}
              color="#4ade80"
            />

            <MetricCard
              title="Input Features"
              value={data.features}
              description="Preprocessed network features"
              icon={Layers}
              color="#a78bfa"
            />

            <MetricCard
              title="Traffic Classes"
              value={data.classes.length}
              description="Benign and attack categories"
              icon={BrainCircuit}
              color="#fbbf24"
            />
          </div>

          <div className="rounded-xl border border-cyan-500/20 bg-gradient-to-r from-cyan-500/10 to-slate-900 p-6">
            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-cyan-500/10 p-4 text-cyan-400">
                <Trophy size={30} />
              </div>

              <div>
                <p className="text-xs font-semibold tracking-wider text-cyan-400">
                  SELECTED PRIMARY CLASSIFIER
                </p>

                <h2 className="mt-2 text-3xl font-bold text-white">
                  {modelName(data.best_model)}
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                  Selected using macro F1 score.
                </p>
              </div>
            </div>

            {bestModel && (
              <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4">
                {[
                  {
                    label: "Accuracy",
                    value: bestModel.accuracy,
                  },
                  {
                    label: "Macro F1",
                    value: bestModel.f1_macro,
                  },
                  {
                    label: "Macro Recall",
                    value: bestModel.recall_macro,
                  },
                  {
                    label: "ROC-AUC",
                    value: bestModel.roc_auc_macro,
                  },
                ].map((metric) => (
                  <div key={metric.label}>
                    <p className="text-xs text-slate-500">
                      {metric.label}
                    </p>

                    <p className="mt-2 text-2xl font-bold text-cyan-400">
                      {(metric.value * 100).toFixed(2)}%
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="mb-5 text-lg font-semibold text-white">
              Supervised Classification Models
            </h2>

            <div className="grid gap-5 xl:grid-cols-3">
              {data.supervised_models.map((model) => (
                <ModelCard
                  key={model.model}
                  model={model}
                  best={model.model === data.best_model}
                />
              ))}
            </div>
          </div>

          <ModelComparison
            models={data.supervised_models}
          />

          <PerformanceTable
            models={data.supervised_models}
            bestModel={data.best_model}
          />

          <AnomalyModel
            model={data.anomaly_detection}
          />

          <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
            <h2 className="font-semibold text-white">
              Supported Traffic Classes
            </h2>

            <p className="mt-2 text-xs text-slate-500">
              Classification categories from the training dataset.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              {data.classes.map((label) => {
                const displayLabel = label.startsWith("Web Attack")
                  ? label.replace(
                      /^Web Attack.*?(Brute Force|Sql Injection|XSS)$/,
                      "Web Attack - $1"
                    )
                  : label;

                return (
                  <span
                    key={label}
                    className={`rounded-lg border px-3 py-2 text-xs ${
                      label === "BENIGN"
                        ? "border-green-500/20 bg-green-500/10 text-green-400"
                        : "border-red-500/20 bg-red-500/10 text-red-400"
                    }`}
                  >
                    {displayLabel}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-slate-700 bg-slate-900 p-5">
            <Info
              size={20}
              className="shrink-0 text-cyan-400"
            />

            <div className="space-y-2 text-xs leading-relaxed text-slate-400">
              <p className="font-semibold text-white">
                Evaluation Limitations
              </p>

              <p>
                These metrics were obtained from a sampled,
                stratified evaluation split of CIC-IDS2017.
                The same split was used for model selection.
              </p>

              <p>
                Results do not establish equivalent performance
                on unseen networks, future attacks or production
                traffic. Independent evaluation is required.
              </p>

              <p>
                Reported inference timings are model benchmark
                measurements and do not represent full API
                request latency.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
