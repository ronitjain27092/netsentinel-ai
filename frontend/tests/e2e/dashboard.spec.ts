
import { test, expect } from "@playwright/test";

const dashboardData = {
  total_traffic: 100,
  benign_traffic: 70,
  malicious_traffic: 30,
  anomalies: 15,
  critical_alerts: 10,
  average_risk: 35.5,
  average_inference_ms: 12.5,
  threat_distribution: {
    BENIGN: 70,
    DDoS: 20,
    PortScan: 10,
  },
  severity_distribution: {
    normal: 70,
    critical: 10,
    high: 20,
  },
  recent_activity: [],
};

test.describe("Dashboard functionality", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/api/dashboard", async (route) => {
      await route.fulfill({
        status: 200,
        json: dashboardData,
      });
    });

    await page.goto("/");
  });

  test("dashboard heading is displayed", async ({ page }) => {
    await expect(
      page.getByRole("heading", {
        name: "Security Overview",
        exact: true,
      })
    ).toBeVisible();
  });

  test("all six KPI cards are displayed", async ({ page }) => {
    const metrics = [
      "Total Network Traffic",
      "Benign Traffic",
      "Malicious Traffic",
      "Detected Anomalies",
      "Critical Alerts",
      "Average Risk Score",
    ];

    for (const metric of metrics) {
      await expect(
        page.getByText(metric, { exact: true }).first()
      ).toBeVisible();
    }
  });

  test("dashboard displays API metric values", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "100", exact: true })
    ).toBeVisible();

    await expect(
      page.getByRole("heading", { name: "70", exact: true })
    ).toBeVisible();

    await expect(
      page.getByRole("heading", { name: "30", exact: true })
    ).toBeVisible();

    await expect(
      page.getByRole("heading", { name: "35.5/100", exact: true })
    ).toBeVisible();
  });

  test("traffic monitoring chart is displayed", async ({ page }) => {
    await expect(
      page.getByRole("heading", {
        name: "Network Traffic Monitoring",
      })
    ).toBeVisible();
  });

  test("attack distribution is displayed", async ({ page }) => {
    await expect(
      page.getByRole("heading", {
        name: "Attack Distribution",
      })
    ).toBeVisible();
  });

  test("severity breakdown is displayed", async ({ page }) => {
    await expect(
      page.getByRole("heading", {
        name: "Severity Breakdown",
      })
    ).toBeVisible();
  });

  test("recent activity table is displayed", async ({ page }) => {
    await expect(
      page.getByRole("heading", {
        name: "Recent Network Activity",
      })
    ).toBeVisible();

    await expect(
      page.getByRole("table")
    ).toBeVisible();
  });

  test("traffic type selection works", async ({ page }) => {
    const control = page.getByRole("combobox").filter({
      has: page.getByRole("option", {
        name: "Mixed Traffic",
        exact: true,
      }),
    });

    await control.selectOption("malicious");
    await expect(control).toHaveValue("malicious");

    await control.selectOption("benign");
    await expect(control).toHaveValue("benign");
  });

  test("batch size selection works", async ({ page }) => {
    const control = page.getByRole("combobox").filter({
      has: page.getByRole("option", {
        name: "50 Records",
        exact: true,
      }),
    });

    await control.selectOption("10");
    await expect(control).toHaveValue("10");

    await control.selectOption("100");
    await expect(control).toHaveValue("100");
  });

  test("manual simulation sends correct parameters", async ({ page }) => {
    await page.route("**/api/simulate?*", async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          total: 10,
          malicious: 10,
          anomalies: 5,
          results: [],
        },
      });
    });

    await page.getByRole("combobox").filter({
      has: page.getByRole("option", {
        name: "Mixed Traffic",
        exact: true,
      }),
    }).selectOption("malicious");

    await page.getByRole("combobox").filter({
      has: page.getByRole("option", {
        name: "50 Records",
        exact: true,
      }),
    }).selectOption("10");

    const requestPromise = page.waitForRequest((request) => {
      return (
        request.url().includes("/api/simulate") &&
        request.method() === "POST"
      );
    });

    await page.getByRole("button", {
      name: "Simulate Traffic",
      exact: true,
    }).click();

    const request = await requestPromise;
    const url = new URL(request.url());

    expect(url.searchParams.get("count")).toBe("10");
    expect(url.searchParams.get("traffic")).toBe("malicious");

    await expect(
      page.getByRole("button", {
        name: "Simulate Traffic",
        exact: true,
      })
    ).toBeEnabled();
  });

  test("automatic monitoring starts and pauses", async ({ page }) => {
    await page.route("**/api/simulate?*", async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          total: 50,
          malicious: 15,
          anomalies: 5,
          results: [],
        },
      });
    });

    await expect(
      page.getByText("Simulation Paused", { exact: true })
    ).toBeVisible();

    await page.getByRole("button", {
      name: "Start Monitoring",
    }).click();

    await expect(
      page.getByText("Simulation Active", { exact: true })
    ).toBeVisible();

    await expect(
      page.getByRole("button", {
        name: "Simulate Traffic",
      })
    ).toBeDisabled();

    await page.getByRole("button", {
      name: "Pause Monitoring",
    }).click();

    await expect(
      page.getByText("Simulation Paused", { exact: true })
    ).toBeVisible();
  });

  test("backend failure displays an error message", async ({ page }) => {
    await page.route("**/api/dashboard", async (route) => {
      await route.fulfill({
        status: 503,
        json: {
          detail: "Service unavailable",
        },
      });
    });

    await page.reload();

    await expect(
      page.getByText("Unable to connect to the backend.", {
        exact: true,
      })
    ).toBeVisible();
  });
});
