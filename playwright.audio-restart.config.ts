import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
export default defineConfig({
  ...base,
  testIgnore: [],
  testMatch: /audio-restart.spec.ts/,
  workers: 1,
  retries: 0,
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  reporter: "list",
  outputDir: "output/audio-restart",
  use: { ...base.use, serviceWorkers: "allow" },
});
