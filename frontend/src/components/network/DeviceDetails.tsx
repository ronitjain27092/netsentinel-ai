
"use client";

import { X, Network, Info } from "lucide-react";
import type { DeviceData } from "./DeviceNode";

interface Props {
  device: DeviceData;
  onClose: () => void;
}

export default function DeviceDetails({
  device,
  onClose,
}: Props) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Network className="text-cyan-400" />

          <h2 className="font-semibold text-white">
            Device Information
          </h2>
        </div>

        <button
          onClick={onClose}
          aria-label="Close device details"
          className="text-slate-400 hover:text-white"
        >
          <X size={20} />
        </button>
      </div>

      <h3 className="mt-6 text-2xl font-bold text-white">
        {device.label}
      </h3>

      <p className="mt-2 text-sm text-slate-400">
        {device.description}
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {[
          {
            label: "Device Type",
            value: device.deviceType,
          },
          {
            label: "Example IP Address",
            value: device.ip ?? "Not applicable",
          },
          {
            label: "Status",
            value: device.status,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-slate-800 bg-slate-950 p-4"
          >
            <p className="text-xs text-slate-500">
              {item.label}
            </p>

            <p className="mt-2 font-medium capitalize text-cyan-400">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-start gap-3 rounded-lg border border-cyan-500/10 bg-cyan-500/5 p-4">
        <Info
          size={18}
          className="shrink-0 text-cyan-400"
        />

        <p className="text-xs leading-relaxed text-slate-400">
          This device belongs to an illustrative network
          topology. Device addresses and infrastructure
          statuses are simulated. Aggregate threat counts
          are retrieved from the detection backend.
        </p>
      </div>
    </div>
  );
}
