import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createServer } from "vite";
import {
  CDN,
  CUSTOM_CDN,
  csvText,
  digest,
  mediaKind,
  objectKey,
  sceneVisualSupport,
} from "./lib/media_catalog.mjs";

const directory = path.resolve(process.argv[2] ?? "output/learning-content-audit");
const read = async (file) => JSON.parse(await fs.readFile(file, "utf8"));
const write = async (name, data) =>
  fs.writeFile(path.join(directory, name), JSON.stringify(data, null, 2) + "\n");
await fs.mkdir(directory, { recursive: true });
const [inventory, specialists, recorded, en, ar, reviews, holds, sentenceRegistry] =
  await Promise.all([
    read("output/media-catalog/r2-inventory.json"),
    read("output/media-catalog/additional-visual-coverage.json"),
    read("src/app/data/recordedReferenceExamples.json"),
    read("src/i18n/en.json"),
    read("src/i18n/ar.json"),
    read("src/app/content/reviewedQuestionVisuals.json"),
    read("src/app/content/reviewedImageHolds.json"),
    read("src/app/generated/reviewedExactSentenceMedia.json"),
  ]);
const decisions = await read(path.join(directory, "decisions.json")).catch((error) => {
  if (error.code !== "ENOENT") throw error;
  return {};
});
const probeLog = await fs
  .readFile(path.join(directory, "image-probes.jsonl"), "utf8")
  .catch((error) => {
    if (error.code !== "ENOENT") throw error;
    return "";
  });
