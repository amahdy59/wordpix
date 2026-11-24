/** Read-only source audit; writes review evidence, never media or content mappings. */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import ts from "typescript";
import { createServer } from "vite";

const root = process.cwd();
const out = path.join(root, "output/content-naturalness");
fs.mkdirSync(out, { recursive: true });
const records = [];
const issues = [];
const files = [];
const scanRoots = ["src/app/data", "src/app/learning", "src/app/exercises/content"];
const fields = new Set([
  "text",
  "full",
  "en",
  "example",
  "exampleUsage",
  "exampleSentence",
  "exampleEn",
  "question",
  "prompt",
  "explanation",
  "scenario",
  "context",
  "modelResponseEn",
  "paragraphs",
  "options",
]);
const mechanical =
  /Looking around carefully, the first thing that caught attention was the clean |Alex carefully used the |Alex smiled knowing that the |The narrative focuses on the |By the end of the story, Alex completed all tasks smoothly|Have you seen the new .+ over there\?|Yes! It looks great next to the |We should also check the .+ before we finish\.|Good idea, let's put it near the /iu;
const metalinguistic =
  /\b(?:word|term)\b.{0,60}\b(?:this|the) lesson\b|\b(?:was|were) used during the activity\b|\bglossary uses the term\b|\bin an educational description\b|\bcan see, use, or\b|\buses or discusses\b|\beach word connected to\b|\bplaces .+ in one coherent situation\b|^The word is\b|^The .+ is used in daily life\./iu;
