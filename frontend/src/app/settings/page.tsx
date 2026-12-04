"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Settings,
  Server,
  Database,
  BrainCircuit,
  Shield,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Info,
  ExternalLink,
} from "lucide-react";

import { API_URL, APP_CONFIG, IS_PUBLIC_DEMO } from "@/lib/config";

interface HealthData {
  status: string;
  models_loaded: boolean;
  demo_available: boolean;
  timestamp: string;
}

interface DatabaseStats {
  engine: string;
  persistent_storage: boolean;
  database_size_kb: number;
  total_predictions: number;
  source_distribution: Record<string, number>;
  oldest_prediction: string | null;
  latest_prediction: string | null;
}

function Status({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 text-xs font-medium ${
        active ? "text-green-400" : "text-red-400"
      }`}
    >
      {active ? (
        <CheckCircle2 size={15} />
      ) : (
        <XCircle size={15} />
      )}
      {active ? "Operational" : "Unavailable"}
    </span>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 py-4 last:border-0">
      <span className="text-sm text-slate-400">
        {label}
      </span>

      <div className="break-all text-sm font-medium text-slate-200">
        {value}
      </div>
    </div>
  );
}

async function getJSON<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return response.json();
}

export default function SettingsPage() {
  const [health, setHealth] =
    useState<HealthData | null>(null);

  const [database, setDatabase] =
    useState<DatabaseStats | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastChecked, setLastChecked] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    const [healthResult, databaseResult] =
      await Promise.allSettled([
        getJSON<HealthData>("/api/health"),
        getJSON<DatabaseStats>("/api/database/stats"),
      ]);

    setHealth(
      healthResult.status === "fulfilled"
        ? healthResult.value
        : null
    );

    setDatabase(
      databaseResult.status === "fulfilled"
        ? databaseResult.value
        : null
    );

    if (
      healthResult.status === "rejected" ||
      databaseResult.status === "rejected"
    ) {
      setError(
        "Some system information could not be retrieved. Check the backend connection."
      );
    }

    setLastChecked(new Date().toLocaleString());
    setLoading(false);
  }, []);

  useEffect(() => {
    const initialRefresh = setTimeout(() => { void refresh(); }, 0); return () => clearTimeout(initialRefresh);
  }, [refresh]);

  const formatDate = (value?: string | null) =>
    value ? new Date(value).toLocaleString() : "Unavailable";

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold tracking-widest text-cyan-400">
            SYSTEM MANAGEMENT
          </p>

          <h1 className="flex items-center gap-3 text-3xl font-bold text-white">
            <Settings className="text-cyan-400" />
            Settings
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            System configuration, service health and
            application information.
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
          {loading ? "Checking..." : "Refresh System"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
        >
          {error}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
          <h2 className="flex items-center gap-3 font-semibold text-white">
            <Server className="text-cyan-400" />
            Backend Services
          </h2>

          <div className="mt-4">
            <InfoRow
              label="API Connection"
              value={<Status active={health?.status === "healthy"} />}
            />

            <InfoRow
              label="ML Models"
              value={<Status active={!!health?.models_loaded} />}
            />

            <InfoRow
              label="Simulation Dataset"
              value={<Status active={!!health?.demo_available} />}
            />

            <InfoRow
              label="API Base URL"
              value={API_URL}
            />

            <InfoRow
              label="Backend Framework"
              value="FastAPI"
            />

            <InfoRow
              label="Last Checked"
              value={lastChecked || "Checking..."}
            />
          </div>

          <a
            href={`${API_URL}/docs`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-4 py-3 text-xs text-cyan-400"
          >
            Open API Documentation
            <ExternalLink size={14} />
          </a>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
          <h2 className="flex items-center gap-3 font-semibold text-white">
            <Database className="text-green-400" />
            Database Information
          </h2>

          <div className="mt-4">
            <InfoRow
              label="Database Engine"
              value={database?.engine ?? "Unavailable"}
            />

            <InfoRow
              label="Persistent Storage"
              value={
                <Status
                  active={!!database?.persistent_storage}
                />
              }
            />

            <InfoRow
              label="Configured Retention"
              value={APP_CONFIG.database.maxRecords === null ? "Unlimited" : `${APP_CONFIG.database.maxRecords.toLocaleString("en-US")} records (demo default)`}
            />

            <InfoRow
              label="Stored Predictions"
              value={
                database?.total_predictions.toLocaleString()
                ?? "Unavailable"
              }
            />

            <InfoRow
              label="Database Size"
              value={
                database
                  ? `${database.database_size_kb.toFixed(2)} KB`
                  : "Unavailable"
              }
            />

            <InfoRow
              label="Oldest Prediction"
              value={formatDate(database?.oldest_prediction)}
            />

            <InfoRow
              label="Latest Prediction"
              value={formatDate(database?.latest_prediction)}
            />
          </div>

          {database && (
            <div className="mt-5 rounded-lg border border-slate-800 bg-slate-950 p-4">
              <h3 className="mb-3 text-sm font-medium text-white">
                Prediction Sources
              </h3>

              {Object.entries(database.source_distribution)
                .length === 0 && (
                <p className="text-xs text-slate-500">
                  No predictions stored.
                </p>
              )}

              {Object.entries(database.source_distribution)
                .map(([source, count]) => (
                  <InfoRow
                    key={source}
                    label={source}
                    value={count.toLocaleString()}
                  />
                ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
          <h2 className="flex items-center gap-3 font-semibold text-white">
            <BrainCircuit className="text-purple-400" />
            AI Detection Configuration
          </h2>

          <div className="mt-4">
            <InfoRow label="Primary Model" value="XGBoost" />
            <InfoRow
              label="Anomaly Detection"
              value="Isolation Forest"
            />
            <InfoRow label="Input Features" value="70" />
            <InfoRow label="Traffic Classes" value="15" />
            <InfoRow label="Dataset" value="CIC-IDS2017" />
            <InfoRow
              label="Preprocessing"
              value="StandardScaler"
            />
            <InfoRow
              label="Model Selection"
              value="Macro F1 Score"
            />
            <InfoRow
              label="Detection Mode"
              value={IS_PUBLIC_DEMO ? "Dataset Replay" : "Dataset Replay / CSV / API"}
            />
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
          <h2 className="flex items-center gap-3 font-semibold text-white">
            <Shield className="text-yellow-400" />
            Application Configuration
          </h2>

          <div className="mt-4">
            <InfoRow
              label="Application"
              value={APP_CONFIG.name}
            />
            <InfoRow label="Version" value={APP_CONFIG.version} />
            <InfoRow label="Frontend" value="Next.js" />
            <InfoRow label="Language" value="TypeScript / Python" />
            <InfoRow label="Interface" value="Dark Mode" />
            <InfoRow label="Application Mode" value={IS_PUBLIC_DEMO ? "Public Demo" : "Local"} />
            <InfoRow label="Dashboard Refresh" value={`${APP_CONFIG.polling.intervalMs / 1000} seconds`} />
            <InfoRow label="Automatic Monitoring" value={APP_CONFIG.simulation.automaticEnabled ? "Enabled" : "Disabled"} />
            <InfoRow label="Simulation Batch Limit" value={`${APP_CONFIG.simulation.maxBatchSize} records`} />
            <InfoRow label="CSV Analysis" value={APP_CONFIG.analysis.enabled ? "Enabled" : "Disabled"} />
            <InfoRow label="CSV Batch Size" value={APP_CONFIG.analysis.enabled ? `${APP_CONFIG.analysis.batchSize} records` : "Local mode only"} />
            <InfoRow label="Maximum CSV Records" value={APP_CONFIG.analysis.enabled ? APP_CONFIG.analysis.maxRows.toLocaleString("en-US") : "Local mode only"} />
            <InfoRow label="Maximum CSV Size" value={APP_CONFIG.analysis.enabled ? `${APP_CONFIG.analysis.maxFileSizeMB} MB` : "Local mode only"} />
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
        <h2 className="flex items-center gap-3 font-semibold text-white">
          <Info className="text-cyan-400" />
          Development and Testing
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Backend and ML Tests", "155"],
            ["Frontend Tests", "74"],
            ["Total Automated Tests", "229"],
            ["Backend Coverage", "98%"],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-xl border border-slate-800 bg-slate-950 p-5"
            >
              <p className="text-xs text-slate-400">
                {label}
              </p>

              <p className="mt-3 text-2xl font-bold text-green-400">
                {value}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Recorded results from previous automated test runs. Backend coverage of 98% refers to the initial 126-test milestone, not the latest 155-test run. These are not live test results.
        </p>
      </section>

      <section className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-6">
        <h2 className="flex items-center gap-3 font-semibold text-yellow-400">
          <Info size={20} />
          System Limitations
        </h2>

        <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-400">
          <p>
            NetSentinel AI is a research and portfolio
            demonstration platform, not a production
            intrusion detection system.
          </p>

          <p>
            {IS_PUBLIC_DEMO
              ? "Network traffic is replayed from sample data. Custom predictions and CSV uploads are disabled in public mode. Demo records are shared and may be deleted or reset."
              : "Network traffic is replayed from a historical dataset or supplied through CSV and API requests."}
            {" "}Live packet capture is not implemented.
          </p>

          <p>
            Network topology and device addresses are
            illustrative. Threat predictions are not
            attributed to individual devices.
          </p>

          <p>
            Model selection metrics do not guarantee
            equivalent performance on unseen networks.
            Cross-day evaluation demonstrated significant
            limitations in detecting unseen attack patterns.
          </p>

          <p>
            Authentication and production-grade access
            controls are not implemented. Configuration
            values displayed here are read-only.
          </p>
        </div>
      </section>

      <footer className="pb-5 text-center text-xs text-slate-600">
        NetSentinel AI · Version 1.0.0 · Network Threat Intelligence
      </footer>
    </div>
  );
}
