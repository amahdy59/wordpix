const fs = require('fs');
const content = fs.readFileSync('.env.local', 'utf8');

function getVal(key) {
  const m = content.match(new RegExp(`^${key}=(.*)$`, 'm'));
  return m ? m[1].trim() : '';
}

const tokens = {
  Figma_token: getVal('Figma_token'),
  Figma_token_download: getVal('Figma_token_download'),
  Figma_token_write: getVal('Figma_token_write')
};

const fileKey = 'VYDjIBBKS9g9pDpbuOZe8M';

async function check() {
  for (const [name, token] of Object.entries(tokens)) {
    console.log(`\n=== Testing ${name} ===`);
    
    // Test 1: GET /v1/files/:key
    for (const authHeader of [{ 'X-Figma-Token': token }, { 'Authorization': `Bearer ${token}` }]) {
      const headerName = Object.keys(authHeader)[0];
      const res1 = await fetch(`https://api.figma.com/v1/files/${fileKey}`, { headers: authHeader });
      const text1 = await res1.text();
      console.log(`[${headerName}] /v1/files/${fileKey} -> ${res1.status}: ${text1.slice(0, 150)}`);
      
      const res2 = await fetch(`https://api.figma.com/v1/files/${fileKey}/images`, { headers: authHeader });
      const text2 = await res2.text();
      console.log(`[${headerName}] /v1/files/${fileKey}/images -> ${res2.status}: ${text2.slice(0, 150)}`);
    }
  }
}

check().catch(console.error);
