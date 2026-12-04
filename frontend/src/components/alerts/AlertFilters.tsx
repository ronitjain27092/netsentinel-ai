
"use client";

import { Search, Filter } from "lucide-react";

interface Props {
  search: string;
  setSearch: (value: string) => void;
  severity: string;
  setSeverity: (value: string) => void;
}

export default function AlertFilters({
  search,
  setSearch,
  severity,
  setSeverity,
}: Props) {
  return (
    <div className="flex flex-wrap gap-4 rounded-xl border border-slate-800 bg-[#0f172a] p-4">
      <div className="relative min-w-[240px] flex-1">
        <Search
          size={18}
          className="absolute left-3 top-3.5 text-slate-500"
        />

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search threats, models or alert IDs..."
          className="w-full rounded-lg border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-cyan-400"
        />
      </div>

      <div className="flex items-center gap-3">
        <Filter size={18} className="text-slate-500" />

        <select
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-300"
        >
          <option value="all">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
          <option value="normal">Normal</option>
        </select>
      </div>
    </div>
  );
}
