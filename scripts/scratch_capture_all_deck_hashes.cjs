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

  const allOrderedHashes = [];
  const seen = new Set();

  page.on("request", req => {
    const url = req.url();
    if (url.includes("image/batch") || url.includes("images/batch")) {
      try {
        const body = JSON.parse(req.postData() || "{}");
        if (body.sha1s && body.sha1s.length > 0) {
          let added = 0;
          for (const sha of body.sha1s) {
            if (!seen.has(sha)) {
              seen.add(sha);
              allOrderedHashes.push(sha);
              added++;
            }
          }
          console.log(`[Batch] +${added} hashes. Total captured: ${allOrderedHashes.length}`);
        }
      } catch (e) {}
    }
  });

  console.log("Navigating...");
  await page.goto("https://www.figma.com/slides/VYDjIBBKS9g9pDpbuOZe8M", {
    waitUntil: "domcontentloaded",
    timeout: 60000
  });

  await page.waitForTimeout(6000);

  // Scroll filmstrip down to trigger all image batches
  console.log("Scrolling filmstrip...");
  for (let i = 0; i < 40; i++) {
    await page.mouse.move(100, 300);
    await page.mouse.wheel(0, 2000);
    await page.waitForTimeout(300);
  }

  console.log("Final captured hashes from batches:", allOrderedHashes.length);
  fs.writeFileSync("scripts/captured_slide_hashes.json", JSON.stringify(allOrderedHashes, null, 2));

  // Also check total slide buttons in DOM
  const totalSlides = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button')).filter(b => /^\d+$/.test(b.innerText.trim()));
    return buttons.map(b => parseInt(b.innerText.trim(), 10)).sort((a,b) => a-b);
  });
  console.log("Slide numbers found in DOM:", totalSlides.length > 0 ? `${totalSlides[0]} to ${totalSlides[totalSlides.length - 1]} (total: ${totalSlides.length})` : "none");

  await browser.close();
}

run().catch(console.error);
