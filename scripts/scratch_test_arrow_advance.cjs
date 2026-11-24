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

  console.log("Navigating to Figma Slides...");
  await page.goto("https://www.figma.com/slides/VYDjIBBKS9g9pDpbuOZe8M", {
    waitUntil: "domcontentloaded",
    timeout: 60000
  });

  await page.waitForTimeout(8000);

  // Click on slide 1 in the filmstrip to ensure focus
  const btn1 = page.locator('button').filter({ hasText: /^1$/ }).first();
  await btn1.click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "scripts/test_arrow_1.png" });
  console.log("Slide 1 captured");

  // Press ArrowDown or ArrowRight or PageDown
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "scripts/test_arrow_2.png" });
  console.log("After ArrowDown captured");

  await page.keyboard.press("PageDown");
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "scripts/test_arrow_3.png" });
  console.log("After PageDown captured");

  await browser.close();
}

run().catch(console.error);
