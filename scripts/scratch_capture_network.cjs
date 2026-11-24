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

  const requests = [];
  const responses = [];
  const wsMessages = [];

  page.on("request", req => {
    requests.push({ url: req.url(), method: req.method(), postData: req.postData() });
  });

  page.on("response", async res => {
    const url = res.url();
    const contentType = res.headers()["content-type"] || "";
    if (url.includes("figma") && (contentType.includes("json") || contentType.includes("text") || url.includes("realtime") || url.includes("batch"))) {
      try {
        const text = await res.text();
        responses.push({ url, status: res.status(), body: text.slice(0, 1000) });
      } catch (e) {}
    }
  });

  page.on("websocket", ws => {
    console.log("WebSocket opened:", ws.url());
    ws.on("framereceived", frame => {
      const payload = frame.payload.toString();
      if (payload.length > 0) {
        wsMessages.push({ type: "received", length: payload.length, preview: payload.slice(0, 300) });
      }
    });
  });

  console.log("Navigating...");
  await page.goto("https://www.figma.com/slides/VYDjIBBKS9g9pDpbuOZe8M", {
    waitUntil: "domcontentloaded",
    timeout: 60000
  });

  console.log("Waiting 10s...");
  await page.waitForTimeout(10000);

  fs.writeFileSync("scripts/ws_messages.json", JSON.stringify(wsMessages, null, 2));
  fs.writeFileSync("scripts/all_requests.json", JSON.stringify(requests.filter(r => r.url.includes("figma")), null, 2));
  fs.writeFileSync("scripts/all_responses.json", JSON.stringify(responses, null, 2));
  console.log("Captured WS messages:", wsMessages.length);
  console.log("Captured responses:", responses.length);

  await browser.close();
}

run().catch(console.error);
