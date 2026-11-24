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

  await page.goto("https://www.figma.com/slides/VYDjIBBKS9g9pDpbuOZe8M", {
    waitUntil: "domcontentloaded",
    timeout: 60000
  });

  await page.waitForTimeout(6000);

  // Click slide 2
  const slide2 = await page.$('button[aria-label="Slide 2"], button:has-text("2")');
  if (slide2) await slide2.click();
  await page.waitForTimeout(2000);

  const foundText = await page.evaluate(() => {
    return {
      bodyIncludes: document.body.innerText.includes("Echoes fade"),
      bodyTextSnippet: document.body.innerText.slice(0, 1000)
    };
  });

  console.log("Found text result:", foundText);
  await browser.close();
}

run().catch(console.error);
