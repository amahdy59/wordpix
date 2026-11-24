const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const SLIDES_DIR = "scripts/slide_screenshots";
fs.mkdirSync(SLIDES_DIR, { recursive: true });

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

  // Click on slide 2 directly in filmstrip
  const s2 = await page.$('button[aria-label="Slide 2"], button:has-text("2")');
  if (s2) {
    await s2.click();
    await page.waitForTimeout(1000);
  }

  // Focus center canvas
  await page.mouse.click(800, 400);
  await page.waitForTimeout(500);

  for (let s = 2; s <= 6; s++) {
    const filename = path.join(SLIDES_DIR, `slide_${String(s).padStart(2, '0')}.png`);
    await page.screenshot({ path: filename });
    console.log(`Saved ${filename}`);

    // Go to next slide
    await page.keyboard.press("PageDown");
    await page.waitForTimeout(800);
  }

  await browser.close();
}

run().catch(console.error);
