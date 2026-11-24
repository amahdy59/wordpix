const fs = require('fs');

const map = JSON.parse(fs.readFileSync('scripts/figma_images_map.json'));
const hash = "fb96fc6eb3530a0beed20c4523afdee97084f3cf";
const url = map[hash];

async function run() {
  const res = await fetch(url);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync("scripts/test_second_hash.png", buf);
  console.log("Saved test_second_hash.png, bytes:", buf.length);
}

run().catch(console.error);
