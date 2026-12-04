
import type { ThreatRecord } from "@/types/network";

export type FeatureRecord = Record<string, number>;

export interface FeatureResponse {
  count: number;
  features: string[];
  classes: string[];
}

export interface ParsedCSV {
  fileName: string;
  fileSize: number;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  records: FeatureRecord[];
  rowNumbers: number[];
  missingFeatures: string[];
  errors: string[];
}

export interface AnalysisRecord extends ThreatRecord {
  rowNumber: number;
}

export interface BatchResponse {
  total: number;
  malicious: number;
  anomalies: number;
  results: ThreatRecord[];
}

export interface AnalysisSummaryData {
  total: number;
  benign: number;
  malicious: number;
  anomalies: number;
  critical: number;
  averageRisk: number;
  averageConfidence: number;
  averageInference: number;
  distribution: Record<string, number>;
}
