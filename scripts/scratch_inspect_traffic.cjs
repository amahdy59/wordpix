const fs = require('fs');

const ws = JSON.parse(fs.readFileSync('scripts/ws_messages.json', 'utf8'));
const resp = JSON.parse(fs.readFileSync('scripts/all_responses.json', 'utf8'));

console.log("Responses summary:");
resp.forEach((r, i) => {
  console.log(`[${i}] ${r.status} ${r.url.slice(0, 100)} (body len: ${r.body?.length})`);
  if (r.url.includes("batch") || r.url.includes("image")) {
    console.log("   Preview:", r.body.slice(0, 200));
  }
});

console.log("\nWS Messages sample:");
ws.slice(0, 10).forEach((m, i) => {
  console.log(`[WS ${i}] len: ${m.length}, preview: ${m.preview.slice(0, 150)}`);
});
