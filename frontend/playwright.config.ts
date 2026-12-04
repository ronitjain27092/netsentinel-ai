
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",

  fullyParallel: false,

  forbidOnly: !!process.env.CI,

  retries: 0,

  workers: 1,

  timeout: 30000,

  expect: {
    timeout: 10000,
  },

  reporter: [
    ["list"],
    [
      "html",
      {
        outputFolder: "playwright-report",
        open: "never",
      },
    ],
    [
      "json",
      {
        outputFile: "test-results/results.json",
      },
    ],
  ],

  use: {
    baseURL: "http://localhost:3000",

    trace: "retain-on-failure",

    screenshot: "only-on-failure",

    video: "retain-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
      },
    },
  ],

  webServer: process.env.CI
    ? {
        command: "npm run start -- --port 3000",
        url: "http://localhost:3000",
        reuseExistingServer: false,
        timeout: 120000,
      }
    : undefined,
});
