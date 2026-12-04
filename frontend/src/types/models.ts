
export interface SupervisedModel {
  model: string;
  accuracy: number;
  precision_macro: number;
  recall_macro: number;
  f1_macro: number;
  f1_weighted: number;
  roc_auc_macro: number;
  training_time_seconds: number;
  inference_ms_per_record: number;
}

export interface AnomalyDetectionModel {
  model: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  roc_auc: number;
  training_time_seconds: number;
}

export interface ModelsResponse {
  best_model: string;
  selection_metric: string;
  training_records: number;
  testing_records: number;
  features: number;
  classes: string[];
  supervised_models: SupervisedModel[];
  anomaly_detection: AnomalyDetectionModel;
}

export function modelName(model: string): string {
  const names: Record<string, string> = {
    xgboost: "XGBoost",
    random_forest: "Random Forest",
    logistic_regression: "Logistic Regression",
    isolation_forest: "Isolation Forest",
  };

  return names[model] ?? model;
}

export function modelColor(model: string): string {
  const colors: Record<string, string> = {
    xgboost: "#22d3ee",
    random_forest: "#a78bfa",
    logistic_regression: "#60a5fa",
    isolation_forest: "#fbbf24",
  };

  return colors[model] ?? "#94a3b8";
}
