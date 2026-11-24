const fs = require('fs');
const content = fs.readFileSync('.env.local', 'utf8');
const token = content.match(/^Figma_token=(.*)$/m)?.[1]?.trim();
const fileKey = 'VYDjIBBKS9g9pDpbuOZe8M';

async function run() {
  const res = await fetch(`https://api.figma.com/v1/files/${fileKey}/comments`, {
    headers: { 'X-Figma-Token': token }
  });
  const data = await res.json();
  console.log(JSON.stringify(data, null, 2));
}

run().catch(console.error);
