import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";
export default defineConfig({
  ...base,
  testIgnore: [],
  testMatch: /app-matrix.spec.ts/,
  reporter: [["list"], ["json", { outputFile: "output/app-matrix/results.json" }]],
  outputDir: "output/app-matrix/screenshots",
  use: {
    ...base.use,
    baseURL: `http://localhost:${process.env.WORDPIX_E2E_PORT ?? "6173"}/wordpix/`,
    reducedMotion: "reduce",
  },
  projects: [
    { name: "desktop-chrome", use: { ...devices["Desktop Chrome"] } },
    { name: "android-chrome", use: { ...devices["Pixel 5"] } },
    { name: "desktop-firefox", use: { ...devices["Desktop Firefox"] } },
    {
      name: "mobile-firefox",
      use: { browserName: "firefox", viewport: { width: 390, height: 844 }, hasTouch: true },
    },
    { name: "desktop-webkit", use: { ...devices["Desktop Safari"] } },
    { name: "iphone-webkit", use: { ...devices["iPhone 13"] } },
  ],
});
