const { chromium } = require("playwright");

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

  // Zoom to fit: Shift + 1
  console.log("Pressing Shift+1 (Zoom to fit)...");
  await page.keyboard.press("Shift+Digit1");
  await page.waitForTimeout(3000);

  await page.screenshot({ path: "scripts/all_slides_grid.png" });
  console.log("Saved scripts/all_slides_grid.png");

  await browser.close();
}

run().catch(console.error);
