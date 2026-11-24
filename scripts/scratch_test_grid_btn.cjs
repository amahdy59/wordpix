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

  await page.waitForTimeout(10000);

  // Look for Grid View button
  const gridBtn = page.getByRole("button", { name: /grid/i }).or(page.getByLabel(/grid/i));
  const count = await gridBtn.count();
  console.log("Grid button count:", count);
  if (count > 0) {
    await gridBtn.first().click();
    console.log("Clicked grid view! Waiting 3s...");
    await page.waitForTimeout(3000);
    await page.screenshot({ path: "scripts/real_grid_view.png" });
    console.log("Saved real_grid_view.png");
  }

  await browser.close();
}

run().catch(console.error);
