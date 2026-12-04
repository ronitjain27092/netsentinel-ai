
import { test, expect } from "@playwright/test";

const health = {
  status: "healthy",
  models_loaded: true,
  demo_available: true,
  timestamp: "2026-12-05T10:00:00Z",
};

const database = {
  engine: "SQLite",
  persistent_storage: true,
  database_size_kb: 256.5,
  total_predictions: 500,
  source_distribution: {
    simulation: 300,
    batch: 150,
    api: 50,
  },
  oldest_prediction: "2026-12-01T10:00:00Z",
  latest_prediction: "2026-12-05T10:00:00Z",
};

test.describe("Settings functionality", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/api/health", async (route) => {
      await route.fulfill({
        status: 200,
        json: health,
      });
    });

    await page.route(
      "**/api/database/stats",
      async (route) => {
        await route.fulfill({
          status: 200,
          json: database,
        });
      }
    );

    await page.goto("/settings");

    await expect(
      page.getByRole("button", {
        name: "Refresh System",
        exact: true,
      })
    ).toBeEnabled();
  });

  test("Settings page loads successfully", async ({ page }) => {
    await expect(
      page.getByRole("heading", {
        name: "Settings",
        exact: true,
      })
    ).toBeVisible();

    await expect(page).toHaveURL(/\/settings$/);
  });

  test("Settings sidebar navigation works", async ({ page }) => {
    await page.goto("/");

    const navigation = page.getByRole("navigation", {
      name: "Main navigation",
    });

    const link = navigation.getByRole("link", {
      name: "Settings",
      exact: true,
    });

    await link.click();

    await expect(page).toHaveURL(/\/settings$/);

    await expect(link).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  test("backend services are operational", async ({ page }) => {
    const section = page.locator("section").filter({
      has: page.getByRole("heading", {
        name: "Backend Services",
        exact: true,
      }),
    });

    await expect(
      section.getByText("Operational", {
        exact: true,
      })
    ).toHaveCount(3);

    await expect(
      section.getByText("FastAPI", {
        exact: true,
      })
    ).toBeVisible();
  });

  test("database engine and storage are displayed", async ({ page }) => {
    const section = page.locator("section").filter({
      has: page.getByRole("heading", {
        name: "Database Information",
        exact: true,
      }),
    });

    await expect(
      section.getByText("SQLite", {
        exact: true,
      })
    ).toBeVisible();

    await expect(
      section.getByText("Operational", {
        exact: true,
      })
    ).toBeVisible();

    await expect(
      section.getByText("256.50 KB", {
        exact: true,
      })
    ).toBeVisible();

    await expect(
      section.getByText("500", {
        exact: true,
      })
    ).toBeVisible();
  });

  test("prediction sources display correct counts", async ({ page }) => {
    const section = page.locator("section").filter({
      has: page.getByRole("heading", {
        name: "Database Information",
        exact: true,
      }),
    });

    for (const [source, count] of Object.entries(
      database.source_distribution
    )) {
      await expect(
        section.getByText(source, {
          exact: true,
        })
      ).toBeVisible();

      await expect(
        section.getByText(String(count), {
          exact: true,
        })
      ).toBeVisible();
    }
  });

  test("AI detection configuration is displayed", async ({ page }) => {
    const section = page.locator("section").filter({
      has: page.getByRole("heading", {
        name: "AI Detection Configuration",
        exact: true,
      }),
    });

    for (const value of [
      "XGBoost",
      "Isolation Forest",
      "70",
      "15",
      "CIC-IDS2017",
      "StandardScaler",
      "Macro F1 Score",
    ]) {
      await expect(
        section.getByText(value, {
          exact: true,
        })
      ).toBeVisible();
    }
  });


  test("application configuration is displayed", async ({ page }) => {
    const section = page.locator("section").filter({
      has: page.getByRole("heading", {
        name: "Application Configuration",
        exact: true,
      }),
    });

    const expectedConfiguration = [
      ["Application", "NetSentinel AI"],
      ["Version", "1.0.0"],
      ["Frontend", "Next.js"],
      ["Language", "TypeScript / Python"],
      ["Interface", "Dark Mode"],
      ["Application Mode", "Local"],
      ["Dashboard Refresh", "5 seconds"],
      ["Automatic Monitoring", "Enabled"],
      ["Simulation Batch Limit", "100 records"],
      ["CSV Analysis", "Enabled"],
      ["CSV Batch Size", "100 records"],
      ["Maximum CSV Records", "10,000"],
      ["Maximum CSV Size", "20 MB"],
    ];

    for (const [label, value] of expectedConfiguration) {
      const row = section
        .getByText(label, { exact: true })
        .locator("..");

      await expect(
        row.getByText(value, { exact: true })
      ).toBeVisible();
    }
  });

  test("historical testing milestone is displayed", async ({ page }) => {
    const section = page.locator("section").filter({
      has: page.getByRole("heading", {
        name: "Development and Testing",
        exact: true,
      }),
    });

   for (const value of [
    "155",
    "74",
    "229",
    "98%",
    ]) {
      await expect(
        section.getByText(value, {
          exact: true,
        })
      ).toBeVisible();
    }

    await expect(
      section.getByText(
        /These are not live test results/
      )
    ).toBeVisible();
  });

  test("system limitations are disclosed", async ({ page }) => {
    await expect(
      page.getByRole("heading", {
        name: "System Limitations",
        exact: true,
      })
    ).toBeVisible();

    for (const limitation of [
      /not a production intrusion detection system/,
      /Live packet capture is not implemented/,
      /not attributed to individual devices/,
      /Authentication and production-grade access controls are not implemented/,
      /Configuration values displayed here are read-only/,
    ]) {
      await expect(
        page.getByText(limitation)
      ).toBeVisible();
    }
  });

  test("API documentation link is configured correctly", async ({ page }) => {
    const link = page.getByRole("link", {
      name: "Open API Documentation",
      exact: true,
    });

    await expect(link).toHaveAttribute(
      "href",
      /\/docs$/
    );

    await expect(link).toHaveAttribute(
      "target",
      "_blank"
    );
  });

  test("refresh retrieves updated database statistics", async ({ page }) => {
    await page.route(
      "**/api/database/stats",
      async (route) => {
        await route.fulfill({
          status: 200,
          json: {
            ...database,
            total_predictions: 750,
            source_distribution: {
              simulation: 550,
              batch: 150,
              api: 50,
            },
          },
        });
      }
    );

    await page.getByRole("button", {
      name: "Refresh System",
      exact: true,
    }).click();

    await expect(
      page.getByText("750", {
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByText("550", {
        exact: true,
      })
    ).toBeVisible();
  });

  test("partial backend failure is handled gracefully", async ({ page }) => {
    await page.route(
      "**/api/database/stats",
      async (route) => {
        await route.fulfill({
          status: 503,
          json: {
            detail: "Database unavailable",
          },
        });
      }
    );

    await page.getByRole("button", {
      name: "Refresh System",
      exact: true,
    }).click();

    await expect(
    page.getByRole("alert").filter({
    hasText: "Some system information could not be retrieved.",
    })
    ).toBeVisible();

    const backendSection = page.locator("section").filter({
      has: page.getByRole("heading", {
        name: "Backend Services",
        exact: true,
      }),
    });

    await expect(
      backendSection.getByText("Operational", {
        exact: true,
      })
    ).toHaveCount(3);

    const databaseSection = page.locator("section").filter({
      has: page.getByRole("heading", {
        name: "Database Information",
        exact: true,
      }),
    });

    await expect(
      databaseSection.getByText("Unavailable", {
        exact: true,
      }).first()
    ).toBeVisible();

    await expect(
      page.getByRole("button", {
        name: "Refresh System",
        exact: true,
      })
    ).toBeEnabled();
  });
});