const normalized = (s) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const hash = (s) => crypto.createHash("sha256").update(s).digest("hex");
function issue(record, reason, severity = "review") {
  issues.push({ ...record, reason, severity });
}
function collect(text, file, location, category, visibility = "source-not-confirmed-released") {
  if (typeof text !== "string" || !/[a-z]{2}/iu.test(text) || /[\u0600-\u06ff]/u.test(text)) return;
  const record = {
    id: hash(`${file}\0${location}\0${text}`),
    file,
    location,
    category,
    visibility,
    text,
  };
  records.push(record);
  if (mechanical.test(text)) issue(record, "mechanical-story-or-dialogue", "confirmed-template");
  if (metalinguistic.test(text) && !/^Spaced retrieval: Use the earlier word/iu.test(text))
    issue(record, "talks-about-word-instead-of-using-it");
  if (
    /^During (?:a routine|an adult|a practical design review)|^An adult compares three possible descriptions/iu.test(
      text
    )
  )
    issue(record, "generic-staging-needs-natural-context-review");
  if (/\.{2,}(?:\s|$)/u.test(text) && !/\.{3}/u.test(text))
    issue(record, "double-sentence-punctuation");
  if (
    /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen)\b/giu.test(
      text
    )
  ) {
    const numbers =
      text.match(
        /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen)\b/giu
      ) ?? [];
    if (numbers.length >= 4 && text.length < 350)
      issue(record, "number-or-word-list-may-lack-communicative-purpose");
  }
  if (/\b(?:carefully|conveniently|properly|smoothly)\b/iu.test(text) && text.length > 400)
    issue(record, "long-prose-needs-editorial-read");
}
function categoryFor(file, location) {
  if (/question|quiz|options|explanation|retrieval|check|exercises/i.test(location)) return "quiz";
  if (/dialogue|conversation/i.test(location)) return "dialogue";
  if (/example|sentence|full$|\.en$|\.exampleEn$/i.test(location)) return "example";
  if (/stor|passage|reading|paragraph|scenario/i.test(file + location)) return "story";
  return "other-context";
}
function checkQuiz(value, file, location) {
  if (!value || !Array.isArray(value.options) || !value.options.every((v) => typeof v === "string"))
    return;
  const question = value.question ?? value.prompt ?? "";
  const base = {
    file,
    location,
    category: "quiz",
    text: question,
    visibility: "source-not-confirmed-released",
  };
  const options = value.options.map(normalized);
  if (new Set(options).size !== options.length)
    issue(base, "duplicate-answer-options", "structural-defect");
  if (
    "correctIndex" in value &&
    (!Number.isInteger(value.correctIndex) ||
      value.correctIndex < 0 ||
      value.correctIndex >= options.length)
  )
    issue(base, "invalid-answer-index", "structural-defect");
  const answer = value.expectedAnswer ?? value.answer;
  if (typeof answer === "string" && answer && !value.options.includes(answer))
    issue(base, "answer-not-in-options", "structural-defect");
  if (
    typeof answer === "string" &&
    answer.length >= 3 &&
    normalized(question).includes(normalized(answer))
  )
    issue(base, "answer-visible-in-question-needs-review");
}
function walk(value, file, location = "root", field = "") {
  if (typeof value === "string") {
    if (fields.has(field))
      collect(
        value,
        file,
        location,
        categoryFor(file, location),
        file.startsWith("runtime/") ? "learner-selector" : "source-not-confirmed-released"
      );
    return;
  }
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    value.forEach((v, i) => walk(v, file, `${location}[${i}]`, field));
  } else {
    checkQuiz(value, file, location);
    for (const [key, v] of Object.entries(value)) walk(v, file, `${location}.${key}`, key);
  }
}
function visitDirectory(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (
        !/generated|catalogDetails|contentChunks|bilingual|lexiconChunks|scenarios|usagePhrases/i.test(
          entry.name
        )
      )
        visitDirectory(full);
      // These are derived from canonical sources or separately counted by the runtime pass.
      continue;
    }
    const file = path.relative(root, full).split(path.sep).join("/");
    if (
      !/\.(?:json|ts)$/.test(file) ||
      /Manifest|manifest|image|media|releaseNotes|\.test\.|\.d\.ts|\.units-\d/i.test(file)
    )
      continue;
    files.push(file);
    const source = fs.readFileSync(full, "utf8");
    if (file.endsWith(".json")) {
      walk(JSON.parse(source), file);
    } else {
      const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
      function visit(node, keys = []) {
        if (ts.isPropertyAssignment(node)) {
          const key = node.name.getText(ast).replace(/^["']|["']$/g, "");
          keys = [...keys, key];
          if (ts.isStringLiteralLike(node.initializer) && fields.has(key)) {
            const line = ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1;
            collect(
              node.initializer.text,
              file,
              `${line}:${keys.join(".")}`,
              categoryFor(file, keys.join("."))
            );
          }
          if (key === "options" && ts.isArrayLiteralExpression(node.initializer)) {
            node.initializer.elements.forEach((element, index) => {
              if (ts.isStringLiteralLike(element))
                collect(
                  element.text,
                  file,
                  `${ast.getLineAndCharacterOfPosition(element.getStart(ast)).line + 1}:${keys.join(".")}[${index}]`,
                  "quiz"
                );
            });
          }
        }
        ts.forEachChild(node, (child) => visit(child, keys));
      }
      visit(ast);
    }
  }
}
for (const directory of scanRoots) visitDirectory(path.join(root, directory));

// The frozen pre-fix corpus preserves exactly what the old selectors produced.
const frozenPath = path.join(os.homedir(), "WordPixAudio/heygen-nadine/plan.json");
let historical = null;
if (fs.existsSync(frozenPath)) {
  const frozen = JSON.parse(fs.readFileSync(frozenPath, "utf8"));
  const matched = frozen.items.filter((item) => mechanical.test(item.text));
  historical = {
    sourceGeneratedAt: frozen.sourceGeneratedAt,
    transcripts: matched.length,
    characters: matched.reduce((n, i) => n + i.text.length, 0),
    groups: new Set(
      matched.flatMap((item) => item.sources.map((s) => s.split(":").slice(1).join(":")))
    ).size,
  };
  fs.writeFileSync(
    path.join(out, "historical-template-transcripts.json"),
    JSON.stringify(matched, null, 2)
  );
}

