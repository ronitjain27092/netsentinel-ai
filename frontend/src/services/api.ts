
import axios from "axios";

const api = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_API_URL ||
    "http://127.0.0.1:8001",
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

export const networkAPI = {
  health: async () =>
    (await api.get("/api/health")).data,

  dashboard: async () =>
    (await api.get("/api/dashboard")).data,

  models: async () =>
    (await api.get("/api/models")).data,

  dataset: async () =>
    (await api.get("/api/dataset")).data,

  features: async () =>
    (await api.get("/api/features")).data,

  alerts: async (limit = 50) =>
    (await api.get("/api/alerts", {
      params: { limit },
    })).data,

  history: async (limit = 100) =>
    (await api.get("/api/history", {
      params: { limit },
    })).data,

  simulate: async (
    count = 50,
    traffic: "mixed" | "benign" | "malicious" = "mixed"
  ) =>
    (await api.post("/api/simulate", null, {
      params: { count, traffic },
    })).data,

  predict: async (features: Record<string, number>) =>
    (await api.post("/api/predict", { features })).data,

  predictBatch: async (records: Record<string, number>[]) =>
  (
    await api.post("/api/predict/batch", {
      records: records.map((features) => ({ features })),
    })
  ).data,
};

export default api;
