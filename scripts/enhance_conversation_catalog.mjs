// Reapply authored rationales only. Editorial approval is recorded separately.
import fs from "node:fs";
const source = "src/app/learning/conversation/conversationCatalog.json";
const units = JSON.parse(fs.readFileSync(source, "utf8"));
const feedback = JSON.parse(fs.readFileSync("src/app/learning/conversation/conversationFeedback.json", "utf8"));
for (const unit of units) for (const question of unit.quiz) {
  if (!feedback[question.id]) throw new Error(`Missing rationale: ${question.id}`);
  question.explanation = feedback[question.id];
}
fs.writeFileSync(source, JSON.stringify(units, null, 2) + "\n");
console.log("Applied item-specific editorial rationales; no approval or audio changes implied.");