// Run the actual learner selectors, including approvals, rather than inferring release status from filenames.
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, watch: null },
});
let runtime;
try {
  const catalog = await server.ssrLoadModule("/src/app/data/courseCatalog.ts");
  const vocabulary = await server.ssrLoadModule("/src/app/data/vocabulary.ts");
  const usageRegistry = await server.ssrLoadModule("/src/app/data/usageRegistry.ts");
  const stories = await server.ssrLoadModule("/src/app/data/storyTalesDictionary.ts");
  const sentences = await server.ssrLoadModule("/src/app/exercises/exerciseContent.ts");
  const gaps = [];
  const available = [];
  let words = 0;
  let groups = 0;
  let releasedUsageLessons = 0;
  for (const unit of Object.values(catalog.COURSE_UNITS)) {
    const unitWords = await vocabulary.loadUnitVocabulary(unit.id);
    const usage = await usageRegistry.loadUnitUsage(unit.id);
    releasedUsageLessons += usage?.length ?? 0;
    for (const word of unitWords) {
      words++;
      collect(
        word.exampleUsage,
        "runtime/vocabulary",
        `${unit.id}/${word.id}`,
        "example",
        "learner-selector"
      );
    }
    for (const group of unit.groups) {
      groups++;
      const groupWords = unitWords.filter((word) => group.wordIds.includes(word.id));
      const lesson = usage?.find((item) => item.lessonId === group.id);
      const bundle = stories.getOrGenerateStoryBundle(group.id, group.name, groupWords, lesson);
      if (!bundle)
        gaps.push({
          category: "story-and-quiz",
          unitId: unit.id,
          lessonId: group.id,
          reason: "no-authored-story-or-released-usage",
        });
      else {
        available.push({
          unitId: unit.id,
          lessonId: group.id,
          source: lesson ? "released-usage-or-dictionary" : "story-dictionary",
        });
        walk(bundle, "runtime/story", group.id);
      }
      if (lesson) walk(lesson, "runtime/released-usage", group.id);
      for (const word of groupWords) {
        const example = sentences.getRichSentence(word, lesson);
        if (example.contextual === false)
          gaps.push({
            category: "contextual-example",
            unitId: unit.id,
            lessonId: group.id,
            wordId: word.id,
            reason: "no-target-specific-example",
          });
        else
          collect(
            example.full,
            "runtime/sentence",
            `${group.id}/${word.id}`,
            "example",
            "learner-selector"
          );
      }
    }
  }
  runtime = {
    units: Object.keys(catalog.COURSE_UNITS).length,
    groups,
    words,
    releasedUsageLessons,
    availableStoryBundles: available.length,
    gaps: gaps.length,
  };
  fs.writeFileSync(path.join(out, "runtime-content-gaps.json"), JSON.stringify(gaps, null, 2));
  fs.writeFileSync(path.join(out, "available-stories.json"), JSON.stringify(available, null, 2));
} finally {
  await server.close();
}

const counts = (items, key) =>
  Object.fromEntries(
    [...new Set(items.map((item) => item[key]))]
      .sort()
      .map((value) => [value, items.filter((item) => item[key] === value).length])
  );
const sourceEvidence = files.sort().map((file) => ({ file, sha256: hash(fs.readFileSync(file)) }));
const summary = {
  generatedAt: new Date().toISOString(),
  method:
    "Exhaustive configured source/selector inventory and rule-based screening; not a claim of complete human semantic approval.",
  flagsAreNotVerdicts: true,
  sourceFiles: files.length,
  sourceFingerprint: hash(JSON.stringify(sourceEvidence)),
  records: records.length,
  uniqueTexts: new Set(records.map((r) => r.text)).size,
  byCategory: counts(records, "category"),
  issueCounts: counts(issues, "reason"),
  uniqueFlaggedTexts: new Set(issues.map((r) => r.text)).size,
  runtime,
  historical,
};
fs.writeFileSync(path.join(out, "source-evidence.json"), JSON.stringify(sourceEvidence, null, 2));
fs.writeFileSync(path.join(out, "summary.json"), JSON.stringify(summary, null, 2));
fs.writeFileSync(path.join(out, "review-queue.json"), JSON.stringify(issues, null, 2));
fs.writeFileSync(path.join(out, "inventory.json"), JSON.stringify(records));
console.log(JSON.stringify(summary, null, 2));
