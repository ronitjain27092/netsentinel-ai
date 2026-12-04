
import Papa from "papaparse";

import type {
  ParsedCSV,
  FeatureRecord,
  AnalysisRecord,
  AnalysisSummaryData,
} from "@/types/analysis";

export const MAX_FILE_SIZE = 20 * 1024 * 1024;
export const MAX_RECORDS = 10000;
export const BATCH_SIZE = 100;

export function parseCSV(
  file: File,
  requiredFeatures: string[]
): Promise<ParsedCSV> {
  return new Promise((resolve, reject) => {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      reject(new Error("Please select a CSV file."));
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      reject(new Error("Maximum file size is 20 MB."));
      return;
    }

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: "greedy",
      dynamicTyping: false,

      transformHeader: (header) =>
        header.replace(/^\uFEFF/, "").trim(),

      complete: (result) => {
        const fields = result.meta.fields ?? [];

        const missingFeatures = requiredFeatures.filter(
          (feature) => !fields.includes(feature)
        );

        const records: FeatureRecord[] = [];
        const rowNumbers: number[] = [];
        const errors: string[] = [];

        let invalidRows = 0;

        if (result.data.length > MAX_RECORDS) {
          reject(
            new Error(
              `Maximum supported records: ${MAX_RECORDS.toLocaleString()}.`
            )
          );
          return;
        }

        if (missingFeatures.length > 0) {
          resolve({
            fileName: file.name,
            fileSize: file.size,
            totalRows: result.data.length,
            validRows: 0,
            invalidRows: result.data.length,
            records: [],
            rowNumbers: [],
            missingFeatures,
            errors: ["Required feature columns are missing."],
          });
          return;
        }

        const malformedRows = new Set<number>();

        for (const error of result.errors) {
          if (
            typeof error.row === "number" &&
            error.type === "FieldMismatch"
          ) {
            malformedRows.add(error.row);
          } else {
            reject(new Error(`CSV parsing error: ${error.message}`));
            return;
          }
        }

        result.data.forEach((row, index) => {
          const record: FeatureRecord = {};
          const invalidFeatures: string[] = [];

          for (const feature of requiredFeatures) {
            const raw = row[feature];

            if (
              raw === undefined ||
              raw === null ||
              String(raw).trim() === ""
            ) {
              invalidFeatures.push(feature);
              continue;
            }

            const value = Number(raw);

            if (!Number.isFinite(value)) {
              invalidFeatures.push(feature);
              continue;
            }

            record[feature] = value;
          }

          if (
            invalidFeatures.length > 0 ||
            malformedRows.has(index)
          ) {
            invalidRows++;

            if (errors.length < 20) {
              errors.push(
                `Record ${index + 1}: ${
                  invalidFeatures.length
                    ? `Invalid values in ${invalidFeatures.join(", ")}`
                    : "Incorrect number of columns"
                }`
              );
            }

            return;
          }

          records.push(record);
          rowNumbers.push(index + 1);
        });

        resolve({
          fileName: file.name,
          fileSize: file.size,
          totalRows: result.data.length,
          validRows: records.length,
          invalidRows,
          records,
          rowNumbers,
          missingFeatures,
          errors,
        });
      },

      error: (error) => reject(error),
    });
  });
}

export function summarizeAnalysis(
  records: AnalysisRecord[]
): AnalysisSummaryData {
  const total = records.length;

  const malicious = records.filter(
    (record) => record.is_malicious
  ).length;

  const anomalies = records.filter(
    (record) => record.is_anomaly
  ).length;

  const critical = records.filter(
    (record) => record.severity.toLowerCase() === "critical"
  ).length;

  const distribution: Record<string, number> = {};

  for (const record of records) {
    distribution[record.prediction] =
      (distribution[record.prediction] ?? 0) + 1;
  }

  return {
    total,
    benign: total - malicious,
    malicious,
    anomalies,
    critical,

    averageRisk:
      records.reduce(
        (sum, record) => sum + record.risk_score,
        0
      ) / (total || 1),

    averageConfidence:
      records.reduce(
        (sum, record) => sum + record.confidence,
        0
      ) / (total || 1),

    averageInference:
      records.reduce(
        (sum, record) => sum + record.inference_ms,
        0
      ) / (total || 1),

    distribution,
  };
}

function downloadCSV(content: string, fileName: string) {
  const blob = new Blob(["\uFEFF", content], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = fileName;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadTemplate(features: string[]) {
  const csv = Papa.unparse({
    fields: features,
    data: [],
  });

  downloadCSV(csv, "netsentinel-feature-template.csv");
}

export function exportAnalysis(records: AnalysisRecord[]) {
  const rows = records.map((record) => ({
    record_number: record.rowNumber,
    prediction: record.prediction,
    confidence_percent: (record.confidence * 100).toFixed(4),
    malicious: record.is_malicious,
    anomaly: record.is_anomaly,
    anomaly_score: record.anomaly_score,
    risk_score: record.risk_score,
    severity: record.severity,
    inference_ms: record.inference_ms,
    model: record.model,
    timestamp: record.timestamp,
  }));

  const csv = Papa.unparse(rows, {
    escapeFormulae: true,
  });

  downloadCSV(
    csv,
    `netsentinel-analysis-${Date.now()}.csv`
  );
}
