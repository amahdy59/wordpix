const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const map = JSON.parse(fs.readFileSync('scripts/figma_images_map.json'));
const entries = Object.entries(map);

async function testDownload() {
  const [hash, url] = entries[0];
  console.log(`Downloading first image: ${hash}...`);
  const res = await fetch(url);
  console.log(`Status: ${res.status}, Content-Type: ${res.headers.get('content-type')}`);
  const buf = Buffer.from(await res.arrayBuffer());
  console.log(`Downloaded ${buf.length} bytes`);
  
  const meta = await sharp(buf).metadata();
  console.log(`Image metadata: format=${meta.format}, width=${meta.width}, height=${meta.height}`);
}

testDownload().catch(console.error);
