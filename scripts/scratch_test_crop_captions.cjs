const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const CAPTIONS_DIR = "scripts/captions";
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

  await page.waitForTimeout(6000);

  // Focus center canvas
  await page.mouse.click(800, 400);
  await page.waitForTimeout(500);

  // Go to slide 1
  await page.keyboard.press("Home");
  await page.waitForTimeout(500);

  // For testing, let's step from slide 2 to 6
  for (let s = 2; s <= 6; s++) {
    await page.keyboard.press("PageDown");
    await page.waitForTimeout(600);

    // The slide caption bar is at approximately x: 260, y: 640, width: 1100, height: 100
    // Let's take a crop of that area
    const filename = path.join(CAPTIONS_DIR, `slide_${String(s).padStart(2, '0')}.png`);
    await page.screenshot({
      path: filename,
      clip: { x: 250, y: 620, width: 1150, height: 140 }
    });
    console.log(`Saved ${filename}`);
  }

  await browser.close();
}

run().catch(console.error);
