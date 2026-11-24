import fs from "node:fs";

const cat = JSON.parse(fs.readFileSync("src/app/learning/business/businessCatalog.json", "utf8"));

for (const num of [20, 22, 29]) {
  const u = cat.find(x => x.unitNumber === num);
  console.log(`=== UNIT ${num}: ${u.title} (${u.level}) ===`);
  console.log("Section:", u.sectionTitle);
  console.log("Speaking goal:", u.speakingGoal);
  console.log("Main input title:", u.mainInput.title);
  console.log("Main input context:", u.mainInput.context);
  console.log("Dialogue preview:", u.mainInput.dialogue.slice(0, 6).map(d => `${d.speaker}: ${d.text}`).join("\n"));
  console.log("Language bank terms:", u.languageBank.map(l => l.term).join(", "));
  console.log("Usage focus:", u.usageFocus.title, "-", u.usageFocus.description);
  console.log("Current exercises count:", u.exercises.length);
  console.log("\n");
}
