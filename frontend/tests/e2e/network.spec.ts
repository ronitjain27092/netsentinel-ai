
import { test, expect } from "@playwright/test";

const dashboardData = {
  total_traffic: 250,
  benign_traffic: 180,
  malicious_traffic: 70,
  anomalies: 25,
  critical_alerts: 15,
  average_risk: 35.5,
  average_inference_ms: 12.5,
  threat_distribution: {
    BENIGN: 180,
    DDoS: 50,
    PortScan: 20,
  },
  severity_distribution: {
    normal: 180,
    critical: 15,
    high: 55,
  },
  recent_activity: [],
};

test.describe("Network Topology functionality", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/api/dashboard", async (route) => {
      await route.fulfill({
        status: 200,
        json: dashboardData,
      });
    });

    await page.goto("/network");

    await expect(
      page.getByRole("heading", {
        name: "Network Infrastructure",
        exact: true,
      })
    ).toBeVisible();
  });

  test("network topology page loads successfully", async ({ page }) => {
    await expect(
      page.getByRole("heading", {
        name: "Network Topology",
        exact: true,
      })
    ).toBeVisible();

    await expect(page).toHaveURL("/network");

    await expect(
      page.getByText(/Simulation Mode/)
    ).toBeVisible();
  });

  test("network statistics display correct values", async ({ page }) => {
    for (const title of [
      "Illustrative Nodes",
      "Processed Traffic",
      "Detected Threats",
    ]) {
      await expect(
        page.getByText(title, { exact: true })
      ).toBeVisible();
    }

    for (const value of ["8", "250", "70"]) {
      await expect(
        page.getByRole("heading", {
          name: value,
          exact: true,
        })
      ).toBeVisible();
    }
  });

  test("all eight infrastructure nodes are rendered", async ({ page }) => {
    const nodes = page.locator(".react-flow__node");

    await expect(nodes).toHaveCount(8);

    for (const id of [
      "internet",
      "firewall",
      "switch",
      "server",
      "database",
      "workstations",
      "ai",
      "alerts",
    ]) {
      await expect(
        nodes.filter({
          has: page.locator(`[data-id="${id}"]`),
        })
      ).toHaveCount(0);

      await expect(
        page.locator(
          `.react-flow__node[data-id="${id}"]`
        )
      ).toBeVisible();
    }
  });

  test("all seven network connections are rendered", async ({ page }) => {
    await expect(
      page.locator(".react-flow__edge")
    ).toHaveCount(7);

    await expect(
      page.locator(".react-flow__edge.animated")
    ).toHaveCount(7);
  });

  test("selecting firewall displays device information", async ({ page }) => {
    const firewall = page.locator(
      '.react-flow__node[data-id="firewall"]'
    );

    await firewall.getByText("Firewall", {
      exact: true,
    }).click();

    await expect(
      page.getByRole("heading", {
        name: "Device Information",
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByRole("heading", {
        name: "Firewall",
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByText("Example IP Address", {
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByText("192.168.1.1", {
        exact: true,
      })
    ).toHaveCount(2);
  });

  test("device details can be switched and closed", async ({ page }) => {
    await page.locator(
      '.react-flow__node[data-id="firewall"]'
    ).getByText("Firewall", {
      exact: true,
    }).click();

    await expect(
      page.getByRole("heading", {
        name: "Firewall",
        exact: true,
      })
    ).toBeVisible();

    await page.locator(
      '.react-flow__node[data-id="server"]'
    ).getByText("Web Server", {
      exact: true,
    }).click();

    await expect(
      page.getByRole("heading", {
        name: "Web Server",
        exact: true,
      })
    ).toBeVisible();

    await page.getByRole("button", {
      name: "Close device details",
      exact: true,
    }).click();

    await expect(
      page.getByRole("heading", {
        name: "Device Information",
        exact: true,
      })
    ).toHaveCount(0);
  });

  test("refresh updates network statistics", async ({ page }) => {
    await expect(
      page.getByRole("heading", {
        name: "250",
        exact: true,
      })
    ).toBeVisible();

    await page.route("**/api/dashboard", async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          ...dashboardData,
          total_traffic: 300,
          benign_traffic: 210,
          malicious_traffic: 90,
          threat_distribution: {
            BENIGN: 210,
            DDoS: 60,
            PortScan: 30,
          },
          severity_distribution: {
            normal: 210,
            critical: 15,
            high: 75,
          },
        },
      });
    });

    await page.getByRole("button", {
      name: "Refresh",
      exact: true,
    }).click();

    await expect(
      page.getByRole("heading", {
        name: "300",
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByRole("heading", {
        name: "90",
        exact: true,
      })
    ).toBeVisible();
  });

  test("backend failure preserves topology and displays error", async ({ page }) => {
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
      page.getByText(
        "Unable to retrieve network statistics.",
        { exact: true }
      )
    ).toBeVisible();

    await expect(
      page.locator(".react-flow__node")
    ).toHaveCount(8);

    await expect(
      page.getByText(
        /threats are not attributed to individual devices/
      )
    ).toBeVisible();
  });
});
