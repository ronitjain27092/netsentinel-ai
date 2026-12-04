
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Shield,
  LayoutDashboard,
  Siren,
  Network,
  BrainCircuit,
  ChartNoAxesCombined,
  Settings,
  ChevronRight,
} from "lucide-react";

const navigation = [
  { name: "Overview", href: "/", icon: LayoutDashboard },
  { name: "Threat Alerts", href: "/alerts", icon: Siren },
  { name: "Network", href: "/network", icon: Network },
  { name: "AI Models", href: "/models", icon: BrainCircuit },
  { name: "Analysis", href: "/analysis", icon: ChartNoAxesCombined },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-slate-800 bg-[#0b1220]">
      <div className="flex items-center gap-3 border-b border-slate-800 px-6 py-7">
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3">
          <Shield className="h-7 w-7 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white">
            NetSentinel<span className="text-cyan-400"> AI</span>
          </h1>
          <p className="text-[10px] tracking-widest text-slate-500">
            THREAT INTELLIGENCE
          </p>
        </div>
      </div>

      <div className="px-5 pb-3 pt-7 text-[10px] font-semibold tracking-widest text-slate-500">
        WORKSPACE
      </div>

      <nav
        aria-label="Main navigation"
        className="flex-1 space-y-2 px-3"
        >
        {navigation.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm transition-all ${
                active
                  ? "border-cyan-500/20 bg-cyan-500/10 text-cyan-400"
                  : "border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <Icon size={19} />
              <span className="flex-1">{item.name}</span>
              {active && <ChevronRight size={15} />}
            </Link>
          );
        })}
      </nav>

      <div className="m-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="mb-2 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-cyan-400" />
          <span className="text-xs font-medium text-cyan-400">
            AI Monitoring Platform
          </span>
        </div>
        <p className="text-xs leading-relaxed text-slate-500">
          XGBoost + Isolation Forest
        </p>
        <p className="mt-3 text-[10px] text-slate-600">
          NetSentinel AI · v1.0.0
        </p>
      </div>
    </aside>
  );
}