const assetDigests = new Map();
for (const line of probeLog.split("\n").slice(0, -1).filter(Boolean)) {
  const probe = JSON.parse(line);
  if (probe.status === "decoded") assetDigests.set(probe.url, probe.sha256);
}
const keys = new Set(inventory.keys);
const visual = new Map();
const translations = new Map();
const auditId = (parts) => digest(JSON.stringify(parts)).slice(0, 24);
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, watch: null },
});
try {
  const load = (file) => server.ssrLoadModule(`/src/${file}`);
  const { COURSE_UNITS } = await load("app/data/courseCatalog.ts");
  const { loadUnitVocabulary } = await load("app/data/vocabulary.ts");
  const { loadLessonUsage } = await load("app/data/usageRegistry.ts");
  const { loadLexicon } = await load("app/data/lexiconLoader.ts");
  const { getAuthoredWord, getAuthoredSentence } = await load(
    "app/exercises/content/authoredLessonContent.ts"
  );
  const { getRichSentence } = await load("app/exercises/exerciseContent.ts");
  const { resolveSentenceMedia } = await load("app/content/sentenceMedia.ts");
  const { getSentenceVocabularyFallback } = await load("app/content/reviewedQuestionVisuals.ts");
  const { getSuppliedSceneMedia } = await load("app/content/suppliedMedia.ts");
  const { filterHeldSceneAlternatives, isReviewedImageHeld } = await load(
    "app/content/reviewedImageHolds.ts"
  );
  const { isReviewedVocabularyHeld } = await load("app/content/reviewedVocabularyHolds.ts");
  const { resolveAssetUrl } = await load("utils/assetUrl.ts");

  function image(context, role, source, alt = "", knownDecision = "") {
    const url = source ? resolveAssetUrl(source) : "";
    const inline = url.startsWith("data:");
    const remote = url.startsWith(CDN + "/") || url.startsWith(CUSTOM_CDN + "/");
    const key = remote ? objectKey(url) : "";
    const asset = inline ? `inline:${digest(url)}` : url;
    const id = auditId([
      context.track,
      context.lesson,
      context.subject,
      context.kind,
      context.en,
      context.answer,
      role,
      asset,
    ]);
    const revision = auditId([id, alt]);
    const reviewId = auditId([
      context.track,
      context.unit,
      context.subject,
      context.kind,
      context.en,
      context.answer,
      asset,
      alt,
    ]);
    const servedSha256 = assetDigests.get(url);
    const decision = decisions[revision];
    const changedImage = Boolean(
      servedSha256 && decision?.assetSha256 && decision.assetSha256 !== servedSha256
    );
    visual.set(id, {
      id,
      revision,
      reviewId,
      ...context,
      role,
      asset,
      servedSha256,
      alt,
      availability: !url
        ? "No image"
        : inline
          ? "Bundled inline"
          : remote
            ? keys.has(key)
              ? "Listed in R2"
              : "Absent from R2 listing"
            : /^https?:/u.test(url)
              ? "External URL"
              : "App path",
      status:
        (changedImage ? "Image bytes changed; review again" : decision?.status) ??
        (knownDecision || (url ? "Needs visual review" : "Needs image-purpose decision")),
      evidence: changedImage ? "" : (decision?.evidence ?? ""),
    });
  }

  function media(context, selected) {
    image(context, "Primary", selected?.imagePath, selected?.imageAlt);
    for (const fallback of selected?.imageFallbacks ?? [])
      image(context, "Fallback", fallback.imagePath, fallback.imageAlt);
    for (const source of selected?.responsiveSources ?? [])
      image(context, `Responsive ${source.width}w`, source.url, selected.imageAlt);
  }

  function translation(track, source, subject, kind, english, arabic, context = "") {
    const en = typeof english === "string" ? english : "";
    const ar = typeof arabic === "string" ? arabic : "";
    if (!en && !ar) return;
    const id = auditId([track, source, subject, kind, en]);
    const revision = auditId([id, ar, context]);
    const flag = !en
      ? "Missing English"
      : !ar
        ? "No Arabic text"
        : !/\p{Script=Arabic}/u.test(ar)
          ? "Arabic script absent"
          : "";
    translations.set(id, {
      id,
      revision,
      track,
      source,
      subject,
      kind,
      en,
      ar,
      context,
      flag,
      status: decisions[revision]?.status ?? "Needs language review",
      proposal: decisions[revision]?.proposal ?? "",
      evidence: decisions[revision]?.evidence ?? "",
    });
  }

  for (const [unitId, unit] of Object.entries(COURSE_UNITS)) {
    const words = new Map((await loadUnitVocabulary(unitId)).map((word) => [word.id, word]));
    const lexicon = await loadLexicon([...words.keys()]);
    for (const word of words.values()) {
      const authored = getAuthoredWord(word.id, unitId);
      const base = lexicon.getLexiconEntry(word.id, word.label, unitId);
      const source = `src/app/data/bilingual/${unitId}.json`;
      const english = authored?.sentence.full ?? word.exampleUsage ?? base.exampleSentence;
      translation(
        "Core",
        source,
        word.id,
        "Word",
        word.label,
        authored?.arabic ?? word.arabicTranslation ?? base.arabic,
        word.description
      );
      const example = base.sentences.find((sentence) => sentence.en === english);
      const displayedExamples = english
        ? [{ en: english, ar: example?.ar }]
        : word.arabicTranslation !== undefined
          ? []
          : base.sentences;
      for (const row of displayedExamples)
        translation(
          "Core",
          `Word details / ${unitId}`,
          word.id,
          "Example",
          row.en,
          row.ar,
          word.description
        );
      const extra = recorded[unitId]?.[word.id];
      if (extra && !displayedExamples.some((row) => row.en === extra.en))
        translation(
          "Core",
          "src/app/data/recordedReferenceExamples.json",
          `${unitId}/${word.id}`,
          "Recorded example",
          extra.en,
          extra.ar,
          word.description
        );
    }

    for (const group of unit.groups) {
      const usage = await loadLessonUsage(group.id);
      for (const wordId of group.wordIds) {
        const word = words.get(wordId);
        if (!word) throw Error(`Missing word ${unitId}/${wordId}`);
        const context = { track: "Core", unit: unitId, lesson: group.id, subject: wordId };
        image(
          { ...context, kind: "Vocabulary", en: word.label },
          "Primary",
          isReviewedVocabularyHeld(word.topic, word.id, word.img) ? "" : word.img,
          word.description,
          isReviewedVocabularyHeld(word.topic, word.id, word.img)
            ? "Reviewed withheld vocabulary slot"
            : ""
        );
        const gap = getAuthoredSentence(wordId, unitId)?.full ?? getRichSentence(word, usage).full;
        const builder = getRichSentence(word, usage, 1).full;
        for (const [kind, en] of [
          ["Gap fill", gap],
          ["Sentence builder", builder],
        ]) {
          const contextWithSentence = { ...context, kind, en, answer: word.label };
          const selected = resolveSentenceMedia(wordId, en, usage);
          media(contextWithSentence, selected);
          const fallback = getSentenceVocabularyFallback(word, en, selected, group.id);
          if (fallback)
            image(
              contextWithSentence,
              "Vocabulary fallback",
              fallback.imagePath,
              fallback.imageAlt
            );
          translation("Core", group.id, wordId, kind, en, undefined, word.description);
        }
      }
      for (const scene of usage?.usage.scenes ?? []) {
        const subject = `scene-${scene.chunkNumber}`;
        const context = {
          track: "Core",
          unit: unitId,
          lesson: group.id,
          subject,
          kind: "Scene question",
          en: `${scene.scenario}\n${scene.check.question}`,
          answer: scene.check.expectedAnswer,
        };
        const supplied = getSuppliedSceneMedia(group.id, scene);
        const support = sceneVisualSupport(
          scene,
          group.wordIds.map((id) => words.get(id))
        );
        const primary =
          supplied?.imagePath ?? (scene.imageReviewHold ? undefined : support.imagePath);
        const held = isReviewedImageHeld("usage-scene", subject, scene.scenario, primary, group.id);
        media(
          context,
          held || !primary
            ? undefined
            : filterHeldSceneAlternatives(
                supplied ?? {
                  imagePath: primary,
                  imageAlt: scene.imageAlt ?? scene.imageBrief,
                  imageFallbacks: scene.imageFallbacks,
                },
                group.id,
                subject,
                scene.scenario
              )
        );
        translation("Core", group.id, subject, "Scene", scene.scenario, undefined);
        translation(
          "Core",
          group.id,
          subject,
          "Scene question",
          scene.check.question,
          undefined,
          scene.scenario
        );
      }
      for (const phrase of usage?.usage.phrases ?? []) {
        translation(
          "Core",
          group.id,
          phrase.id,
          "Phrase",
          phrase.phrase,
          phrase.arabicMeaning,
          phrase.meaning
        );
        translation(
          "Core",
          group.id,
          phrase.id,
          "Phrase example",
          phrase.example,
          undefined,
          phrase.meaning
        );
        image(
          {
            track: "Core",
            unit: unitId,
            lesson: group.id,
            subject: phrase.id,
            kind: "Phrase",
            en: phrase.example,
          },
          "Primary",
          phrase.imagePath,
          phrase.imageAlt
        );
      }
    }
  }

  for (const row of specialists.uses) {
    if (row.track === "core-story" && row.kind === "scene-rendered-support") continue;
    image(
      {
        track: row.track,
        lesson: row.sourceId,
        subject: row.contentId,
        kind: row.kind,
        en: row.text,
      },
      "Primary",
      row.resolvedUrl
    );
  }
  function localized(track, source, english, arabic, prefix = "") {
    for (const key of new Set([...Object.keys(english ?? {}), ...Object.keys(arabic ?? {})])) {
      const e = english?.[key],
        a = arabic?.[key];
      const field = prefix ? `${prefix}.${key}` : key;
      if (typeof e === "string" || typeof a === "string")
        translation(track, source, field, "String", e, a);
      else localized(track, source, e, a, field);
    }
  }
  localized("Interface", "src/i18n/en.json + src/i18n/ar.json", en, ar);
  for (const track of ["business", "conversation"]) {
    const dir = `src/app/learning/${track}`;
    const collect = (item, source, id, context = "") => {
      if (!item || typeof item !== "object") return;
      if (typeof item.en === "string" || typeof item.ar === "string")
        translation(track, source, id, "Paired text", item.en, item.ar, context);
      if (typeof item.template === "string" && typeof item.arabic === "string")
        translation(track, source, id, "Phrase template", item.template, item.arabic, item.example);
      // Optional or absent Arabic fields must enter the queue as well. In
      // particular the vocabulary-stage toggle disappears if every gloss is absent.
      const expectedPairs = [
        ["term", "termAr"],
        ["meaning", "meaningAr"],
        ["definition", "definitionAr"],
        ["example", "exampleAr"],
        ["title", "titleAr"],
        ["bigQuestion", "bigQuestionAr"],
        ["essentialQuestion", "essentialQuestionAr"],
        ["speakingGoal", "speakingGoalAr"],
        ["summary", "summaryAr"],
        ["prompt", "promptAr"],
      ];
      for (const [englishField, arabicField] of expectedPairs)
        if (typeof item[englishField] === "string" && typeof item[arabicField] !== "string")
          translation(track, source, id, arabicField, item[englishField], undefined, context);
      for (const [field, value] of Object.entries(item)) {
        if (field.endsWith("Ar") && typeof value === "string")
          translation(track, source, id, field, item[field.slice(0, -2)], value, context);
        if (value && typeof value === "object")
          collect(value, source, `${id}/${value.id ?? field}`, context);
      }
    };
    for (const shard of ["01-20", "21-40"]) {
      const source = `${dir}/${track}Catalog.units-${shard}.json`;
      for (const unit of await read(source)) collect(unit, source, unit.id, unit.title);
    }
  }
  const hadithSource = "src/app/learning/hadith/figmaHadithContent.json";
  for (const lesson of (await read(hadithSource)).lessons)
    translation(
      "Hadith",
      hadithSource,
      lesson.id,
      "Source text (Arabic original)",
      lesson.source.translation,
      lesson.source.arabic,
      lesson.source.citation
    );

  for (const row of [...reviews, ...holds]) {
    image(
      {
        track: "Core",
        unit: row.unitId,
        lesson: row.lessonId,
        subject: row.wordId,
        kind: row.kind ?? "Sentence",
        en: row.text,
      },
      "Rejected source",
      row.sourceKey,
      row.reason,
      "Reviewed rejection"
    );
  }
} finally {
  await server.close();
}

