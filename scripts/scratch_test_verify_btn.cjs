const { chromium } = require("playwright");

async function run() {
  const browser = await chromium.launch({
    headless: true,
    args: ["--disable-blink-features=AutomationControlled", "--no-sandbox"]
  });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36",
    extraHTTPHeaders: {
      "Accept-Language": "en-US,en;q=0.9",
      "sec-ch-ua": '"Not(A:Brand";v="99", "Google Chrome";v="133", "Chromium";v="133"',
      "sec-ch-ua-mobile": "?0",
      "sec-ch-ua-platform": '"Windows"',
    }
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
  });

  console.log("Navigating to Figma slides...");
  await page.goto("https://www.figma.com/slides/VYDjIBBKS9g9pDpbuOZe8M", {
    waitUntil: "domcontentloaded",
    timeout: 60000
  });

  console.log("Waiting 10s for page hydration...");
  await page.waitForTimeout(10000);

  // Check what buttons exist on the page
  const buttons = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('button, a, [role="button"], div[class*="button" i]')).map(b => ({
      text: b.innerText,
      tag: b.tagName,
      className: b.className,
      rect: b.getBoundingClientRect()
    })).filter(b => b.text && b.text.trim().length > 0 && b.text.trim().length < 50);
  });
  console.log("Buttons found:", buttons);

  // Look for verify button
  const verifyBtn = page.getByRole("button", { name: "Verify" });
  const isVisible = await verifyBtn.isVisible().catch(() => false);
  console.log("Verify button isVisible:", isVisible);

  if (isVisible) {
    console.log("Clicking Verify...");
    await verifyBtn.click();
    console.log("Waiting 5s after click...");
    await page.waitForTimeout(5000);
    await page.screenshot({ path: "scripts/after_verify.png" });
    console.log("Screenshot after verify saved.");
  }

  await browser.close();
}

run().catch(console.error);
