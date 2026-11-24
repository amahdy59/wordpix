const { chromium } = require("playwright");

async function run() {
  const browser = await chromium.launch({
    executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    headless: false,
    args: ["--disable-blink-features=AutomationControlled"]
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const page = await context.newPage();

  console.log("Navigating to Figma slides with Edge (headless: false)...");
  await page.goto("https://www.figma.com/slides/VYDjIBBKS9g9pDpbuOZe8M", {
    waitUntil: "domcontentloaded",
    timeout: 60000
  });

  console.log("Waiting 10s...");
  await page.waitForTimeout(10000);

  await page.screenshot({ path: "scripts/edge_headful.png" });
  console.log("Screenshot saved to scripts/edge_headful.png");

  const title = await page.title();
  console.log("Page title:", title);

  await browser.close();
}

run().catch(console.error);
