const sharp = require('sharp');
const path = require('path');

const CAPTIONS_DIR = 'scripts/all_42_captions';

async function makeMontage(start, end, outName) {
  const images = [];
  let y = 0;
  for (let i = start; i <= end; i++) {
    const num = String(i).padStart(2, '0');
    const imgPath = path.join(CAPTIONS_DIR, `caption_${num}.png`);
    images.push({ input: imgPath, top: y, left: 0 });
    y += 110;
  }

  await sharp({
    create: {
      width: 1120,
      height: y,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 1 }
    }
  })
  .composite(images)
  .toFile(path.join(CAPTIONS_DIR, outName));
  console.log(`Saved ${outName}`);
}

async function run() {
  await makeMontage(1, 10, 'montage_01_to_10.png');
  await makeMontage(11, 20, 'montage_11_to_20.png');
  await makeMontage(21, 30, 'montage_21_to_30.png');
  await makeMontage(31, 42, 'montage_31_to_42.png');
}

run().catch(console.error);
