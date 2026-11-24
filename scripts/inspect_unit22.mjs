import fs from "node:fs";
const cat = JSON.parse(fs.readFileSync("src/app/learning/business/businessCatalog.json", "utf8"));
const u22 = cat.find(x => x.unitNumber === 22);
console.log(JSON.stringify(u22, null, 2));
