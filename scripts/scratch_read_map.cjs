const fs = require("fs");
const path = require("path");

const map = JSON.parse(fs.readFileSync("scripts/figma_images_map.json"));
const entries = Object.entries(map);

console.log("Total entries:", entries.length);
entries.slice(0, 5).forEach(([hash, url], idx) => {
  console.log(`Image ${idx}: ${hash} -> ${url.slice(0, 100)}...`);
});
