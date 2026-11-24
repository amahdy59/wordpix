const { chromium } = require("playwright");
const fs = require("fs");

async function run() {
  const browser = await chromium.launch({
    headless: true,
    args: [
      "--disable-blink-features=AutomationControlled",
      "--no-sandbox"
    ]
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

  console.log("Navigating...");
  await page.goto("https://www.figma.com/slides/VYDjIBBKS9g9pDpbuOZe8M", {
    waitUntil: "commit",
    timeout: 60000
  });

  console.log("Waiting 12 seconds for canvas and UI...");
  await page.waitForTimeout(12000);

  // Take screenshot 1
  await page.screenshot({ path: "scripts/step1_initial.png" });
  console.log("Step 1 screenshot saved.");

  // Check what modal or dialog is open
  const modalInfo = await page.evaluate(() => {
    const dialogs = Array.from(document.querySelectorAll('[role="dialog"], [class*="modal"], [class*="dialog"], [class*="captcha" i], [class*="verification" i]')).map(el => ({
      text: el.innerText,
      className: el.className,
      html: el.outerHTML.slice(0, 300)
    }));
    return dialogs;
  });
  console.log("Dialogs found:", JSON.stringify(modalInfo, null, 2));

  // Try finding the Verify button and clicking it
  const verifyButton = await page.$('button:has-text("Verify")');
  if (verifyButton) {
    console.log("Clicking Verify button...");
    await verifyButton.click();
    console.log("Clicked! Waiting 8 seconds...");
    await page.waitForTimeout(8000);
    await page.screenshot({ path: "scripts/step2_after_click.png" });
    console.log("Step 2 screenshot saved.");
  } else {
    console.log("No Verify button found directly with locator.");
  }

  // Let's also inspect the left sidebar slides list!
  const sidebarInfo = await page.evaluate(() => {
    // find all slide elements or thumbnails in the sidebar
    const elements = Array.from(document.querySelectorAll('*')).filter(el => {
      const label = el.getAttribute('aria-label') || '';
      const testid = el.getAttribute('data-testid') || '';
      return label.toLowerCase().includes('slide') || testid.toLowerCase().includes('slide');
    });
    return elements.slice(0, 30).map(el => ({
      tag: el.tagName,
      ariaLabel: el.getAttribute('aria-label'),
      testid: el.getAttribute('data-testid'),
      text: el.innerText?.slice(0, 100),
      rect: el.getBoundingClientRect()
    }));
  });
  console.log("Sidebar elements:", JSON.stringify(sidebarInfo, null, 2));

  await browser.close();
}

run().catch(console.error);
