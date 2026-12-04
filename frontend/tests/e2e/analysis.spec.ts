
import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

const features = Array.from(
  { length: 70 },
  (_, index) => `Feature_${index + 1}`
);

function createCSV(count: number) {
  const rows = Array.from(
    { length: count },
    (_, index) =>
      features.map(() => index + 1).join(",")
  );

  return [features.join(","), ...rows].join("\n");
}

function createPrediction(index: number, malicious: boolean) {
  return {
    id: `prediction-${index}`,
    timestamp: "2026-12-05T10:00:00Z",
    prediction: malicious ? "DDoS" : "BENIGN",
    confidence: 0.99,
    is_malicious: malicious,
    is_anomaly: malicious,
    anomaly_score: malicious ? 0.85 : 0.1,
    risk_score: malicious ? 98 : 2,
    severity: malicious ? "critical" : "normal",
    inference_ms: 12.5,
    model: "xgboost",
    source: "batch",
  };
}

async function uploadCSV(
  page: Page,
  content: string,
  name = "test-traffic.csv"
) {
  await expect(
    page.getByRole("button", { name: "Browse Files" })
  ).toBeEnabled();

  await page.locator('input[type="file"]').setInputFiles({
    name,
    mimeType: "text/csv",
    buffer: Buffer.from(content),
  });
}

async function runAnalysis(page: Page, count = 4) {
  await uploadCSV(page, createCSV(count));

  await page.getByRole("button", {
    name: "Run AI Analysis",
    exact: true,
  }).click();

  await expect(
    page.getByRole("heading", {
      name: "Analysis Completed",
      exact: true,
    })
  ).toBeVisible();
}

