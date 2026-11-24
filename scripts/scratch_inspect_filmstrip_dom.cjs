const { chromium } = require("playwright");
const fs = require("fs");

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

  // Inspect the left sidebar DOM
  const filmstripData = await page.evaluate(() => {
    // Find the left filmstrip container
    const sidebar = document.querySelector('[class*="filmstrip" i], [class*="leftPanel" i], [class*="thumbnail" i]') || document.body;
    
    // Look for all text or span or div elements with text inside the filmstrip
    const elementsWithText = Array.from(sidebar.querySelectorAll('*')).filter(el => {
      const t = el.innerText || '';
      return t.length > 5 && (t.includes('·') || t.includes('humidity') || t.includes('climbing') || t.includes('sentence'));
    });

    return elementsWithText.map(el => ({
      tagName: el.tagName,
      className: el.className,
      text: el.innerText
    }));
  });

  console.log("Filmstrip data found:", filmstripData);
  await browser.close();
}

run().catch(console.error);
