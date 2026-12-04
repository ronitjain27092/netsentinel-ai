
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  BrainCircuit,
  Download,
  Info,
  RotateCcw,
  Square,
} from "lucide-react";

import { networkAPI } from "@/services/api";

import CSVUploader from "@/components/analysis/CSVUploader";
import AnalysisProgress from "@/components/analysis/AnalysisProgress";
import AnalysisSummary from "@/components/analysis/AnalysisSummary";
import AnalysisResults from "@/components/analysis/AnalysisResults";

import {
  parseCSV,
  summarizeAnalysis,
  downloadTemplate,
  exportAnalysis,
  BATCH_SIZE,
} from "@/lib/csv";

import type {
  ParsedCSV,
  FeatureResponse,
  AnalysisRecord,
  BatchResponse,
} from "@/types/analysis";

export default function AnalysisPage() {
  const [features, setFeatures] = useState<string[]>([]);
  const [parsed, setParsed] = useState<ParsedCSV | null>(null);

  const [records, setRecords] =
    useState<AnalysisRecord[]>([]);

  const [running, setRunning] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [processed, setProcessed] = useState(0);
  const [error, setError] = useState("");

  const cancelRef = useRef(false);
  const busyRef = useRef(false);

  useEffect(() => {
    networkAPI
      .features()
      .then((result: FeatureResponse) => {
        setFeatures(result.features);
      })
      .catch(() => {
        setError(
          "Unable to load required network features. Check the backend and reload."
        );
      });

    return () => {
      cancelRef.current = true;
    };
  }, []);

  const summary = useMemo(
    () => summarizeAnalysis(records),
    [records]
  );

  async function handleFile(file: File) {
    if (busyRef.current || features.length === 0) return;

    busyRef.current = true;
    setParsing(true);
    setError("");
    setParsed(null);
    setRecords([]);
    setProcessed(0);

    try {
      const result = await parseCSV(file, features);

      setParsed(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to process CSV file."
      );
    } finally {
      setParsing(false);
      busyRef.current = false;
    }
  }

  async function runAnalysis() {
    if (
      !parsed ||
      parsed.validRows === 0 ||
      busyRef.current
    ) {
      return;
    }

    busyRef.current = true;
    cancelRef.current = false;

    setRunning(true);
    setRecords([]);
    setProcessed(0);
    setError("");

    const collected: AnalysisRecord[] = [];

    try {
      for (
        let start = 0;
        start < parsed.records.length;
        start += BATCH_SIZE
      ) {
        if (cancelRef.current) break;

        const batch = parsed.records.slice(
          start,
          start + BATCH_SIZE
        );

        const response: BatchResponse =
          await networkAPI.predictBatch(batch);

        if (
          !Array.isArray(response.results) ||
          response.results.length !== batch.length
        ) {
          throw new Error(
            "Unexpected batch prediction response."
          );
        }

        const results = response.results.map(
          (record, index) => ({
            ...record,
            rowNumber: parsed.rowNumbers[start + index],
          })
        );

        collected.push(...results);

        setRecords([...collected]);
        setProcessed(collected.length);

        if (cancelRef.current) break;
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? `Analysis stopped: ${err.message}`
          : "Analysis stopped due to a prediction error."
      );
    } finally {
      setRunning(false);
      busyRef.current = false;
    }
  }

  function reset() {
    if (busyRef.current) return;

    setParsed(null);
    setRecords([]);
    setProcessed(0);
    setError("");
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold tracking-widest text-cyan-400">
            AI TRAFFIC ANALYSIS
          </p>

          <h1 className="text-3xl font-bold text-white">
            Network Traffic Analyzer
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Upload compatible network traffic for automated
            threat classification and anomaly detection.
          </p>
        </div>

        <button
          onClick={reset}
          disabled={running || parsing}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-3 text-sm text-slate-300 disabled:opacity-50"
        >
          <RotateCcw size={16} />
          Reset
        </button>
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-cyan-500/10 bg-cyan-500/5 p-4">
        <Info
          size={20}
          className="shrink-0 text-cyan-400"
        />

        <p className="text-xs leading-relaxed text-slate-400">
          Files must contain the {features.length || 70} required
          numeric network flow features. Additional columns are
          ignored. Invalid records are excluded. Predictions
          contribute to the backend monitoring history.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      <CSVUploader
        onFile={handleFile}
        onTemplate={() => downloadTemplate(features)}
        parsed={parsed}
        disabled={
          running || parsing || features.length === 0
        }
        featureCount={features.length}
      />

      {parsing && (
        <p className="text-sm text-cyan-400">
          Parsing and validating CSV...
        </p>
      )}

      {parsed && parsed.validRows > 0 && (
        <div className="flex flex-wrap gap-3">
          <button
            disabled={running || parsing}
            onClick={runAnalysis}
            className="flex flex-1 items-center justify-center gap-3 rounded-lg bg-cyan-500 px-6 py-4 font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            <BrainCircuit size={22} />

            {running
              ? "Analyzing Network Traffic..."
              : "Run AI Analysis"}
          </button>

          {running && (
            <button
              onClick={() => {
                cancelRef.current = true;
              }}
              className="flex items-center gap-2 rounded-lg border border-red-500/30 px-5 py-4 text-red-400"
            >
              <Square size={16} />
              Stop After Batch
            </button>
          )}
        </div>
      )}

      {parsed && (running || processed > 0) && (
        <AnalysisProgress
          processed={processed}
          total={parsed.validRows}
          running={running}
        />
      )}

      {records.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-white">
                Analysis Summary
              </h2>

              {parsed &&
                records.length < parsed.validRows && (
                  <p className="mt-1 text-xs text-amber-400">
                    Partial results — analysis is incomplete.
                  </p>
                )}
            </div>

            <button
              onClick={() => exportAnalysis(records)}
              className="flex items-center gap-2 rounded-lg border border-cyan-500/30 px-4 py-3 text-sm text-cyan-400"
            >
              <Download size={17} />
              Export All Results
            </button>
          </div>

          <AnalysisSummary summary={summary} />

          <AnalysisResults records={records} />
        </>
      )}
    </div>
  );
}
