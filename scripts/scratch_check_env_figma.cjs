const fs = require('fs');
const content = fs.readFileSync('.env.local', 'utf8');
const lines = content.split('\n');
for (const line of lines) {
  const trimmed = line.trim();
  if (trimmed.toLowerCase().includes('figma')) {
    const [k, ...v] = trimmed.split('=');
    const val = v.join('=');
    console.log(`Key: ${k}, Value length: ${val.length}, Preview: ${val.slice(0, 5)}...${val.slice(-5)}`);
  }
}
