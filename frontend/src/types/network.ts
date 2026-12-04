
export interface ThreatRecord {
  id: string;
  timestamp: string;
  prediction: string;
  confidence: number;
  is_malicious: boolean;
  is_anomaly: boolean;
  anomaly_score: number;
  risk_score: number;
  severity: string;
  inference_ms: number;
  model: string;
  source?: string;
  actual_label?: string;
  probabilities?: Record<string, number>;
}

export interface DashboardData {
  total_traffic: number;
  benign_traffic: number;
  malicious_traffic: number;
  anomalies: number;
  critical_alerts: number;
  average_risk: number;
  average_inference_ms: number;
  threat_distribution: Record<string, number>;
  severity_distribution: Record<string, number>;
  recent_activity: ThreatRecord[];
}

export interface TrafficPoint {
  time: string;
  total: number;
  benign: number;
  malicious: number;
  anomalies: number;
}