const images = [...visual.values()];
const language = [...translations.values()];
const sourceGroups = Map.groupBy(Object.entries(sentenceRegistry), ([, row]) =>
  JSON.stringify([row.wordId, row.sentence])
);
const candidateConflicts = [...sourceGroups.values()]
  .filter((group) => new Set(group.map(([, row]) => row.imagePath)).size > 1)
  .flatMap((group) =>
    group.map(([entryId, row]) => ({
      groupId: auditId([row.wordId, row.sentence]),
      entryId,
      wordId: row.wordId,
      sentence: row.sentence,
      imagePath: row.imagePath,
      imageAlt: row.imageAlt,
      listed: keys.has(objectKey(row.imagePath.replace(CDN + "/", ""))),
      status: "Candidate requires review",
    }))
  );
const tally = (rows, field) => Object.groupBy(rows, (row) => row[field] || "None");
const counts = (rows, field) =>
  Object.fromEntries(
    Object.entries(tally(rows, field)).map(([value, entries]) => [value, entries.length])
  );
const summary = {
  gitHead: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  generatedAt: new Date().toISOString(),
  r2CapturedAt: inventory.capturedAt,
  r2ObjectCount: keys.size,
  r2ImageCount: inventory.keys.filter((key) => mediaKind(key) === "image").length,
  conflictingSentenceSourceContexts: new Set(candidateConflicts.map((row) => row.groupId)).size,
  visualRows: images.length,
  distinctVisualChecks: new Set(images.filter((row) => row.asset).map((row) => row.reviewId)).size,
  visualStatus: counts(images, "status"),
  availability: counts(images, "availability"),
  translationRows: language.length,
  translationStatus: counts(language, "status"),
  translationFlags: counts(language, "flag"),
};
await Promise.all([
  write("summary.json", summary),
  write("images.json", images),
  write("translations.json", language),
  write("sentence-candidates.json", candidateConflicts),
  fs.writeFile(
    path.join(directory, "sentence-candidates.csv"),
    csvText(candidateConflicts, [
      "groupId",
      "entryId",
      "wordId",
      "sentence",
      "imagePath",
      "imageAlt",
      "listed",
      "status",
    ])
  ),
  fs.writeFile(
    path.join(directory, "images.csv"),
    csvText(images, [
      "id",
      "revision",
      "reviewId",
      "track",
      "unit",
      "lesson",
      "subject",
      "kind",
      "en",
      "answer",
      "role",
      "asset",
      "servedSha256",
      "alt",
      "availability",
      "status",
      "evidence",
    ])
  ),
  fs.writeFile(
    path.join(directory, "translations.csv"),
    csvText(language, [
      "id",
      "revision",
      "track",
      "source",
      "subject",
      "kind",
      "en",
      "ar",
      "context",
      "flag",
      "status",
      "proposal",
      "evidence",
    ])
  ),
]);
console.log(JSON.stringify(summary, null, 2));
