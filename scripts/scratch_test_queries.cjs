const fs = require('fs');
const content = fs.readFileSync('.env.local', 'utf8');
const token = content.match(/^Figma_token=(.*)$/m)?.[1]?.trim();
const fileKey = 'VYDjIBBKS9g9pDpbuOZe8M';

const queryParams = [
  '',
  '?editor_type=slides',
  '?editorType=slides',
  '?type=slides',
  '?slides=true',
  '?format=slides',
  '?branch_data=true',
  '?depth=1',
  '?depth=2',
  '?version=current',
  '?geometry=paths'
];

async function run() {
  for (const q of queryParams) {
    const url = `https://api.figma.com/v1/files/${fileKey}${q}`;
    const res = await fetch(url, { headers: { 'X-Figma-Token': token } });
    const text = await res.text();
    console.log(`[${res.status}] ${q || '(no query)'} -> ${text.slice(0, 100)}`);
  }
}

run().catch(console.error);
