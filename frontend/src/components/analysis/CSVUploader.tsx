
"use client";

import { useRef, useState } from "react";

import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Download,
} from "lucide-react";

import type { ParsedCSV } from "@/types/analysis";

interface Props {
  onFile: (file: File) => void;
  onTemplate: () => void;
  parsed: ParsedCSV | null;
  disabled: boolean;
  featureCount: number;
}

export default function CSVUploader({
  onFile,
  onTemplate,
  parsed,
  disabled,
  featureCount,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div className="space-y-5 rounded-xl border border-slate-800 bg-[#0f172a] p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold text-white">
            Upload Network Traffic
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            CSV files containing {featureCount} required features
          </p>
        </div>

        <button
          onClick={onTemplate}
          disabled={disabled}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-cyan-400 disabled:opacity-50"
        >
          <Download size={15} />
          Download Template
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];

          if (file) onFile(file);

          event.target.value = "";
        }}
      />

      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);

          const file = event.dataTransfer.files[0];

          if (file && !disabled) onFile(file);
        }}
        className={`rounded-xl border-2 border-dashed p-12 text-center transition ${
          dragging
            ? "border-cyan-400 bg-cyan-500/10"
            : "border-slate-700 bg-slate-950/50"
        }`}
      >
        <UploadCloud
          size={48}
          className="mx-auto text-cyan-400"
        />

        <h3 className="mt-5 text-lg font-semibold text-white">
          Drag and drop your CSV file
        </h3>

        <p className="mt-2 text-sm text-slate-500">
          Maximum 20 MB and 10,000 records
        </p>

        <button
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="mt-5 rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
        >
          Browse Files
        </button>
      </div>

      {parsed && (
        <div className="space-y-4">
          <div className="flex items-center gap-4 rounded-lg border border-slate-800 bg-slate-950 p-4">
            <FileSpreadsheet
              size={28}
              className="shrink-0 text-cyan-400"
            />

            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-white">
                {parsed.fileName}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {(parsed.fileSize / 1024).toFixed(2)} KB
              </p>
            </div>

            {parsed.validRows > 0 ? (
              <CheckCircle2 className="text-green-400" />
            ) : (
              <AlertTriangle className="text-red-400" />
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              {
                label: "Total Records",
                value: parsed.totalRows,
                color: "text-cyan-400",
              },
              {
                label: "Valid Records",
                value: parsed.validRows,
                color: "text-green-400",
              },
              {
                label: "Invalid Records",
                value: parsed.invalidRows,
                color: "text-red-400",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-slate-800 bg-slate-950 p-4"
              >
                <p className="text-xs text-slate-500">
                  {item.label}
                </p>

                <p className={`mt-2 text-xl font-bold ${item.color}`}>
                  {item.value.toLocaleString()}
                </p>
              </div>
            ))}
          </div>

          {parsed.missingFeatures.length > 0 && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-4">
              <p className="font-semibold text-red-400">
                Missing required features
              </p>

              <div className="mt-3 flex max-h-40 flex-wrap gap-2 overflow-auto">
                {parsed.missingFeatures.map((feature) => (
                  <span
                    key={feature}
                    className="rounded bg-red-500/10 px-2 py-1 text-xs text-red-300"
                  >
                    {feature}
                  </span>
                ))}
              </div>
            </div>
          )}

          {parsed.errors.length > 0 && (
            <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
              <p className="text-sm font-semibold text-amber-400">
                Validation warnings
              </p>

              <div className="mt-3 max-h-40 space-y-2 overflow-auto">
                {parsed.errors.map((error, index) => (
                  <p
                    key={index}
                    className="text-xs text-slate-400"
                  >
                    {error}
                  </p>
                ))}
              </div>

              <p className="mt-3 text-xs text-amber-400">
                Invalid records will be excluded from analysis.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
