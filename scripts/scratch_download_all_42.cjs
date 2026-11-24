const fs = require('fs');
const path = require('path');

const map = JSON.parse(fs.readFileSync('scripts/figma_images_map.json'));
const batchReq = JSON.parse(fs.readFileSync('scripts/all_requests.json'))
  .find(r => r.url.includes('image/batch'));

const sha1s = JSON.parse(batchReq.postData).sha1s;
console.log(`Found ${sha1s.length} sha1s in slide order.`);

const OUT_DIR = "output/figma_slides_raw";
fs.mkdirSync(OUT_DIR, { recursive: true });

async function downloadAll() {
  for (let i = 0; i < sha1s.length; i++) {
    const sha = sha1s[i];
    const slideNum = i + 2;
    const url = map[sha];
    if (!url) {
      console.error(`Missing URL for sha ${sha}`);
      continue;
    }
    const ext = url.includes('.png') ? 'png' : 'jpg';
    const filePath = path.join(OUT_DIR, `slide_${String(slideNum).padStart(2, '0')}_${sha}.${ext}`);
    
    if (fs.existsSync(filePath)) {
      console.log(`[Slide ${slideNum}] already exists`);
      continue;
    }

    const res = await fetch(url);
    if (!res.ok) {
      console.error(`Failed to download slide ${slideNum}: ${res.status}`);
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(filePath, buf);
    console.log(`[Slide ${slideNum}] downloaded ${buf.length} bytes -> ${path.basename(filePath)}`);
  }
}

downloadAll().catch(console.error);
