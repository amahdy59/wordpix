const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const OUT_DIR = "scripts/all_42_slides";
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

async function run() {
  const userDataDir = path.join(process.cwd(), "scripts", ".edge_profile_test");
  const browser = await chromium.launchPersistentContext(userDataDir, {
    executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    headless: false,
    viewport: { width: 1440, height: 900 },
    args: [
      "--disable-blink-features=AutomationControlled",
      "--no-first-run",
      "--no-default-browser-check"
    ]
  });

  const page = browser.pages()[0] || await browser.newPage();

  console.log("Navigating to Figma deck...");
  await page.goto("https://www.figma.com/slides/VYDjIBBKS9g9pDpbuOZe8M", {
    waitUntil: "domcontentloaded",
    timeout: 60000
  });

  console.log("Waiting 8s for Figma Slides UI...");
  await page.waitForTimeout(8000);

  // Click slide 1 button in filmstrip
  const btn1 = page.locator('button').filter({ hasText: /^1$/ }).first();
  await btn1.click();
  await page.waitForTimeout(1000);

  for (let s = 1; s <= 42; s++) {
    const filename = path.join(OUT_DIR, `slide_${String(s).padStart(2, '0')}.png`);
    await page.screenshot({ path: filename });
    console.log(`Saved slide ${s}/42: ${filename}`);

    if (s < 42) {
      await page.keyboard.press("ArrowDown");
      await page.waitForTimeout(1000);
    }
  }

  await browser.close();
  console.log("Done capturing all 42 slides!");
}

run().catch(console.error);
