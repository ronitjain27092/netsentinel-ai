
"use client";

import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";

import {
  Globe,
  Shield,
  Network,
  Server,
  Database,
  Monitor,
  BrainCircuit,
  Siren,
} from "lucide-react";

export type DeviceData = {
  label: string;
  description: string;
  deviceType: string;
  status: "normal" | "warning" | "critical" | "monitoring";
  ip?: string;
};

export type DeviceFlowNode = Node<DeviceData, "device">;

const icons = {
  internet: Globe,
  firewall: Shield,
  switch: Network,
  server: Server,
  database: Database,
  workstation: Monitor,
  ai: BrainCircuit,
  alerts: Siren,
};

const statusColors = {
  normal: "#4ade80",
  warning: "#fbbf24",
  critical: "#f87171",
  monitoring: "#22d3ee",
};

export default function DeviceNode({
  data,
  selected,
}: NodeProps<DeviceFlowNode>) {
  const Icon =
    icons[data.deviceType as keyof typeof icons] ?? Server;

  const color = statusColors[data.status];

  return (
    <div
      className="min-w-[190px] rounded-xl border bg-[#0f172a] p-4"
      style={{
        borderColor: selected ? "#ffffff" : color,
        boxShadow:
          data.status === "critical"
            ? "0 0 20px rgba(248,113,113,0.2)"
            : "none",
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{ background: color }}
      />

      <div className="flex items-center gap-3">
        <div
          className="rounded-lg p-2"
          style={{
            color,
            backgroundColor: `${color}15`,
          }}
        >
          <Icon size={24} />
        </div>

        <div>
          <p className="text-sm font-semibold text-white">
            {data.label}
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            {data.description}
          </p>
        </div>
      </div>

      {data.ip && (
        <p className="mt-3 font-mono text-[10px] text-slate-500">
          {data.ip}
        </p>
      )}

      <div className="mt-3 flex items-center gap-2">
        <span
          className={`h-2 w-2 rounded-full ${
            data.status === "critical" ? "animate-pulse" : ""
          }`}
          style={{ backgroundColor: color }}
        />

        <span
          className="text-[10px] uppercase tracking-wider"
          style={{ color }}
        >
          {data.status}
        </span>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        style={{ background: color }}
      />
    </div>
  );
}
