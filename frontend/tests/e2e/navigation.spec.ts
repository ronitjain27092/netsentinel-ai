
import { test, expect } from "@playwright/test";

const routes = [
  { name: "Overview", path: "/" },
  { name: "Threat Alerts", path: "/alerts" },
  { name: "Network", path: "/network" },
  { name: "AI Models", path: "/models" },
  { name: "Analysis", path: "/analysis" },
];

test.describe("Application navigation", () => {
  test("application loads successfully", async ({ page }) => {
    const response = await page.goto("/");

    expect(response?.status()).toBe(200);

    await expect(
      page.getByRole("heading", {
        name: "Security Overview",
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByRole("navigation", {
        name: "Main navigation",
      })
    ).toBeVisible();
  });

  for (const route of routes) {
    test(`${route.name} navigation works`, async ({ page }) => {
      // Start from a different route to verify real navigation.
      await page.goto(
        route.path === "/" ? "/models" : "/"
      );

      const navigation = page.getByRole("navigation", {
        name: "Main navigation",
      });

      const link = navigation.getByRole("link", {
        name: route.name,
        exact: true,
      });

      await expect(link).toBeVisible();

      await link.click();

      await expect(page).toHaveURL(route.path);

      await expect(link).toHaveAttribute(
        "aria-current",
        "page"
      );
    });

    test(`${route.name} supports direct access`, async ({ page }) => {
      const response = await page.goto(route.path);

      expect(response?.status()).toBe(200);

      await expect(
        page.getByRole("navigation", {
          name: "Main navigation",
        })
      ).toBeVisible();

      await expect(
        page
          .getByRole("navigation", {
            name: "Main navigation",
          })
          .getByRole("link", {
            name: route.name,
            exact: true,
          })
      ).toHaveAttribute("aria-current", "page");
    });
  }

  test("browser back navigation works", async ({ page }) => {
    await page.goto("/");

    await page
      .getByRole("navigation", {
        name: "Main navigation",
      })
      .getByRole("link", {
        name: "AI Models",
        exact: true,
      })
      .click();

    await expect(page).toHaveURL("/models");

    await page.goBack();

    await expect(page).toHaveURL("/");

    await expect(
      page.getByRole("heading", {
        name: "Security Overview",
        exact: true,
      })
    ).toBeVisible();
  });
});
