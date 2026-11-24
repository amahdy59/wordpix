const { loadEnv } = require("./lib/env.cjs");
loadEnv();

async function run() {
  const token = process.env.FIGMA_TOKEN;
  const fileKey = "VYDjIBBKS9g9pDpbuOZe8M";
  
  const endpoints = [
    `https://www.figma.com/api/file_metadata/${fileKey}`,
    `https://api.figma.com/v1/files/${fileKey}`,
    `https://www.figma.com/api/files/${fileKey}`,
    `https://www.figma.com/api/slides/${fileKey}`,
    `https://www.figma.com/api/slides/${fileKey}/slides`,
    `https://www.figma.com/api/files/${fileKey}/images`
  ];

  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, {
        headers: {
          "X-Figma-Token": token,
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36"
        }
      });
      console.log(`[${res.status}] ${ep}`);
      const text = await res.text();
      console.log(`   Response snippet: ${text.slice(0, 200)}\n`);
    } catch (e) {
      console.log(`[ERR] ${ep}: ${e.message}`);
    }
  }
}

run().catch(console.error);
