
"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  Network,
  Activity,
  ShieldAlert,
  RefreshCw,
  Info,
} from "lucide-react";

import NetworkTopology from "@/components/network/NetworkTopology";
import DeviceDetails from "@/components/network/DeviceDetails";
import MetricCard from "@/components/dashboard/MetricCard";

import type { DeviceData } from "@/components/network/DeviceNode";
import type { DashboardData } from "@/types/network";

import { networkAPI } from "@/services/api";
import { APP_CONFIG } from "@/lib/config";

export default function NetworkPage() {
  const [dashboard, setDashboard] =
    useState<DashboardData | null>(null);

  const [selected, setSelected] =
    useState<DeviceData | null>(null);

  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const result = await networkAPI.dashboard();

      setDashboard(result);
      setError("");
    } catch {
      setError("Unable to retrieve network statistics.");
    }
  }, []);

  useEffect(() => {
    const initialRefresh = setTimeout(() => { void refresh(); }, 0);

    const interval = setInterval(refresh, APP_CONFIG.polling.intervalMs);

    return () => { clearTimeout(initialRefresh); clearInterval(interval); };
  }, [refresh]);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold tracking-widest text-cyan-400">
            NETWORK INTELLIGENCE
          </p>

          <h1 className="text-3xl font-bold text-white">
            Network Topology
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Interactive infrastructure and threat monitoring visualization.
          </p>
        </div>

        <button
          onClick={refresh}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-3 text-sm text-slate-300 hover:bg-slate-800"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-3">
        <MetricCard
          title="Illustrative Nodes"
          value={8}
          description="Devices and monitoring components"
          icon={Network}
          color="#22d3ee"
        />

        <MetricCard
          title="Processed Traffic"
          value={dashboard?.total_traffic ?? 0}
          description="Traffic records processed"
          icon={Activity}
          color="#4ade80"
        />

        <MetricCard
          title="Detected Threats"
          value={dashboard?.malicious_traffic ?? 0}
          description="Aggregate malicious predictions"
          icon={ShieldAlert}
          color="#f87171"
        />
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-cyan-500/10 bg-cyan-500/5 p-4">
        <Info
          size={18}
          className="shrink-0 text-cyan-400"
        />

        <p className="text-xs leading-relaxed text-slate-400">
          Simulation environment: this topology represents
          an example enterprise network. Detection metrics
          come from the backend, but threats are not
          attributed to individual devices.
        </p>
      </div>

      <NetworkTopology
        dashboard={dashboard}
        onSelect={setSelected}
      />

      {selected && (
        <DeviceDetails
          device={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
