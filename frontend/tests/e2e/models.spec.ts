
import { test, expect } from "@playwright/test";

const models = {
  best_model: "xgboost",
  selection_metric: "f1_macro",
  training_records: 168496,
  testing_records: 42125,
  features: 70,
  classes: [
    "BENIGN", "Bot", "DDoS", "DoS GoldenEye",
    "DoS Hulk", "DoS Slowhttptest", "DoS slowloris",
    "FTP-Patator", "Heartbleed", "Infiltration",
    "PortScan", "SSH-Patator",
    "Web Attack - Brute Force",
    "Web Attack - Sql Injection",
    "Web Attack - XSS",
  ],
  supervised_models: [
    {
      model: "logistic_regression",
      accuracy: 0.9411988130563799,
      precision_macro: 0.7046769340878061,
      recall_macro: 0.9082901783597729,
      f1_macro: 0.728550247161177,
      f1_weighted: 0.9511588624501356,
      roc_auc_macro: 0.9973754065037637,
      training_time_seconds: 31.138,
      inference_ms_per_record: 0.000159,
    },
    {
      model: "random_forest",
      accuracy: 0.9933293768545994,
      precision_macro: 0.87305019347744,
      recall_macro: 0.8836902784414377,
      f1_macro: 0.8746588655892891,
      f1_weighted: 0.9934772226940081,
      roc_auc_macro: 0.9992414433185387,
      training_time_seconds: 12.975,
      inference_ms_per_record: 0.005423,
    },
    {
      model: "xgboost",
      accuracy: 0.9948961424332344,
      precision_macro: 0.9192858688537178,
      recall_macro: 0.9116620374029692,
      f1_macro: 0.913884271291288,
      f1_weighted: 0.9950275695118441,
      roc_auc_macro: 0.9997001732772955,
      training_time_seconds: 24.754,
      inference_ms_per_record: 0.006064,
    },
  ],
  anomaly_detection: {
    model: "isolation_forest",
    accuracy: 0.583406528189911,
    precision: 0.9688036088696867,
    recall: 0.4719866278709837,
    f1: 0.6347382662087626,
    roc_auc: 0.7844927787140269,
    training_time_seconds: 0.315,
  },
};

test.describe("AI Models functionality", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/api/models", async (route) => {
      await route.fulfill({
        status: 200,
        json: models,
      });
    });

    await page.goto("/models");
  });

  test("AI Models page loads successfully", async ({ page }) => {
    await expect(page).toHaveURL(/\/models$/);

    await expect(
      page.getByText("XGBoost", { exact: true }).first()
    ).toBeVisible();
  });

  test("all supervised models are displayed", async ({ page }) => {
    for (const name of [
      "Logistic Regression",
      "Random Forest",
      "XGBoost",
    ]) {
      await expect(
        page.getByText(name, { exact: true }).first()
      ).toBeVisible();
    }
  });

  test("training and testing record counts are displayed", async ({ page }) => {
    await expect(
      page.getByText("168,496", { exact: true }).first()
    ).toBeVisible();

    await expect(
      page.getByText("42,125", { exact: true }).first()
    ).toBeVisible();
  });

  test("model feature and class counts are displayed", async ({ page }) => {
    await expect(
      page.getByText("70", { exact: true }).first()
    ).toBeVisible();

    await expect(
      page.getByText("15", { exact: true }).first()
    ).toBeVisible();
  });

  test("XGBoost accuracy is displayed correctly", async ({ page }) => {
    await expect(
      page.getByText("99.49%", { exact: true }).first()
    ).toBeVisible();
  });

  test("model comparison table contains all classifiers", async ({ page }) => {
    const table = page.getByRole("table");

    await expect(table).toBeVisible();

    for (const name of [
      "Logistic Regression",
      "Random Forest",
      "XGBoost",
    ]) {
      await expect(
        table.getByRole("row").filter({
          hasText: name,
        })
      ).toHaveCount(1);
    }
  });

  test("Isolation Forest anomaly model is displayed", async ({ page }) => {
    await expect(
      page.getByText(/Isolation Forest/).first()
    ).toBeVisible();

    await expect(
      page.getByText("96.88%", { exact: true }).first()
    ).toBeVisible();

    await expect(
      page.getByText("47.20%", { exact: true }).first()
    ).toBeVisible();
  });

  test("model API failure is handled", async ({ page }) => {
    await page.route("**/api/models", async (route) => {
      await route.fulfill({
        status: 503,
        json: {
          detail: "Model service unavailable",
        },
      });
    });

    await page.reload();

    await expect(
      page.getByText(
        /unable to|failed to|could not|error loading/i
      ).first()
    ).toBeVisible();

    await expect(
      page.getByRole("table")
    ).toHaveCount(0);
  });
});
