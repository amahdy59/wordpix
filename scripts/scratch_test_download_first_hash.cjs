const fs = require('fs');
const sharp = require('sharp');

const map = JSON.parse(fs.readFileSync('scripts/figma_images_map.json'));
const hash = "ba07e4e75aee46c6af53772266481d1872db3f98";
const url = map[hash];

async function run() {
  console.log("Downloading hash:", hash, url);
  const res = await fetch(url);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync("scripts/test_first_hash.png", buf);
  console.log("Saved test_first_hash.png, bytes:", buf.length);
}

run().catch(console.error);
