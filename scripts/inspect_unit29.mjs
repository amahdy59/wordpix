import fs from "node:fs";
const cat = JSON.parse(fs.readFileSync("src/app/learning/business/businessCatalog.json", "utf8"));
const u29 = cat.find(x => x.unitNumber === 29);
console.log(JSON.stringify(u29, null, 2));
