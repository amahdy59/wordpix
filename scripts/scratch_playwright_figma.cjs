const { chromium } = require("playwright");
const fs = require("fs");

async function run() {
  const browser = await chromium.launch({
    headless: true,
    args: ["--disable-blink-features=AutomationControlled"]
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

  const allResponses = [];

  page.on("response", async res => {
    const url = res.url();
    const contentType = res.headers()["content-type"] || "";
    const status = res.status();
    
    // capture image URLs or figma metadata/data
    if (url.includes("figma") || contentType.includes("image") || contentType.includes("json")) {
      let preview = "";
      if (contentType.includes("json")) {
        try {
          const json = await res.json();
          preview = JSON.stringify(json).slice(0, 200);
          if (url.includes("file_metadata")) {
            fs.writeFileSync("scripts/file_metadata.json", JSON.stringify(json, null, 2));
          }
        } catch (e) {}
      }
      allResponses.push({ url, status, contentType, preview });
    }
  });

  console.log("Navigating...");
  await page.goto("https://www.figma.com/slides/VYDjIBBKS9g9pDpbuOZe8M", {
    waitUntil: "domcontentloaded",
    timeout: 30000
  });

  await page.waitForTimeout(10000);

  fs.writeFileSync("scripts/responses.json", JSON.stringify(allResponses, null, 2));

  // Also evaluate DOM structure, slide titles, canvas, etc.
  const domInfo = await page.evaluate(() => {
    const slides = Array.from(document.querySelectorAll('[data-testid*="slide"], [class*="slide"], [role="tab"], [aria-label*="slide" i]')).map(el => ({
      tagName: el.tagName,
      className: el.className,
      ariaLabel: el.getAttribute('aria-label'),
      text: el.innerText?.slice(0, 100),
      testid: el.getAttribute('data-testid')
    }));
    const canvases = Array.from(document.querySelectorAll('canvas')).map(c => ({
      width: c.width,
      height: c.height,
      className: c.className
    }));
    const images = Array.from(document.querySelectorAll('img')).map(img => ({
      src: img.src,
      alt: img.alt,
      width: img.width,
      height: img.height
    }));
    return { slides, canvases, images, title: document.title };
  });

  console.log("DOM Info:", JSON.stringify(domInfo, null, 2));

  await browser.close();
}

run().catch(console.error);
