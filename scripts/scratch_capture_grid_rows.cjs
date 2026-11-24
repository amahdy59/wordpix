const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const ROWS_DIR = "scripts/grid_rows";
fs.mkdirSync(ROWS_DIR, { recursive: true });

async function run() {
  const browser = await chromium.launch({
    executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    headless: false,
    args: ["--disable-blink-features=AutomationControlled"]
  });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });
  const page = await context.newPage();

  console.log("Navigating...");
  await page.goto("https://www.figma.com/slides/VYDjIBBKS9g9pDpbuOZe8M", {
    waitUntil: "domcontentloaded",
    timeout: 60000
  });

  await page.waitForTimeout(8000);

  // Switch to Grid View
  const gridBtn = page.getByRole("button", { name: /grid/i }).or(page.getByLabel(/grid/i));
  if (await gridBtn.count() > 0) {
    await gridBtn.first().click();
    await page.waitForTimeout(2000);
  }

  // Remove footer banner if present
  await page.evaluate(() => {
    const banners = document.querySelectorAll('[class*="banner" i], [class*="footer" i]');
    banners.forEach(b => b.remove());
  });

  // Focus canvas
  await page.mouse.click(960, 500);
  await page.waitForTimeout(500);

  // Home to top
  await page.keyboard.press("Home");
  await page.waitForTimeout(1000);

  // Take 10 scroll screenshots down the grid
  for (let i = 1; i <= 10; i++) {
    const filePath = path.join(ROWS_DIR, `grid_scroll_${String(i).padStart(2, '0')}.png`);
    await page.screenshot({ path: filePath });
    console.log(`Saved ${filePath}`);

    // Scroll down with mouse wheel in center
    await page.mouse.move(960, 500);
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(1500);
  }

  await browser.close();
}

run().catch(console.error);
