
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  ShieldCheck,
  ShieldAlert,
  TriangleAlert,
  Zap,
  Gauge,
  RefreshCw,
  Play,
  Pause,
} from "lucide-react";

import MetricCard from "@/components/dashboard/MetricCard";
import TrafficChart from "@/components/charts/TrafficChart";
import ThreatDistribution from "@/components/charts/ThreatDistribution";
import SeverityChart from "@/components/charts/SeverityChart";
import RecentActivity from "@/components/dashboard/RecentActivity";

import { networkAPI } from "@/services/api";
import { APP_CONFIG, IS_PUBLIC_DEMO } from "@/lib/config";
import type {
  DashboardData,
  TrafficPoint,
} from "@/types/network";

type TrafficType = "mixed" | "benign" | "malicious";

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [history, setHistory] = useState<TrafficPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [traffic, setTraffic] = useState<TrafficType>("mixed");
  const [batchSize, setBatchSize] = useState<number>(
    IS_PUBLIC_DEMO ? 10 : 50
  );
  const [speed, setSpeed] = useState(5000);
  const [error, setError] = useState("");

  const busy = useRef(false);
  const refreshing = useRef(false);

  const refresh = useCallback(async () => {
    if (refreshing.current) return;
    refreshing.current = true;

    try {
      const result: DashboardData = await networkAPI.dashboard();

      setData(result);
      setError("");

      setHistory((previous) => {
        const point: TrafficPoint = {
          time: new Date().toLocaleTimeString("en-GB"),
          total: result.total_traffic,
          benign: result.benign_traffic,
          malicious: result.malicious_traffic,
          anomalies: result.anomalies,
        };

        return [...previous, point].slice(-30);
      });
    } catch {
      setError("Unable to connect to the backend.");
    } finally {
      refreshing.current = false;
    }
  }, []);

  const simulate = useCallback(async () => {
    if (busy.current) return;

    busy.current = true;
    setLoading(true);

    try {
      await networkAPI.simulate(
        Math.min(batchSize, APP_CONFIG.simulation.maxBatchSize),
        traffic
      );
      await refresh();
    } catch {
      setError("Traffic simulation failed.");
      setRunning(false);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [batchSize, traffic, refresh]);

  useEffect(() => {
    const initialRefresh = setTimeout(() => { void refresh(); }, 0);

    const interval = setInterval(refresh, APP_CONFIG.polling.intervalMs);

    return () => { clearTimeout(initialRefresh); clearInterval(interval); };
  }, [refresh]);

  useEffect(() => {
    if (!running || IS_PUBLIC_DEMO) return;

    const interval = setInterval(simulate, speed);

    return () => clearInterval(interval);
  }, [running, simulate, speed]);

  return (
    <div className="space-y-7">
      {/* Page heading */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold tracking-widest text-cyan-400">
            NETWORK INTELLIGENCE
          </p>

          <h1 className="text-3xl font-bold text-white">
            Security Overview
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Monitor simulated network traffic and AI-detected threats.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={refresh}
            className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-3 text-sm text-slate-300 hover:bg-slate-800"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={simulate}
            disabled={loading || running}
            className="flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
          >
            <Play size={16} />
            {loading ? "Analyzing..." : "Simulate Traffic"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Simulation controls */}

      <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-5">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-white">
              Traffic Simulation Engine
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              CIC-IDS2017 dataset replay
            </p>
          </div>

          <div className={`flex items-center gap-2 text-xs ${
            running ? "text-emerald-400" : "text-slate-400"
          }`}>
            <span className={`h-2 w-2 rounded-full ${
              running
                ? "animate-pulse bg-emerald-400"
                : "bg-slate-500"
            }`} />

            {IS_PUBLIC_DEMO
              ? "Manual Simulation Mode"
              : running ? "Simulation Active" : "Simulation Paused"}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="mb-2 block text-xs text-slate-400">
              Traffic Type
            </label>

            <select
              value={traffic}
              onChange={(e) => setTraffic(e.target.value as TrafficType)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-slate-200"
            >
              <option value="mixed">Mixed Traffic</option>
              <option value="benign">Benign Only</option>
              <option value="malicious">Malicious Only</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-xs text-slate-400">
              Records Per Batch
            </label>

            <select
              value={batchSize}
              onChange={(e) => setBatchSize(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-slate-200"
            >
              {APP_CONFIG.simulation.batchOptions.map((size) => (
                <option key={size} value={size}>
                  {size} Records
                </option>
              ))}



            </select>
          </div>

          <div>
            <label className="mb-2 block text-xs text-slate-400">
              Simulation Interval
            </label>

            <select
              value={speed}
              disabled={IS_PUBLIC_DEMO}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-slate-200"
            >
              <option value={3000}>Fast · 3 seconds</option>
              <option value={5000}>Normal · 5 seconds</option>
              <option value={10000}>Slow · 10 seconds</option>
              <option value={15000}>15 seconds</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => setRunning((previous) => !previous)}
              disabled={IS_PUBLIC_DEMO || (loading && !running)}
              className={`flex w-full items-center justify-center gap-2 rounded-lg p-3 text-sm font-semibold disabled:opacity-50 ${
                running
                  ? "border border-red-500/30 bg-red-500/10 text-red-400"
                  : "bg-emerald-400 text-slate-950 hover:bg-emerald-300"
              }`}
            >
              {running ? <Pause size={16} /> : <Play size={16} />}

              {IS_PUBLIC_DEMO
                ? "Manual Simulation Only"
                : running ? "Pause Monitoring" : "Start Monitoring"}
            </button>
          </div>
        </div>
      </div>

      {/* KPI cards */}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          title="Total Network Traffic"
          value={data?.total_traffic.toLocaleString() ?? "—"}
          description="Retained network records"
          icon={Activity}
          color="#22d3ee"
        />

        <MetricCard
          title="Benign Traffic"
          value={data?.benign_traffic.toLocaleString() ?? "—"}
          description="AI-classified legitimate traffic"
          icon={ShieldCheck}
          color="#34d399"
        />

        <MetricCard
          title="Malicious Traffic"
          value={data?.malicious_traffic.toLocaleString() ?? "—"}
          description="AI-classified malicious records"
          icon={ShieldAlert}
          color="#f87171"
        />

        <MetricCard
          title="Detected Anomalies"
          value={data?.anomalies.toLocaleString() ?? "—"}
          description="Isolation Forest detections"
          icon={TriangleAlert}
          color="#fbbf24"
        />

        <MetricCard
          title="Critical Alerts"
          value={data?.critical_alerts.toLocaleString() ?? "—"}
          description="Critical severity detections"
          icon={Zap}
          color="#fb7185"
        />

        <MetricCard
          title="Average Risk Score"
          value={data ? `${data.average_risk.toFixed(1)}/100` : "—"}
          description="Estimated network threat risk"
          icon={Gauge}
          color="#a78bfa"
        />
      </div>

      {/* Traffic analytics */}

      <TrafficChart data={history} />

      <div className="grid gap-5 xl:grid-cols-2">
        <ThreatDistribution
          distribution={data?.threat_distribution ?? {}}
        />

        <SeverityChart
          distribution={data?.severity_distribution ?? {}}
        />
      </div>

      {/* Recent activity */}

      <RecentActivity
        records={data?.recent_activity ?? []}
      />

      {/* Detection engine */}

      <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
        <h2 className="text-lg font-semibold text-white">
          Detection Engine
        </h2>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-lg bg-slate-950/50 p-4">
            <p className="text-xs text-slate-500">
              Primary Model
            </p>
            <p className="mt-2 font-semibold text-cyan-400">
              XGBoost
            </p>
          </div>

          <div className="rounded-lg bg-slate-950/50 p-4">
            <p className="text-xs text-slate-500">
              Anomaly Detection
            </p>
            <p className="mt-2 font-semibold text-purple-400">
              Isolation Forest
            </p>
          </div>

          <div className="rounded-lg bg-slate-950/50 p-4">
            <p className="text-xs text-slate-500">
              Average Inference
            </p>
            <p className="mt-2 font-semibold text-emerald-400">
              {data
                ? `${data.average_inference_ms.toFixed(3)} ms`
                : "—"}
            </p>
          </div>
        </div>
      </div>

      <footer className="border-t border-slate-800 py-4 text-center text-xs text-slate-600">
        NetSentinel AI · Machine Learning Threat Intelligence ·
        CIC-IDS2017 Dataset
      </footer>
    </div>
  );
}
