const fs = require('fs');
const reqs = JSON.parse(fs.readFileSync('scripts/all_requests.json'));
const batch = reqs.filter(r => r.url.includes('image/batch'));
console.log('Batch count:', batch.length);
batch.forEach((b, i) => {
  console.log(`[Batch ${i}] URL: ${b.url}`);
  console.log(`[Batch ${i}] postData:`, b.postData);
});
