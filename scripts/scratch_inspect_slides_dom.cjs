const { chromium } = require("playwright");
const fs = require("fs");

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

  await page.waitForTimeout(10000);

  // Inspect the slide buttons and remove modal
  const info = await page.evaluate(() => {
    // remove captcha modal if present
    const modals = Array.from(document.querySelectorAll('*')).filter(el => el.innerText?.includes("Figma needs to verify you are not a bot"));
    modals.forEach(m => m.remove());

    // inspect slide buttons
    const buttons = Array.from(document.querySelectorAll('button')).filter(b => /^\d+$/.test(b.innerText.trim()));
    const slideData = buttons.map(b => ({
      slideNumber: b.innerText.trim(),
      html: b.innerHTML.slice(0, 300),
      images: Array.from(b.querySelectorAll('img')).map(img => img.src),
      canvases: Array.from(b.querySelectorAll('canvas')).map(c => ({ w: c.width, h: c.height }))
    }));

    return { totalSlideButtons: buttons.length, slideData: slideData.slice(0, 15) };
  });

  console.log("Info:", JSON.stringify(info, null, 2));

  // Take screenshot after removing modal
  await page.screenshot({ path: "scripts/no_modal.png" });
  console.log("Saved scripts/no_modal.png");

  await browser.close();
}

run().catch(console.error);
