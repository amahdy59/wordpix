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

  // Click on slide 2 button in filmstrip
  const btn2 = page.locator('button').filter({ hasText: /^2$/ }).first();
  await btn2.click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "scripts/verify_slide_02.png" });
  console.log("Slide 2 verified");

  // Click on slide 3 button in filmstrip
  const btn3 = page.locator('button').filter({ hasText: /^3$/ }).first();
  await btn3.click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "scripts/verify_slide_03.png" });
  console.log("Slide 3 verified");

  // Click on slide 4 button in filmstrip
  const btn4 = page.locator('button').filter({ hasText: /^4$/ }).first();
  await btn4.click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "scripts/verify_slide_04.png" });
  console.log("Slide 4 verified");

  await browser.close();
}

run().catch(console.error);
