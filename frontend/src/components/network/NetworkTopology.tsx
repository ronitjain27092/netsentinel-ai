
"use client";

import { useMemo } from "react";

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  type Edge,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

import DeviceNode, {
  type DeviceData,
  type DeviceFlowNode,
} from "./DeviceNode";

import type { DashboardData } from "@/types/network";

const nodeTypes = {
  device: DeviceNode,
};

interface Props {
  dashboard: DashboardData | null;
  onSelect: (device: DeviceData) => void;
}

export default function NetworkTopology({
  dashboard,
  onSelect,
}: Props) {
  const threats = dashboard?.malicious_traffic ?? 0;
  const critical = dashboard?.critical_alerts ?? 0;
  const active = (dashboard?.total_traffic ?? 0) > 0;

  const nodes = useMemo<DeviceFlowNode[]>(() => [
    {
      id: "internet",
      type: "device",
      position: { x: 350, y: 0 },
      data: {
        label: "Internet",
        description: "External traffic source",
        deviceType: "internet",
        status: "monitoring",
      },
    },
    {
      id: "firewall",
      type: "device",
      position: { x: 350, y: 180 },
      data: {
        label: "Firewall",
        description: "Security gateway",
        deviceType: "firewall",
        status: "monitoring",
        ip: "192.168.1.1",
      },
    },
    {
      id: "switch",
      type: "device",
      position: { x: 350, y: 360 },
      data: {
        label: "Core Switch",
        description: "Network distribution",
        deviceType: "switch",
        status: "normal",
        ip: "192.168.1.2",
      },
    },
    {
      id: "server",
      type: "device",
      position: { x: 0, y: 560 },
      data: {
        label: "Web Server",
        description: "Example application host",
        deviceType: "server",
        status: "normal",
        ip: "192.168.1.10",
      },
    },
    {
      id: "database",
      type: "device",
      position: { x: 350, y: 560 },
      data: {
        label: "Database Server",
        description: "Example data storage",
        deviceType: "database",
        status: "normal",
        ip: "192.168.1.20",
      },
    },
    {
      id: "workstations",
      type: "device",
      position: { x: 700, y: 560 },
      data: {
        label: "Workstations",
        description: "Example client endpoints",
        deviceType: "workstation",
        status: "normal",
        ip: "192.168.1.100",
      },
    },
    {
      id: "ai",
      type: "device",
      position: { x: 750, y: 180 },
      data: {
        label: "NetSentinel AI",
        description: "ML detection engine",
        deviceType: "ai",
        status: "monitoring",
      },
    },
    {
      id: "alerts",
      type: "device",
      position: { x: 750, y: 360 },
      data: {
        label: "Threat Alerts",
        description: `${threats} malicious predictions`,
        deviceType: "alerts",
        status: critical > 0
          ? "critical"
          : threats > 0
          ? "warning"
          : "normal",
      },
    },
  ], [threats, critical]);

  const edges = useMemo<Edge[]>(() => {
    const connections = [
      ["internet", "firewall"],
      ["firewall", "switch"],
      ["switch", "server"],
      ["switch", "database"],
      ["switch", "workstations"],
      ["firewall", "ai"],
      ["ai", "alerts"],
    ];

    return connections.map(([source, target]) => ({
      id: `${source}-${target}`,
      source,
      target,
      animated: active,
      type: "smoothstep",
      style: {
        stroke:
          target === "alerts" && threats > 0
            ? "#f87171"
            : "#22d3ee",
        strokeWidth: 2,
      },
    }));
  }, [active, threats]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#080d17]">
      <div className="flex items-center justify-between border-b border-slate-800 p-5">
        <div>
          <h2 className="font-semibold text-white">
            Network Infrastructure
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Select any device to inspect its details.
          </p>
        </div>

        <span className="text-xs text-cyan-400">
          ● Simulation Mode
        </span>
      </div>

      <div style={{ height: 650 }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodeClick={(_, node) => onSelect(node.data)}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          minZoom={0.2}
          maxZoom={2}
          nodesDraggable={false}
          nodesConnectable={false}
          className="dark"
        >
          <Background
            variant={BackgroundVariant.Dots}
            color="#334155"
            gap={20}
            size={1}
          />

          <Controls />

          <MiniMap
            pannable
            zoomable
            nodeColor={(node) =>
              node.data.status === "critical"
                ? "#f87171"
                : node.data.status === "warning"
                ? "#fbbf24"
                : "#22d3ee"
            }
          />
        </ReactFlow>
      </div>

      <div className="flex flex-wrap justify-center gap-6 border-t border-slate-800 p-4 text-xs">
        <span className="text-green-400">● Normal</span>
        <span className="text-yellow-400">● Warning</span>
        <span className="text-red-400">● Critical</span>
        <span className="text-cyan-400">● Monitoring</span>
      </div>
    </div>
  );
}