test.describe("CSV Analyzer functionality", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/api/features", async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          count: features.length,
          features,
          classes: ["BENIGN", "DDoS"],
        },
      });
    });

    await page.route("**/api/predict/batch", async (route) => {
      const body = route.request().postDataJSON() as {
        records: {
          features: Record<string, number>;
        }[];
      };

      const results = body.records.map((record) => {
        const index = record.features.Feature_1;

        return createPrediction(
          index,
          index % 2 === 0
        );
      });

      await route.fulfill({
        status: 200,
        json: {
          total: results.length,
          malicious: results.filter(
            (record) => record.is_malicious
          ).length,
          anomalies: results.filter(
            (record) => record.is_anomaly
          ).length,
          results,
        },
      });
    });

    await page.goto("/analysis");

    await expect(
      page.getByRole("button", { name: "Browse Files" })
    ).toBeEnabled();
  });

  test("analyzer page loads successfully", async ({ page }) => {
    await expect(
      page.getByRole("heading", {
        name: "Network Traffic Analyzer",
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByRole("heading", {
        name: "Upload Network Traffic",
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByText(
        "CSV files containing 70 required features",
        { exact: true }
      )
    ).toBeVisible();
  });

  test("CSV template contains all required features", async ({ page }) => {
    const downloadPromise = page.waitForEvent("download");

    await page.getByRole("button", {
      name: "Download Template",
    }).click();

    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe(
      "netsentinel-feature-template.csv"
    );

    const path = await download.path();

    const content = await readFile(path!, "utf8");

    expect(
      content.replace(/^\uFEFF/, "").trim().split(",")
    ).toEqual(features);
  });

  test("valid CSV file is accepted", async ({ page }) => {
    await uploadCSV(page, createCSV(4));

    await expect(
      page.getByText("test-traffic.csv", { exact: true })
    ).toBeVisible();

    await expect(
      page.getByText("Valid Records", { exact: true })
    ).toBeVisible();

    await expect(
      page.getByRole("button", {
        name: "Run AI Analysis",
        exact: true,
      })
    ).toBeEnabled();
  });

  test("non-CSV files are rejected", async ({ page }) => {
    await uploadCSV(
      page,
      "Invalid text file",
      "invalid.txt"
    );

    await expect(
      page.getByText("Please select a CSV file.", {
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByRole("button", {
        name: "Run AI Analysis",
        exact: true,
      })
    ).toHaveCount(0);
  });

  test("missing required features are detected", async ({ page }) => {
    await uploadCSV(
      page,
      "Feature_1,Feature_2\n1,2"
    );

    await expect(
      page.getByText("Missing required features", {
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByRole("button", {
        name: "Run AI Analysis",
        exact: true,
      })
    ).toHaveCount(0);
  });

  test("invalid numeric records are excluded", async ({ page }) => {
    const validRow = features.map(() => "1").join(",");

    const invalidRow = features.map(
      (_, index) => index === 0 ? "NaN" : "2"
    ).join(",");

    await uploadCSV(
      page,
      [
        features.join(","),
        validRow,
        invalidRow,
      ].join("\n")
    );

    await expect(
      page.getByText("Validation warnings", {
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByText("Record 2: Invalid values in Feature_1")
    ).toBeVisible();

    const requestPromise = page.waitForRequest(
      (request) =>
        request.url().includes("/api/predict/batch") &&
        request.method() === "POST"
    );

    await page.getByRole("button", {
      name: "Run AI Analysis",
      exact: true,
    }).click();

    const request = await requestPromise;

    expect(
      request.postDataJSON().records
    ).toHaveLength(1);

    await expect(
      page.getByText("1 of 1 records processed", {
        exact: true,
      })
    ).toBeVisible();
  });

  test("AI analysis completes successfully", async ({ page }) => {
    await runAnalysis(page, 4);

    await expect(
      page.getByText("4 of 4 records processed", {
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByRole("heading", {
        name: "Analysis Summary",
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByRole("table").getByRole("row")
    ).toHaveCount(5);
  });

  test("large uploads are divided into batches", async ({ page }) => {
    const batchSizes: number[] = [];

    page.on("request", (request) => {
      if (
        request.url().includes("/api/predict/batch") &&
        request.method() === "POST"
      ) {
        batchSizes.push(
          request.postDataJSON().records.length
        );
      }
    });

    await runAnalysis(page, 205);

    expect(batchSizes).toEqual([100, 100, 5]);

    await expect(
      page.getByText("205 of 205 records processed", {
        exact: true,
      })
    ).toBeVisible();
  });

  test("analysis results support search", async ({ page }) => {
    await runAnalysis(page, 4);

    await page.getByPlaceholder(
      "Search prediction or record number..."
    ).fill("DDoS");

    const table = page.getByRole("table");

    await expect(
      table.getByRole("row")
    ).toHaveCount(3);

    await expect(
      table.getByRole("cell", {
        name: "BENIGN",
        exact: true,
      })
    ).toHaveCount(0);

    await expect(
      table.getByRole("cell", {
        name: "DDoS",
        exact: true,
      })
    ).toHaveCount(2);
  });

  test("analysis results support severity filtering", async ({ page }) => {
    await runAnalysis(page, 4);

    await page.getByRole("combobox")
      .selectOption("critical");

    const table = page.getByRole("table");

    await expect(
      table.getByRole("row")
    ).toHaveCount(3);

    await expect(
      table.getByRole("cell", {
        name: "critical",
        exact: true,
      })
    ).toHaveCount(2);
  });

  test("analysis CSV export contains prediction results", async ({ page }) => {
    await runAnalysis(page, 4);

    const downloadPromise = page.waitForEvent("download");

    await page.getByRole("button", {
      name: "Export All Results",
      exact: true,
    }).click();

    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(
      /^netsentinel-analysis-\d+\.csv$/
    );

    const path = await download.path();

    const csv = await readFile(path!, "utf8");

    expect(csv).toContain("record_number");
    expect(csv).toContain("prediction");
    expect(csv).toContain("confidence_percent");
    expect(csv).toContain("DDoS");
    expect(csv).toContain("BENIGN");

    expect(csv.trim().split(/\r?\n/)).toHaveLength(5);

    await page.getByRole("button", {
      name: "Reset",
      exact: true,
    }).click();

    await expect(
      page.getByRole("heading", {
        name: "Analysis Summary",
        exact: true,
      })
    ).toHaveCount(0);

    await expect(
      page.getByRole("button", { name: "Browse Files" })
    ).toBeEnabled();
  });

  test("batch prediction failure is handled", async ({ page }) => {
    await page.route("**/api/predict/batch", async (route) => {
      await route.fulfill({
        status: 503,
        json: {
          detail: "Prediction service unavailable",
        },
      });
    });

    await uploadCSV(page, createCSV(4));

    await page.getByRole("button", {
      name: "Run AI Analysis",
      exact: true,
    }).click();

    await expect(
      page.getByText(/^Analysis stopped:/)
    ).toBeVisible();

    await expect(
      page.getByRole("button", {
        name: "Run AI Analysis",
        exact: true,
      })
    ).toBeEnabled();

    await expect(
      page.getByRole("button", {
        name: "Reset",
        exact: true,
      })
    ).toBeEnabled();
  });
});
