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

  // Click on Slide 2 button
  const slide2 = await page.$('button[aria-label="Slide 2"], button:has-text("2")');
  if (slide2) {
    console.log("Clicking slide 2...");
    await slide2.click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: "scripts/slide2_clicked.png" });
    console.log("Slide 2 clicked screenshot saved.");

    // Check presenter notes text
    const text = await page.evaluate(() => {
      const notesEl = document.querySelector('[class*="notes"], [class*="presenter"]');
      return notesEl ? notesEl.innerText : document.body.innerText;
    });
    console.log("Text in notes:", text);
  }

  // Also click Grid View
  const gridBtn = await page.$('[aria-label*="Grid" i], [data-testid*="grid" i], button:has(svg)');
  // Let's click at the grid view coordinates: x: 150, y: 24
  await page.mouse.click(150, 24);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: "scripts/grid_view.png" });
  console.log("Grid view screenshot saved.");

  await browser.close();
}

run().catch(console.error);
