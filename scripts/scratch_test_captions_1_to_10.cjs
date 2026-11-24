const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const CAPTIONS_DIR = "scripts/test_captions";
fs.mkdirSync(CAPTIONS_DIR, { recursive: true });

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

  // Remove footer banner if present
  await page.evaluate(() => {
    const banners = document.querySelectorAll('[class*="banner" i], [class*="footer" i]');
    banners.forEach(b => b.remove());
  });

  for (let s = 1; s <= 10; s++) {
    const btn = page.locator('button').filter({ hasText: new RegExp(`^${s}$`) }).first();
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    await page.waitForTimeout(600);

    const filename = path.join(CAPTIONS_DIR, `caption_${String(s).padStart(2, '0')}.png`);
    await page.screenshot({
      path: filename,
      clip: { x: 260, y: 640, width: 1100, height: 120 }
    });
    console.log(`Saved ${filename}`);
  }

  await browser.close();
}

run().catch(console.error);
