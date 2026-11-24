const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const SLIDES_DIR = 'scripts/all_42_slides';
const CAPTIONS_DIR = 'scripts/all_42_captions';
if (!fs.existsSync(CAPTIONS_DIR)) fs.mkdirSync(CAPTIONS_DIR, { recursive: true });

async function run() {
  for (let i = 1; i <= 42; i++) {
    const num = String(i).padStart(2, '0');
    const inFile = path.join(SLIDES_DIR, `slide_${num}.png`);
    const outFile = path.join(CAPTIONS_DIR, `caption_${num}.png`);

    // In 1440x900: the bottom banner is roughly left: 270, top: 575, width: 1120, height: 110
    await sharp(inFile)
      .extract({ left: 270, top: 575, width: 1120, height: 110 })
      .toFile(outFile);
  }
  console.log('All 42 captions cropped successfully!');
}

run().catch(console.error);
