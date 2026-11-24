import { describe, expect, it } from "vitest";
import holds from "../content/reviewedImageHolds.json";
import audit from "../../../docs/media/ACTIVE_IMAGE_TRIAGE_2026-10-30.json";
import { isReviewedImageHeld } from "../content/reviewedImageHolds";
import { resolveSentenceMedia, hasSentenceMediaCandidate } from "../content/sentenceMedia";
import { loadUnitVocabulary } from "../data/vocabulary";
import { loadLessonUsage } from "../data/usageRegistry";
import { getRichSentence } from "../exercises/exerciseContent";
import { getExactSentenceMedia } from "../content/sentenceMediaStore";

describe("exact-context visual review holds", () => {
  it("pins each hold to inspected bytes and fails closed for changed contexts", () => {
    for (const row of holds) {
      const kind = row.kind === "sentence" ? "sentence" : "usage-scene";
      if ("reviewedSha256" in row) {
        expect(row.reviewedSha256).toMatch(/^[a-f0-9]{64}$/);
      } else {
        const asset = audit.assets.find((asset) => asset.key === row.sourceKey)!;
        expect(asset.servedSha256).toMatch(/^[a-f0-9]{64}$/);
        expect(
          asset.uses.some(
            (use) =>
              use.demandId &&
              use.wordId === row.wordId &&
              use.text === row.text &&
              use.disposition === "hold-mismatch"
          )
        ).toBe(true);
      }
      expect(isReviewedImageHeld(kind, row.wordId, row.text, row.sourceKey, row.lessonId)).toBe(
        true
      );
      expect(
        isReviewedImageHeld(kind, row.wordId, row.text + " Changed.", row.sourceKey, row.lessonId)
      ).toBe(false);
      expect(isReviewedImageHeld(kind, row.wordId, row.text, "different.webp", row.lessonId)).toBe(
        false
      );
      expect(isReviewedImageHeld(kind, row.wordId, row.text, row.sourceKey, "other-lesson")).toBe(
        false
      );
    }
  });

  it("suppresses wrong sentence pictures without changing selected recorded wording", async () => {
    const demands = audit.assets.flatMap((asset) =>
      asset.uses.filter((use) => use.kind === "sentence" && use.disposition === "hold-mismatch")
    );
    for (const row of demands) {
      const words = await loadUnitVocabulary(row.unitId);
      const usage = await loadLessonUsage(row.lessonId);
      const word = words.find((word) => word.id === row.wordId)!;
      expect(hasSentenceMediaCandidate(row.wordId, row.text, usage)).toBe(true);
      expect([getRichSentence(word, usage).full, getRichSentence(word, usage, 1).full]).toContain(
        row.text
      );
      expect(
        resolveSentenceMedia(row.wordId, row.text, usage),
        `${row.lessonId}/${row.wordId}`
      ).toBeUndefined();
    }
  });

  it("holds the four reported Vegetables 1 images while keeping their recorded sentences", async () => {
    const words = await loadUnitVocabulary("vegetables");
    const usage = await loadLessonUsage("vegetables-1");
    const cases = [
      ["carrot", "Hala chooses a carrot for soup."],
      ["potato", "The potato is in the vegetable basket."],
      ["sweet-potato", "The sweet potato has orange flesh."],
      ["turnip", "Hala buys a turnip for soup."],
    ];
    for (const [wordId, sentence] of cases) {
      const word = words.find((entry) => entry.id === wordId)!;
      expect(getRichSentence(word, usage).full).toBe(sentence);
      expect(hasSentenceMediaCandidate(wordId, sentence, usage)).toBe(true);
      expect(getExactSentenceMedia(wordId, sentence)?.imagePath).toContain("library-images");
      expect(resolveSentenceMedia(wordId, sentence, usage)).toBeUndefined();
    }
    expect(resolveSentenceMedia("beet", "The cut beet has red flesh.", usage)).toBeDefined();
  });
});
