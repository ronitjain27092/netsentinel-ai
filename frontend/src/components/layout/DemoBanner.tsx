
import { ShieldCheck, Code2 } from "lucide-react";
import { IS_PUBLIC_DEMO } from "@/lib/config";

export default function DemoBanner() {
  if (!IS_PUBLIC_DEMO) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cyan-500/20 bg-cyan-500/5 px-6 py-4">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-1 h-5 w-5 text-cyan-400" />

        <div>
          <p className="font-semibold text-cyan-400">
            Public Demonstration
          </p>

          <p className="mt-1 text-sm text-slate-400">
            Explore AI-powered network threat detection using sample
            traffic. Simulation history is temporary and may vary
            between server instances. Custom data uploads are disabled.
          </p>
        </div>
      </div>

      <a
        href="https://github.com/ronitjain27092/netsentinel-ai"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 transition-colors hover:bg-slate-800"
      >
        <Code2 className="h-4 w-4" />
        View Source Code
      </a>
    </div>
  );
}
