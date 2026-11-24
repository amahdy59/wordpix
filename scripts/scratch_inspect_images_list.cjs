const fs = require("fs");
const { loadEnv } = require("./lib/env.cjs");
loadEnv();

async function run() {
  const token = process.env.Figma_token || process.env.FIGMA_TOKEN;
  const fileKey = "VYDjIBBKS9g9pDpbuOZe8M";
  const res = await fetch(`https://api.figma.com/v1/files/${fileKey}/images`, {
    headers: { "X-Figma-Token": token }
  });
  const data = await res.json();
  const images = data.meta?.images || {};
  console.log("Total images in file:", Object.keys(images).length);
  fs.writeFileSync("scripts/figma_images_map.json", JSON.stringify(images, null, 2));
  console.log("Image hashes:", Object.keys(images));
}

run().catch(console.error);
