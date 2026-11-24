const fs = require("fs");
const { loadEnv } = require("./lib/env.cjs");
loadEnv();

async function run() {
  const token = process.env.FIGMA_TOKEN;
  const fileKey = "VYDjIBBKS9g9pDpbuOZe8M";
  const res = await fetch(`https://www.figma.com/api/files/${fileKey}`, {
    headers: {
      "X-Figma-Token": token,
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36"
    }
  });
  const data = await res.json();
  fs.writeFileSync("scripts/figma_file_data.json", JSON.stringify(data, null, 2));
  console.log("Keys in response:", Object.keys(data));
  if (data.meta) {
    console.log("Keys in meta:", Object.keys(data.meta));
  }
  if (data.document) {
    console.log("Keys in document:", Object.keys(data.document));
  }
}

run().catch(console.error);
