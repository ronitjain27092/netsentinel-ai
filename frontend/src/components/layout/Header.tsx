
"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Wifi, WifiOff } from "lucide-react";
import { networkAPI } from "@/services/api";

export default function Header() {
  const [connected, setConnected] = useState(false);
  const [time, setTime] = useState("");

  useEffect(() => {
    let mounted = true;

    const checkHealth = async () => {
      try {
        const data = await networkAPI.health();
        if (mounted) {
          setConnected(
            data.status === "healthy" && data.models_loaded
          );
        }
      } catch {
        if (mounted) setConnected(false);
      }
    };

    const updateTime = () => {
      setTime(new Date().toLocaleTimeString("en-GB"));
    };

    checkHealth();
    updateTime();

    const healthInterval = setInterval(checkHealth, 10000);
    const clockInterval = setInterval(updateTime, 1000);

    return () => {
      mounted = false;
      clearInterval(healthInterval);
      clearInterval(clockInterval);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080d17]/95 px-8 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <ShieldCheck className="text-cyan-400" size={22} />
        <div>
          <p className="text-sm font-semibold text-white">
            Security Operations Center
          </p>
          <p className="text-xs text-slate-500">
            AI-powered network threat detection
          </p>
        </div>
      </div>

      <div className="flex items-center gap-6">
        <div
          className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${
            connected
              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
              : "border-red-500/20 bg-red-500/10 text-red-400"
          }`}
        >
          {connected ? <Wifi size={14} /> : <WifiOff size={14} />}
          {connected ? "Backend Online" : "Backend Offline"}
        </div>

        <span className="font-mono text-sm text-slate-400">
          {time}
        </span>

        <div className="flex h-9 w-9 items-center justify-center rounded-full border border-cyan-500/20 bg-cyan-500/10 text-xs font-bold text-cyan-400">
          NS
        </div>
      </div>
    </header>
  );
}
