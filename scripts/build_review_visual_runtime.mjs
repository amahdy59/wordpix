import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const checkOnly = process.argv.includes("--check");
const generatedDir = path.resolve("src/app/generated");

const PREFIXES = [
  ["https://wordpix-media.creativemahdy.space/images/v1/word-images/", "^W/"],
  ["https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/", "^R/"],
  ["https://wordpix-media.creativemahdy.space/images/v1/", "^V/"],
  ["https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/", "^U/"],
  ["https://wordpix-media.creativemahdy.space/", "^w/"],
  ["https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/", "^r/"],
  ["question-images/v2/library-images/", "^l/"],
  ["question-images/v2/sentence-", "^s/"],
  ["question-images/v3/shared/", "^h/"],
  ["question-images/v2/", "^q/"],
  ["images/v1/word-images/", "^i/"],
];

function compactString(value) {
  if (typeof value !== "string") return value;
  for (const [full, short] of PREFIXES) {
    if (value.startsWith(full)) return short + value.slice(full.length);
  }
  return value;
}

function createInterner() {
  const strings = [];
  const index = new Map();
  const intern = (raw) => {
    if (raw == null) return -1;
    const value = compactString(raw);
    const existing = index.get(value);
    if (existing !== undefined) return existing;
    const id = strings.length;
    strings.push(value);
    index.set(value, id);
    return id;
  };
  return { strings, intern };
}

function splitEqually(items, shardCount) {
  const chunkSize = Math.ceil(items.length / shardCount);
  return Array.from({ length: shardCount }, (_, idx) =>
    items.slice(idx * chunkSize, (idx + 1) * chunkSize)
  );
}

async function emitJson(filePath, payload) {
  const next = JSON.stringify(payload);
  if (checkOnly) {
    const current = await fs.readFile(filePath, "utf8").catch(() => null);
    if (current !== next) {
      throw new Error(`Stale review runtime shard: ${path.relative(process.cwd(), filePath)}`);
    }
    return;
  }
  await fs.writeFile(filePath, next);
}

async function readJson(relPath) {
  return JSON.parse(await fs.readFile(path.resolve(relPath), "utf8"));
}

const [vocabHolds, imageHolds, questionVisuals] = await Promise.all([
  readJson("src/app/content/reviewedVocabularyHolds.json"),
  readJson("src/app/content/reviewedImageHolds.json"),
  readJson("src/app/content/reviewedQuestionVisuals.json"),
]);

// 1. Vocabulary holds: compact runtime table omitting reason and SHA metadata.
{
  const sortedVocab = [...vocabHolds].sort(
    (a, b) => a.unitId.localeCompare(b.unitId) || a.wordId.localeCompare(b.wordId)
  );
  const { strings, intern } = createInterner();
  const rows = sortedVocab.map((row) => [
    intern(row.unitId),
    intern(row.wordId),
    intern(row.sourceKey),
  ]);
  await emitJson(path.join(generatedDir, "reviewedVocabularyHoldsRuntime.json"), {
    schemaVersion: 1,
    strings,
    rows,
  });
}

// 2. Image holds: single sorted string-interned table (<400 KB raw, maximal gzip sharing).
{
  const sortedImageHolds = [...imageHolds].sort(
    (a, b) =>
      a.lessonId.localeCompare(b.lessonId) ||
      a.wordId.localeCompare(b.wordId) ||
      a.text.localeCompare(b.text)
  );
  const { strings, intern } = createInterner();
  const rows = sortedImageHolds.map((row) => [
    row.kind === "usage-scene" ? 1 : 0,
    intern(row.lessonId),
    intern(row.wordId),
    intern(row.text),
    intern(row.sourceKey),
  ]);
  await emitJson(path.join(generatedDir, "reviewedImageHoldsRuntime-0.json"), {
    schemaVersion: 1,
    strings,
    rows,
  });
}

// 3. Question visuals: 3 sorted string-interned shards (each <480 KB raw, <600 KB chunk limit).
const sortedRqv = [...questionVisuals].sort(
  (a, b) =>
    a.lessonId.localeCompare(b.lessonId) ||
    a.wordId.localeCompare(b.wordId) ||
    a.text.localeCompare(b.text)
);
const rqvShards = splitEqually(sortedRqv, 3);
for (let shardIdx = 0; shardIdx < rqvShards.length; shardIdx++) {
  const { strings, intern } = createInterner();
  const rows = rqvShards[shardIdx].map((row) => {
    const key = row.visual === "drawing" ? row.drawingKey : row.referencePath;
    const alt = row.visual === "drawing" ? row.drawingAlt : row.referenceAlt;
    return [
      intern(row.lessonId),
      intern(row.wordId),
      intern(row.text),
      intern(row.sourceKey),
      intern(row.visual ?? null),
      intern(key ?? null),
      intern(alt ?? null),
    ];
  });
  await emitJson(path.join(generatedDir, `reviewedQuestionVisualsRuntime-${shardIdx}.json`), {
    schemaVersion: 1,
    strings,
    rows,
  });
}

console.log(
  `Review runtime tables ${checkOnly ? "verified" : "built"}: ${vocabHolds.length} vocab holds, ${imageHolds.length} image holds (1 table), ${questionVisuals.length} question visuals (3 shards).`
);
