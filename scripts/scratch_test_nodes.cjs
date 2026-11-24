const fs = require('fs');
const content = fs.readFileSync('.env.local', 'utf8');
const token = content.match(/^Figma_token=(.*)$/m)?.[1]?.trim();
const fileKey = 'VYDjIBBKS9g9pDpbuOZe8M';

async function run() {
  const nodeIds = ['1:6138', '1:5870', '1:5168', '1:2', '1:3'];
  for (const id of nodeIds) {
    const res = await fetch(`https://api.figma.com/v1/files/${fileKey}/nodes?ids=${encodeURIComponent(id)}`, {
      headers: { 'X-Figma-Token': token }
    });
    const text = await res.text();
    console.log(`[${res.status}] Node ${id}: ${text.slice(0, 150)}`);
  }
}

run().catch(console.error);
