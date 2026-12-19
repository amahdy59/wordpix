import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const base = process.argv[2] ?? "http://localhost:6190/wordpix/";
const output = path.resolve(process.argv[3] ?? "output/performance-final");
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const results = [];
try {
  for (const language of ["en", "ar"]) {
    for (const device of ["desktop", "mobile"]) {
      for (const route of [
        "home",
        "learn",
        "library",
        "pronunciation/lesson-01",
        "learn/bathroom/study/learn/learn-essential",
      ]) {
        // A new context for every cold route. The warm run uses its HTTP cache.
        const context = await browser.newContext({
          viewport:
            device === "mobile" ? { width: 390, height: 844 } : { width: 1366, height: 900 },
          serviceWorkers: "block",
          reducedMotion: "reduce",
        });
        await context.addInitScript(
          (lang) => localStorage.setItem("wordpix:interface-lang", lang),
          language
        );
        const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        await cdp.send("Network.enable");
        await cdp.send("Performance.enable");
        if (device === "mobile") {
          await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
          await cdp.send("Network.emulateNetworkConditions", {
            offline: false,
            latency: 100,
            downloadThroughput: 200000,
            uploadThroughput: 93750,
          });
        }
        try {
          for (const run of ["cold", "warm"]) {
            await page.goto("about:blank");
            const start = performance.now();
            await page.goto(new URL("#/" + route, base).href, {
              waitUntil: "domcontentloaded",
              timeout: 120000,
            });
            await page
              .locator("main h1:visible,main h2:visible")
              .first()
              .waitFor({ timeout: 45000 });
            const usefulMilliseconds = Math.round(performance.now() - start);
            if (route.includes("learn-essential"))
              await page.locator('button[aria-label*="Toilet"]').first().waitFor();
            await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => undefined);
            const timing = await cdp.send("Performance.getMetrics");
            const resources = await page.evaluate(() =>
              performance.getEntriesByType("resource").map((entry) => ({
                name: new URL(entry.name).pathname.split("/").pop(),
                transfer: entry.transferSize,
                encoded: entry.encodedBodySize,
              }))
            );
            const scripts = resources.filter((entry) => entry.name.endsWith(".js"));
            const row = {
              language,
              device,
              route,
              run,
              usefulMilliseconds,
              measuredTransferBytes: resources.reduce((sum, entry) => sum + entry.transfer, 0),
              measuredJavaScriptBytes: scripts.reduce((sum, entry) => sum + entry.encoded, 0),
              scriptMilliseconds: Math.round(
                1000 *
                  (timing.metrics.find((metric) => metric.name === "ScriptDuration")?.value ?? 0)
              ),
              largestScripts: scripts.sort((a, b) => b.encoded - a.encoded).slice(0, 3),
            };
            results.push(row);
            await writeFile(
              path.join(output, "results.json"),
              JSON.stringify(
                {
                  base,
                  simulation:
                    "mobile uses 4x CPU slowdown, 100ms latency and 1.6Mbps download. Cross-origin resources without Timing-Allow-Origin may report zero transfer bytes.",
                  results,
                },
                null,
                2
              )
            );
            process.stdout.write(JSON.stringify(row) + "\n");
          }
        } finally {
          await context.close();
        }
      }
    }
  }
} finally {
  await browser.close();
}
