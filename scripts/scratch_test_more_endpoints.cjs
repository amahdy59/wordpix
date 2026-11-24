const fs = require('fs');
const content = fs.readFileSync('.env.local', 'utf8');
const token = content.match(/^Figma_token=(.*)$/m)?.[1]?.trim();
const fileKey = 'VYDjIBBKS9g9pDpbuOZe8M';

const endpoints = [
  `/v1/me`,
  `/v1/files/${fileKey}/comments`,
  `/v1/files/${fileKey}/versions`,
  `/v1/files/${fileKey}/components`,
  `/v1/files/${fileKey}/component_sets`,
  `/v1/files/${fileKey}/styles`,
  `/v1/files/${fileKey}/variables/local`,
  `/v1/files/${fileKey}/variables/published`,
  `/v1/slides/${fileKey}`,
  `/v1/projects`,
  `/v1/teams`,
];

async function run() {
  for (const ep of endpoints) {
    try {
      const res = await fetch(`https://api.figma.com${ep}`, {
        headers: { 'X-Figma-Token': token }
      });
      const text = await res.text();
      console.log(`[${res.status}] ${ep}: ${text.slice(0, 150)}`);
    } catch (e) {
      console.log(`[ERR] ${ep}: ${e.message}`);
    }
  }
}

run().catch(console.error);
