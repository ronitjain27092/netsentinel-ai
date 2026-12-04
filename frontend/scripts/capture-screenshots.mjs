
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const outputDirectory = resolve("../docs/screenshots");

await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch({
  headless: true,
});

const page = await browser.newPage({
  viewport: {
    width: 1920,
    height: 1080,
  },
  deviceScaleFactor: 1,
});

const pages = [
  { route: "/", name: "dashboard" },
  { route: "/alerts", name: "threat-alerts" },
  { route: "/network", name: "network-topology" },
  { route: "/models", name: "ai-models" },
  { route: "/analysis", name: "csv-analyzer" },
  { route: "/settings", name: "settings" },
];

try {
  for (const item of pages) {
    await page.goto(
      `http://localhost:3000${item.route}`,
      { waitUntil: "domcontentloaded" }
    );

    await page.evaluate(() => document.fonts.ready);

    await page.waitForTimeout(2500);

    await page.screenshot({
      path: resolve(
        outputDirectory,
        `${item.name}.png`
      ),
      fullPage: true,
      animations: "disabled",
    });

    console.log(`Captured: ${item.name}.png`);
  }
} finally {
  await browser.close();
}

console.log("Screenshot capture complete.");
