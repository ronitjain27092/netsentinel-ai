
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ShieldAlert,
  Siren,
  TriangleAlert,
  Download,
  RefreshCw,
} from "lucide-react";

import MetricCard from "@/components/dashboard/MetricCard";
import AlertFilters from "@/components/alerts/AlertFilters";
import AlertTable from "@/components/alerts/AlertTable";
import ThreatDetails from "@/components/alerts/ThreatDetails";

import { networkAPI } from "@/services/api";
import { APP_CONFIG } from "@/lib/config";
import type { ThreatRecord } from "@/types/network";

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<ThreatRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("all");
  const [selected, setSelected] = useState<ThreatRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const result = await networkAPI.alerts(100);

      setAlerts(result.alerts ?? []);
      setTotal(result.total ?? result.alerts?.length ?? 0);
      setError("");
    } catch {
      setError("Unable to retrieve threat alerts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialRefresh = setTimeout(() => { void refresh(); }, 0);

    const interval = setInterval(refresh, APP_CONFIG.polling.intervalMs);

    return () => { clearTimeout(initialRefresh); clearInterval(interval); };
  }, [refresh]);

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();

    return alerts.filter((alert) => {
      const matchesSearch = [
        alert.prediction,
        alert.id,
        alert.model,
        alert.actual_label ?? "",
      ].some((value) =>
        value.toLowerCase().includes(query)
      );

      const matchesSeverity =
        severity === "all" ||
        alert.severity.toLowerCase() === severity;

      return matchesSearch && matchesSeverity;
    });
  }, [alerts, search, severity]);

  const critical = alerts.filter(
    (alert) => alert.severity === "critical"
  ).length;

  const high = alerts.filter(
    (alert) => alert.severity === "high"
  ).length;

  const exportCSV = () => {
    const escapeCSV = (value: unknown) => {
      let text = String(value ?? "");

      if (/^[=+\-@\t\r\n]/.test(text)) {
        text = "'" + text;
      }

      return `"${text.replace(/"/g, '""')}"`;
    };

    const headers = [
      "Alert ID",
      "Timestamp",
      "Prediction",
      "Confidence",
      "Severity",
      "Risk Score",
      "Anomaly",
      "Anomaly Score",
      "Model",
      "Actual Label",
      "Inference MS",
    ];

    const rows = filtered.map((alert) => [
      alert.id,
      alert.timestamp,
      alert.prediction,
      alert.confidence,
      alert.severity,
      alert.risk_score,
      alert.is_anomaly,
      alert.anomaly_score,
      alert.model,
      alert.actual_label ?? "",
      alert.inference_ms,
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF", csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `netsentinel-alerts-${Date.now()}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold tracking-widest text-red-400">
            THREAT INTELLIGENCE
          </p>

          <h1 className="text-3xl font-bold text-white">
            Threat Investigation Center
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Investigate detected threats and machine learning predictions.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={refresh}
            className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-3 text-sm text-slate-300 hover:bg-slate-800"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={exportCSV}
            disabled={filtered.length === 0}
            className="flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 disabled:opacity-50"
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-3">
        <MetricCard
          title="Total Alerts"
          value={loading ? "—" : total}
          description="Alerts reported by backend"
          icon={ShieldAlert}
          color="#22d3ee"
        />

        <MetricCard
          title="Critical Alerts"
          value={loading ? "—" : critical}
          description="Critical threats in loaded records"
          icon={Siren}
          color="#f87171"
        />

        <MetricCard
          title="High Severity"
          value={loading ? "—" : high}
          description="High-risk threats in loaded records"
          icon={TriangleAlert}
          color="#fb923c"
        />
      </div>

      <AlertFilters
        search={search}
        setSearch={setSearch}
        severity={severity}
        setSeverity={setSeverity}
      />

      <p className="text-xs text-slate-500">
        Showing {filtered.length} matching alerts from
        the latest {alerts.length} loaded records.
        Refreshes automatically every {APP_CONFIG.polling.intervalMs / 1000} seconds.
      </p>

      {loading ? (
        <div className="py-16 text-center text-slate-500">
          Loading threat alerts...
        </div>
      ) : (
        <AlertTable
          alerts={filtered}
          onSelect={setSelected}
        />
      )}

      {selected && (
        <ThreatDetails
          alert={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
