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

  console.log("Navigating...");
  await page.goto("https://www.figma.com/slides/VYDjIBBKS9g9pDpbuOZe8M", {
    waitUntil: "domcontentloaded",
    timeout: 60000
  });

  await page.waitForTimeout(8000);

  // Let's test clicking buttons 2, 3, 4, 5
  for (let s = 2; s <= 5; s++) {
    const btn = page.locator(`button:has-text("${s}")`).first();
    console.log(`Clicking slide ${s}...`);
    await btn.click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `scripts/slide_${s}_test.png` });
    console.log(`Saved slide_${s}_test.png`);
  }

  await browser.close();
}

run().catch(console.error);
