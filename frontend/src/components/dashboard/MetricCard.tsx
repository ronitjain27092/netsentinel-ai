
"use client";

import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";

interface MetricCardProps {
  title: string;
  value: string | number;
  description: string;
  icon: LucideIcon;
  color?: string;
}

export default function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  color = "#22d3ee",
}: MetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="rounded-xl border border-slate-800 bg-[#0f172a] p-5 transition-colors hover:border-slate-600"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-400">
          {title}
        </p>

        <div
          className="rounded-lg p-2.5"
          style={{
            color,
            backgroundColor: `${color}15`,
          }}
        >
          <Icon size={21} />
        </div>
      </div>

      <h2 className="mt-5 text-3xl font-bold tracking-tight text-white">
        {value}
      </h2>

      <p className="mt-2 text-xs text-slate-500">
        {description}
      </p>
    </motion.div>
  );
}
