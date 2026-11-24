const fs = require('fs');
const content = fs.readFileSync('.env.local', 'utf8');
const token = content.match(/^Figma_token=(.*)$/m)?.[1]?.trim();
const fileKey = 'VYDjIBBKS9g9pDpbuOZe8M';

const endpoints = [
  `https://www.figma.com/api/files/${fileKey}/realtime_token`,
  `https://www.figma.com/api/files/${fileKey}/backup`,
  `https://www.figma.com/api/files/${fileKey}/state`,
  `https://www.figma.com/api/files/${fileKey}/nodes`,
  `https://www.figma.com/api/files/${fileKey}/scenes`,
  `https://www.figma.com/api/files/${fileKey}/pages`,
  `https://www.figma.com/api/files/${fileKey}/slides`,
  `https://www.figma.com/api/files/${fileKey}/presentation`,
  `https://www.figma.com/api/files/${fileKey}/deck`,
  `https://www.figma.com/api/slides/${fileKey}`,
  `https://www.figma.com/api/slides/files/${fileKey}`,
];

async function run() {
  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, {
        headers: {
          'X-Figma-Token': token,
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      const text = await res.text();
      console.log(`[${res.status}] ${ep}: ${text.slice(0, 200)}`);
    } catch (e) {
      console.log(`[ERR] ${ep}: ${e.message}`);
    }
  }
}

run().catch(console.error);
