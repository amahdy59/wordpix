const { chromium } = require("playwright");

async function run() {
  const browser = await chromium.launch({
    headless: true,
    channel: "msedge",
    args: [
      "--disable-blink-features=AutomationControlled",
      "--no-sandbox"
    ]
  });
  
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36 Edg/133.0.0.0"
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
  });

  console.log("Navigating to Figma slides with Edge...");
  await page.goto("https://www.figma.com/slides/VYDjIBBKS9g9pDpbuOZe8M", {
    waitUntil: "domcontentloaded",
    timeout: 30000
  });

  await page.waitForTimeout(5000);
  await page.screenshot({ path: "scripts/edge_test.png" });
  console.log("Screenshot saved.");

  // Check if verify button exists
  const verifyBtn = await page.$('button:has-text("Verify"), div:has-text("Verify")');
  if (verifyBtn) {
    console.log("Found verify button! Clicking...");
    await verifyBtn.click();
    await page.waitForTimeout(5000);
    await page.screenshot({ path: "scripts/after_verify_click.png" });
    console.log("Screenshot after click saved.");
  }

  await browser.close();
}

run().catch(console.error);
