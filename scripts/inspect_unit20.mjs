import fs from "node:fs";
const cat = JSON.parse(fs.readFileSync("src/app/learning/business/businessCatalog.json", "utf8"));
const u20 = cat.find(x => x.unitNumber === 20);
console.log(JSON.stringify(u20, null, 2));
