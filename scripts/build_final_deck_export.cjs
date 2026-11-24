const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const slidesData = [
  {
    slideNumber: 1,
    rawFile: "slide_02_ba07e4e75aee46c6af53772266481d1872db3f98.jpg",
    word: "humidity",
    topic: "jungle",
    phrase: "Echoes fade, and humidity swelters."
  },
  {
    slideNumber: 2,
    rawFile: "slide_03_fb96fc6eb3530a0beed20c4523afdee97084f3cf.jpg",
    word: "climbing",
    topic: "mountain",
    phrase: "A certified dynamic climbing rope stretches elastically under load to safely arrest a mountaineer's fall on vertical rock faces."
  },
  {
    slideNumber: 3,
    rawFile: "slide_04_a412ba8e614243ad73282a08fcd929ac83663b08.jpg",
    word: "climbing",
    topic: "playground",
    phrase: "Kids demonstrate nimble strength while climbing up the synthetic rock wall with rubber footholds."
  },
  {
    slideNumber: 4,
    rawFile: "slide_05_2c0b9b91af03232b4eef66caa71b482c629e37d8.jpg",
    word: "climbing",
    topic: "playground",
    phrase: "Gripping holds while climbing develops motor skills."
  },
  {
    slideNumber: 5,
    rawFile: "slide_06_f80a88747c9db0586898bd02d44de17067cda839.jpg",
    word: "scene-5",
    topic: "playground",
    phrase: "Kids demonstrate nimble strength while climbing up the synthetic rock wall with rubber footholds."
  },
  {
    slideNumber: 6,
    rawFile: "slide_07_269aafd2ab81da6c7ccba50efb7546c842a3f16d.jpg",
    word: "sales-clerk",
    topic: "shopping-mall",
    phrase: "The sales clerk assists the shopper in locating the correct jacket size."
  },
  {
    slideNumber: 7,
    rawFile: "slide_08_198c60c93622fa759f1657dfef1acdf494cb5ffc.jpg",
    word: "sales-clerk",
    topic: "shopping-mall",
    phrase: "A knowledgeable retail sales clerk answers customer sizing questions, retrieves stock sizes from back storage."
  },
  {
    slideNumber: 8,
    rawFile: "slide_09_475f844c0f44ada75b66dd024a646b2bcf649124.jpg",
    word: "scene-4",
    topic: "shopping-mall",
    phrase: "A knowledgeable retail sales clerk answers customer sizing questions."
  },
  {
    slideNumber: 9,
    rawFile: "slide_10_7453d75e65f8300c8a34384a7eab0edef8145510.jpg",
    word: "shopper",
    topic: "shopping-mall",
    phrase: "The sales clerk assists the shopper in locating the correct jacket size."
  },
  {
    slideNumber: 10,
    rawFile: "slide_11_5dcd6f2a273402b87f6b613f8fa9b8f1819bb898.jpg",
    word: "humidity-sensor",
    topic: "smart-home",
    phrase: "The humidity sensor showed that the bathroom air was very humid."
  },
  {
    slideNumber: 11,
    rawFile: "slide_12_beaf3596f66603239890f017b00173dd8083c1eb.jpg",
    word: "kahlua",
    topic: "spirits-liqueurs",
    phrase: "The stock list records Kahlua separately from the other coffee-flavored products."
  },
  {
    slideNumber: 12,
    rawFile: "slide_13_14d031a79a7aeea854f2d8ed4620e871e83f8b43.jpg",
    word: "basking",
    topic: "butterfly-garden",
    phrase: "Basking in sunlight helped the butterfly warm its body."
  },
  {
    slideNumber: 13,
    rawFile: "slide_14_ec4897f9698b9379b118b5109b5f16bc320b49eb.jpg",
    word: "migration",
    topic: "butterfly-garden",
    phrase: "The tracking study records the monarch's seasonal migration."
  },
  {
    slideNumber: 14,
    rawFile: "slide_15_e81c713f650cd451f81cd16505eb97a86e0178b6.jpg",
    word: "brick",
    topic: "construction-site",
    phrase: "Nearby stores contain Brick and Cement; cement is a concrete ingredient, not the complete mixture."
  },
  {
    slideNumber: 15,
    rawFile: "slide_16_e7a53d5793b09e7dbef16c32dd227dccecc315b1.jpg",
    word: "cement-mixer",
    topic: "construction-site",
    phrase: "The supervisor distinguishes a Cement Mixer for concrete ingredients, a Forklift for lifting loads."
  },
  {
    slideNumber: 16,
    rawFile: "slide_17_9d8861926cd7464b3a8538c77d42bd9ada3a6199.jpg",
    word: "pile-driver",
    topic: "construction-site",
    phrase: "A Pile Driver works on deep supports, and a Boom Lift carries an authorized worker on a raised platform."
  },
  {
    slideNumber: 17,
    rawFile: "slide_18_2e9c4c7ec9d819a828117f532c8c6c0897e54f45.jpg",
    word: "sage-brush",
    topic: "desert",
    phrase: "Sage brush covered the dry ground between the rocks."
  },
  {
    slideNumber: 18,
    rawFile: "slide_19_98c2afd71b9e4f0691b8fd976c34693fecf24f12.jpg",
    word: "barn",
    topic: "farm",
    phrase: "The farmer discusses Plum Tree, Barn, and Farmhouse while the team plans its menu."
  },
  {
    slideNumber: 19,
    rawFile: "slide_20_9ef81ae65c3f14810c893249f7f31f7855bee643.jpg",
    word: "cheese",
    topic: "farm",
    phrase: "The farmer discusses Honey, Cheese, and Butter while the team plans its menu."
  },
  {
    slideNumber: 20,
    rawFile: "slide_21_b018c579be1b1035ed3aea2b4692e65b856ab537.jpg",
    word: "cabbage",
    topic: "farm",
    phrase: "The farmer discusses Pea, Cabbage, and Beetroot while the team plans its menu."
  },
  {
    slideNumber: 21,
    rawFile: "slide_22_d3aec37f224fa92c957bb4c3b769b51eac7e8f26.jpg",
    word: "chicken-coop",
    topic: "farm",
    phrase: "The farmer discusses Silo, Chicken Coop, and Stable while the team plans its menu."
  },
  {
    slideNumber: 22,
    rawFile: "slide_23_3be82f438ea14ca3331daa4f021fb5cc112cc3e6.jpg",
    word: "corn",
    topic: "farm",
    phrase: "The farmer discusses Wheat, Corn, and Carrot while the team plans its menu."
  },
  {
    slideNumber: 23,
    rawFile: "slide_24_8146ccd791a5d0747d6eb374e171ac5d90c371d4.jpg",
    word: "donkey",
    topic: "farm",
    phrase: "The farmer discusses Duck, Donkey, and Turkey while the team plans its menu."
  },
  {
    slideNumber: 24,
    rawFile: "slide_25_516980ac51f6cb69b8aa122322d875c4561deaa1.jpg",
    word: "farmer",
    topic: "farm",
    phrase: "The farmer discusses Harvest and Saddle while the team plans its menu."
  },
  {
    slideNumber: 25,
    rawFile: "slide_26_779ff078b91a31dfa49840f79a7bf3e0965daff1.jpg",
    word: "grape-vine",
    topic: "farm",
    phrase: "The farmer discusses Raspberry, Grape Vine, and Peach Tree while the team plans its menu."
  },
  {
    slideNumber: 26,
    rawFile: "slide_27_11712b9d0c2d1245c4370915821180166b833947.jpg",
    word: "hen",
    topic: "farm",
    phrase: "The farmer discusses Rooster, Hen, and Lamb while the team plans its menu."
  },
  {
    slideNumber: 27,
    rawFile: "slide_28_972d17cf15065de3d1e362a1a22aa8367a96c9ff.jpg",
    word: "hoe",
    topic: "farm",
    phrase: "The farmer discusses Shovel, Hoe, and Rake while the team plans its menu."
  },
  {
    slideNumber: 28,
    rawFile: "slide_29_da9782bfcc4741f7eff3c8325445caad63da87a2.jpg",
    word: "pig",
    topic: "farm",
    phrase: "The farmer discusses Cow, Pig, and Chicken while the team plans its menu."
  },
  {
    slideNumber: 29,
    rawFile: "slide_30_8d0745eb9c7aca5ee18e5f2b594bda2523ae8b4a.jpg",
    word: "pumpkin",
    topic: "farm",
    phrase: "The farmer discusses Onion, Pumpkin, and Bean while the team plans its menu."
  },
  {
    slideNumber: 30,
    rawFile: "slide_31_0d574f5c76f0af7d6b9e92287058e710b742aeee.jpg",
    word: "storage-shed",
    topic: "farm",
    phrase: "The farmer discusses Greenhouse, Storage Shed, and Windmill while the team plans its menu."
  },
  {
    slideNumber: 31,
    rawFile: "slide_32_9d19dc0761d2a1dbf47bcfaa88de9117c044b142.jpg",
    word: "tomato",
    topic: "farm",
    phrase: "The farmer discusses Potato, Tomato, and Lettuce while the team plans its menu."
  },
  {
    slideNumber: 32,
    rawFile: "slide_33_a1773638fa08064f55b34e249a9ac9fe0b17cde5.jpg",
    word: "trailer",
    topic: "farm",
    phrase: "The farmer discusses Plow, Trailer, and Hay Bale while the team plans its menu."
  },
  {
    slideNumber: 33,
    rawFile: "slide_34_99ffd752f42853a09f9e3b5bce6812b8f95420d9.jpg",
    word: "water-tank",
    topic: "farm",
    phrase: "The farmer discusses Feed Trough, Water Tank, and Scarecrow while the team plans its menu."
  },
  {
    slideNumber: 34,
    rawFile: "slide_35_44df611ac8d314d90b17e87af6e3d8837403b945.jpg",
    word: "well",
    topic: "farm",
    phrase: "The farmer discusses Dairy, Well, and Tractor while the team plans its menu."
  },
  {
    slideNumber: 35,
    rawFile: "slide_36_79c93d44cc64d20dce12246d88fd394db8a61af4.jpg",
    word: "migration-hijrah",
    topic: "hadith-niyyah",
    phrase: "The family's migration to a new country took several weeks."
  },
  {
    slideNumber: 36,
    rawFile: "slide_37_f14ff6a1b0c591d14247e94f2ecbecd668817bf1.jpg",
    word: "motive-niyyah",
    topic: "hadith-niyyah",
    phrase: "His motive for volunteering is to help his neighbors."
  },
  {
    slideNumber: 37,
    rawFile: "slide_38_7eacc9ed545b890301d5a2859489209f4e77bd44.jpg",
    word: "roller-skate",
    topic: "park",
    phrase: "Recreational athletes roller-skate smoothly along the lakeside boulevard in quad wheeled boots."
  },
  {
    slideNumber: 38,
    rawFile: "slide_39_42dc338aed9e9644911e9318140eba49ba3ee647.jpg",
    word: "sit-down",
    topic: "park",
    phrase: "Recreational athletes roller-skate smoothly along the lakeside boulevard in quad wheeled boots. Joggers sit down on benches to rest."
  },
  {
    slideNumber: 39,
    rawFile: "slide_40_9109201edecb8fd780bf46abceb0c56c06d3755c.jpg",
    word: "hoa-fee",
    topic: "real-estate-agency",
    phrase: "A Tax Assessment relates to property-tax calculation, and an HOA Fee funds homeowner association services."
  },
  {
    slideNumber: 40,
    rawFile: "slide_41_9c79bcb0cbbd231a96450a6467a12d01457f78e3.jpg",
    word: "pre-approval",
    topic: "real-estate-agency",
    phrase: "A mortgage pre-approval letter confirms the lender will fund the purchase up to the stated amount."
  },
  {
    slideNumber: 41,
    rawFile: "slide_42_bc0ba5bb7fab8686fac4c01608c15707719f58d7.jpg",
    word: "tax-assessment",
    topic: "real-estate-agency",
    phrase: "A Tax Assessment relates to the authority's property-tax calculation."
  },
  {
    slideNumber: 42,
    rawFile: "slide_43_aa0b4e2121b0ac48e5dc1da6fa1799c2539255fc.jpg",
    word: "stock",
    topic: "supermarket",
    phrase: "Staff restock shelves with fresh produce and packaged goods."
  }
];

