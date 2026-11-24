const fs = require('fs');
const readline = require('readline');

async function run() {
  const fileStream = fs.createReadStream('docs/question-sentence-image-inventory.csv');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  const sentences = [];
  for await (const line of rl) {
    if (line.includes("Echoes fade") || line.includes("certified dynamic climbing") || line.includes("locating the correct jacket") || line.includes("retail sales clerk answers")) {
      sentences.push(line);
    }
  }

  console.log("Matched lines in question-sentence-image-inventory.csv:");
  sentences.forEach(s => console.log(s));
}

run().catch(console.error);
