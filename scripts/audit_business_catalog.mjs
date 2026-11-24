import fs from "node:fs";
import path from "node:path";

const catalogPath = path.resolve("src/app/learning/business/businessCatalog.json");
const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));

console.log(`Loaded ${catalog.length} units from ${catalogPath}`);

let totalQuestions = 0;
const emptyUnits = [];
const anomalies = [];

for (const unit of catalog) {
  const exercises = unit.exercises || [];
  if (exercises.length === 0) {
    emptyUnits.push({ unitNumber: unit.unitNumber, id: unit.id, title: unit.title });
    continue;
  }
  for (const q of exercises) {
    totalQuestions++;
    const correctOpt = q.options.find(o => o.key === q.correctAnswer);
    if (!correctOpt) {
      anomalies.push({
        unit: unit.unitNumber,
        qid: q.id,
        type: "MISSING_CORRECT_OPTION",
        correctAnswer: q.correctAnswer,
        options: q.options
      });
      continue;
    }

    const expl = (q.explanation || "").trim();
    const explPrefix = expl.split("—")[0].split(" - ")[0].split(":")[0].trim().toLowerCase();

    for (const opt of q.options) {
      const optText = opt.text.trim().toLowerCase();
      // If the option matches the prefix before the dash or colon in explanation
      if (optText === explPrefix || explPrefix.startsWith(optText)) {
        if (opt.key !== q.correctAnswer) {
          anomalies.push({
            unit: unit.unitNumber,
            qid: q.id,
            type: "EXPLANATION_PREFIX_MISMATCH",
            correctAnswer: q.correctAnswer,
            selectedOptText: correctOpt.text,
            supportedKey: opt.key,
            supportedText: opt.text,
            explanation: q.explanation
          });
        }
      }
    }

    // Check for typos in option text
    for (const opt of q.options) {
      if (opt.text.startsWith("ould") || opt.text.startsWith("ecause")) {
        anomalies.push({
          unit: unit.unitNumber,
          qid: q.id,
          type: "TYPO_IN_OPTION",
          optKey: opt.key,
          text: opt.text
        });
      }
    }
  }
}

console.log(`Total questions: ${totalQuestions}`);
console.log(`Empty units:`, emptyUnits);
console.log(`Found ${anomalies.length} potential anomalies:`);
console.log(JSON.stringify(anomalies, null, 2));