function sanitizeFilenamePart(str) {
  return str
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/[.,;]+$/, '') // strip trailing periods, commas, semicolons
    .trim();
}

async function run() {
  const RAW_DIR = path.resolve('output/figma_slides_raw');
  const EXPORT_ROOT = path.resolve('output/figma_deck_export');
  const ALL_DIR = path.join(EXPORT_ROOT, 'all_formats');
  const HIGH_RES_DIR = path.join(EXPORT_ROOT, 'high_resolution');
  const WEB_DIR = path.join(EXPORT_ROOT, 'web_optimized');

  [EXPORT_ROOT, ALL_DIR, HIGH_RES_DIR, WEB_DIR].forEach(d => {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  });

  const manifest = [];

  for (const item of slidesData) {
    const rawPath = path.join(RAW_DIR, item.rawFile);
    if (!fs.existsSync(rawPath)) {
      throw new Error(`Raw file missing: ${rawPath}`);
    }

    const ext = path.extname(item.rawFile) || '.jpg';
    const numStr = String(item.slideNumber).padStart(2, '0');
    const sanitizedPhrase = sanitizeFilenamePart(item.phrase);
    const baseName = `${numStr} - ${item.word} - ${sanitizedPhrase}`;
    
    const highResFileName = `${baseName}${ext}`;
    const webFileName = `${baseName}.webp`;

    const highResDestAll = path.join(ALL_DIR, highResFileName);
    const highResDestFolder = path.join(HIGH_RES_DIR, highResFileName);

    const webDestAll = path.join(ALL_DIR, webFileName);
    const webDestFolder = path.join(WEB_DIR, webFileName);

    // 1. Copy High-Res original
    fs.copyFileSync(rawPath, highResDestFolder);
    fs.copyFileSync(rawPath, highResDestAll);

    // 2. Convert to WebP using sharp (quality: 90, preserves fidelity while optimizing for web)
    await sharp(rawPath)
      .webp({ quality: 90 })
      .toFile(webDestFolder);
    
    // Copy webp to all_formats as well
    fs.copyFileSync(webDestFolder, webDestAll);

    const metaHighRes = await sharp(highResDestFolder).metadata();
    const metaWeb = await sharp(webDestFolder).metadata();
    const statsHighRes = fs.statSync(highResDestFolder);
    const statsWeb = fs.statSync(webDestFolder);

    manifest.push({
      slideNumber: item.slideNumber,
      word: item.word,
      topic: item.topic,
      phrase: item.phrase,
      highResFile: highResFileName,
      highResSize: statsHighRes.size,
      highResDimensions: `${metaHighRes.width}x${metaHighRes.height}`,
      webFile: webFileName,
      webSize: statsWeb.size,
      webDimensions: `${metaWeb.width}x${metaWeb.height}`,
      originalFigmaHash: item.rawFile.split('_')[2].replace(/\.[^.]+$/, '')
    });

    console.log(`[${numStr}/42] Processed: ${baseName}`);
  }

  // Write JSON and CSV manifests
  fs.writeFileSync(
    path.join(EXPORT_ROOT, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
    'utf-8'
  );

  const csvRows = [
    'Slide,Word,Topic,Phrase,HighResFileName,HighResBytes,HighResDimensions,WebFileName,WebBytes,WebDimensions,FigmaHash'
  ];
  for (const m of manifest) {
    csvRows.push(
      [
        m.slideNumber,
        `"${m.word}"`,
        `"${m.topic}"`,
        `"${m.phrase.replace(/"/g, '""')}"`,
        `"${m.highResFile}"`,
        m.highResSize,
        m.highResDimensions,
        `"${m.webFile}"`,
        m.webSize,
        m.webDimensions,
        m.originalFigmaHash
      ].join(',')
    );
  }
  fs.writeFileSync(path.join(EXPORT_ROOT, 'manifest.csv'), csvRows.join('\n'), 'utf-8');

  console.log('\n--- EXPORT COMPLETED SUCCESSFULLY! ---');
  console.log(`Total Slides Exported: ${manifest.length}`);
  console.log(`Root Export Folder: ${EXPORT_ROOT}`);
  console.log(`- High Resolution: ${HIGH_RES_DIR}`);
  console.log(`- Web Optimized (WebP): ${WEB_DIR}`);
  console.log(`- Combined (Both Versions): ${ALL_DIR}`);
}

run().catch(console.error);
