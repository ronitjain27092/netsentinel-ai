
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

const baseAlert = {
  timestamp: "2026-12-05T10:00:00Z",
  confidence: 0.99,
  is_malicious: true,
  is_anomaly: true,
  anomaly_score: 0.85,
  inference_ms: 12.5,
  model: "xgboost",
  source: "simulation",
  probabilities: {
    BENIGN: 0.01,
    DDoS: 0.99,
  },
  top_feature_deviations: [
    {
      feature: "Flow Duration",
      value: 1500,
      standardized_deviation: 3.5,
    },
  ],
};

const alerts = [
  {
    ...baseAlert,
    id: "test-alert-001",
    prediction: "DDoS",
    severity: "critical",
    risk_score: 98,
    actual_label: "DDoS",
  },
  {
    ...baseAlert,
    id: "test-alert-002",
    prediction: "PortScan",
    severity: "high",
    risk_score: 75,
    actual_label: "PortScan",
  },
  {
    ...baseAlert,
    id: "test-alert-003",
    prediction: "Bot",
    severity: "medium",
    risk_score: 50,
    actual_label: "Bot",
  },
];

test.describe("Threat Alerts functionality", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/api/alerts?*", async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          total: alerts.length,
          alerts,
        },
      });
    });

    await page.goto("/alerts");

    await expect(
      page.getByRole("heading", {
        name: "Detected Threats",
        exact: true,
      })
    ).toBeVisible();
  });

  test("threat investigation page loads", async ({ page }) => {
    await expect(
      page.getByRole("heading", {
        name: "Threat Investigation Center",
        exact: true,
      })
    ).toBeVisible();
  });

  test("alert metric cards are displayed", async ({ page }) => {
    for (const title of [
      "Total Alerts",
      "Critical Alerts",
      "High Severity",
    ]) {
      await expect(
        page.getByText(title, { exact: true })
      ).toBeVisible();
    }
  });

  test("all alert records are rendered", async ({ page }) => {
    const table = page.getByRole("table");

    await expect(
      table.getByRole("row")
    ).toHaveCount(4);

    for (const alert of alerts) {
      await expect(
        table.getByRole("cell", {
          name: alert.prediction,
          exact: true,
        })
      ).toBeVisible();
    }
  });

  test("search filters alerts by threat name", async ({ page }) => {
    await page.getByPlaceholder(
      "Search threats, models or alert IDs..."
    ).fill("DDoS");

    const table = page.getByRole("table");

    await expect(
      table.getByRole("row")
    ).toHaveCount(2);

    await expect(
      table.getByRole("cell", {
        name: "DDoS",
        exact: true,
      })
    ).toBeVisible();

    await expect(
      table.getByRole("cell", {
        name: "PortScan",
        exact: true,
      })
    ).toHaveCount(0);
  });

  test("severity filter returns matching alerts", async ({ page }) => {
    await page.getByRole("combobox")
      .selectOption("critical");

    const table = page.getByRole("table");

    await expect(
      table.getByRole("row")
    ).toHaveCount(2);

    await expect(
      table.getByRole("cell", {
        name: "DDoS",
        exact: true,
      })
    ).toBeVisible();
  });

  test("unmatched search displays empty state", async ({ page }) => {
    await page.getByPlaceholder(
      "Search threats, models or alert IDs..."
    ).fill("nonexistent-threat");

    await expect(
      page.getByText("No matching alerts found.", {
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByRole("button", {
        name: "Export CSV",
        exact: true,
      })
    ).toBeDisabled();
  });

  test("investigation drawer displays threat details", async ({ page }) => {
    const row = page.getByRole("row").filter({
      has: page.getByRole("cell", {
        name: "DDoS",
        exact: true,
      }),
    });

    await row.getByRole("button", {
      name: "Investigate",
      exact: true,
    }).click();

    const dialog = page.getByRole("dialog", {
      name: "Threat investigation details",
    });

    await expect(dialog).toBeVisible();

    await expect(
      dialog.getByRole("heading", {
        name: "DDoS",
        exact: true,
      })
    ).toBeVisible();

    await expect(
      dialog.getByText("test-alert-001", {
        exact: true,
      })
    ).toBeVisible();

    await expect(
      dialog.getByText("Model Confidence", {
        exact: true,
      })
    ).toBeVisible();

    await expect(
      dialog.getByRole("heading", {
        name: "Classification Probabilities",
      })
    ).toBeVisible();

    await expect(
      dialog.getByRole("heading", {
        name: "Top Feature Deviations",
      })
    ).toBeVisible();
  });

  test("investigation drawer closes using button and Escape", async ({ page }) => {
    const investigate = page.getByRole("row").filter({
      has: page.getByRole("cell", {
        name: "DDoS",
        exact: true,
      }),
    }).getByRole("button", {
      name: "Investigate",
      exact: true,
    });

    const dialog = page.getByRole("dialog", {
      name: "Threat investigation details",
    });

    await investigate.click();

    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", {
      name: "Close investigation",
    }).click();

    await expect(dialog).toHaveCount(0);

    await investigate.click();

    await expect(dialog).toBeVisible();

    await page.keyboard.press("Escape");

    await expect(dialog).toHaveCount(0);
  });

  test("CSV export contains only filtered alerts", async ({ page }) => {
    await page.getByPlaceholder(
      "Search threats, models or alert IDs..."
    ).fill("DDoS");

    await expect(
      page.getByRole("table").getByRole("row")
    ).toHaveCount(2);

    const downloadPromise = page.waitForEvent("download");

    await page.getByRole("button", {
      name: "Export CSV",
      exact: true,
    }).click();

    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(
      /^netsentinel-alerts-\d+\.csv$/
    );

    const path = await download.path();

    expect(path).not.toBeNull();

    const csv = await readFile(path!, "utf8");

    expect(csv).toContain("Alert ID");
    expect(csv).toContain("test-alert-001");
    expect(csv).toContain("DDoS");
    expect(csv).not.toContain("test-alert-002");
    expect(csv).not.toContain("test-alert-003");
  });

  test("backend failure displays an error message", async ({ page }) => {
    await page.route("**/api/alerts?*", async (route) => {
      await route.fulfill({
        status: 503,
        json: {
          detail: "Service unavailable",
        },
      });
    });

    await page.reload();

    await expect(
      page.getByText(
        "Unable to retrieve threat alerts.",
        { exact: true }
      )
    ).toBeVisible();
  });
});
