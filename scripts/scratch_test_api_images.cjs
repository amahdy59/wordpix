const { loadEnv } = require("./lib/env.cjs");
loadEnv();

async function run() {
  const token = process.env.Figma_token || process.env.FIGMA_TOKEN || process.env.Figma_token_download;
  const fileKey = "VYDjIBBKS9g9pDpbuOZe8M";

  const eps = [
    `https://api.figma.com/v1/files/${fileKey}/images`,
    `https://api.figma.com/v1/files/${fileKey}/nodes?ids=0:1`,
    `https://api.figma.com/v1/images/${fileKey}?ids=0:1`,
    `https://api.figma.com/v1/files/${fileKey}?geometry=paths`,
  ];

  for (const ep of eps) {
    try {
      const res = await fetch(ep, {
        headers: { "X-Figma-Token": token }
      });
      console.log(`[${res.status}] ${ep}`);
      const text = await res.text();
      console.log(`Response: ${text.slice(0, 300)}\n`);
    } catch (e) {
      console.log(`[ERR] ${ep}: ${e.message}`);
    }
  }
}

run().catch(console.error);
