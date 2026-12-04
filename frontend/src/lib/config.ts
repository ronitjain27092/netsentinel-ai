
export const IS_PUBLIC_DEMO =
  process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8001";

export const APP_CONFIG = {
  name: "NetSentinel AI",

  version: "1.0.0",

  publicDemo: IS_PUBLIC_DEMO,

  apiUrl: API_URL,

  simulation: {
    maxBatchSize: IS_PUBLIC_DEMO ? 25 : 100,

    batchOptions: IS_PUBLIC_DEMO
      ? [5, 10, 25]
      : [10, 25, 50, 100],

    automaticEnabled: !IS_PUBLIC_DEMO,
  },

  analysis: {
    enabled: !IS_PUBLIC_DEMO,

    maxRows: 10000,

    maxFileSizeMB: 20,

    batchSize: 100,
  },

  polling: {
    intervalMs: IS_PUBLIC_DEMO ? 15000 : 5000,
  },

  database: {
    maxRecords: IS_PUBLIC_DEMO ? 5000 : null,
  },
} as const;
