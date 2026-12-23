import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import records from "../content/reviewedQuestionVisuals.json";
import {
  filterReviewedQuestionFallbacks,
  hasReviewedQuestionVisual,
  reviewQuestionVisual,
} from "../content/reviewedQuestionVisuals";
import { resolveSentenceMedia } from "../content/sentenceMedia";
import { loadUnitSentenceMedia } from "../content/sentenceMediaStore";
import { loadLessonUsage } from "../data/usageRegistry";
import { I18nProvider } from "../context/I18nContext";
import { SentenceQuestionSupport } from "../shared/SentenceQuestionSupport";
import type { VocabularyItem } from "../data/courseCatalog";

describe("reviewed question visuals", () => {
  it("removes rejected fallback and responsive images while preserving other alternatives", () => {
    const row = records[0];
    const media = filterReviewedQuestionFallbacks(
      row.wordId,
      row.text,
      {
        imagePath: "primary.webp",
        imageAlt: "Primary",
        imageFallbacks: [
          { imagePath: row.sourceKey, imageAlt: "Rejected" },
          { imagePath: "other.webp", imageAlt: "Other" },
        ],
        responsiveSources: [
          { url: row.sourceKey, width: 320 },
          { url: "other.webp", width: 640 },
        ],
      },
      row.lessonId
    );
    expect(media?.imageFallbacks).toEqual([{ imagePath: "other.webp", imageAlt: "Other" }]);
    expect(media?.responsiveSources).toEqual([{ url: "other.webp", width: 640 }]);
  });

  it("replaces or holds each confirmed mismatch in the runtime selector", async () => {
    for (const row of records) {
      await loadUnitSentenceMedia(row.unitId);
      const usage = await loadLessonUsage(row.lessonId);
      const media = resolveSentenceMedia(row.wordId, row.text, usage);
      if (row.visual) {
        expect(media?.imageAlt, row.text).toBeTruthy();
        expect(media?.imagePath).not.toBe(row.sourceKey);
        expect(media?.fallbackToVocabulary).toBe(false);
        expect(media?.imageFallbacks).toBeUndefined();
      } else {
        expect(media, row.text).toBeUndefined();
      }
      expect(
        reviewQuestionVisual(
          row.wordId,
          row.text,
          {
            imagePath: "unrelated.webp",
            imageAlt: "Unrelated source",
          },
          row.lessonId
        )?.imagePath
      ).toBe("unrelated.webp");
      expect(hasReviewedQuestionVisual(row.wordId, row.text + " Changed.", row.lessonId)).toBe(
        false
      );
    }
  });

  it("does not restore an unreviewed vocabulary image when reviewed media is unavailable", () => {
    const row = records[0];
    const word: VocabularyItem = {
      id: row.wordId,
      label: row.wordId,
      topic: row.unitId,
      img: "/word-images/unreviewed.webp",
      phonetic: "",
      description: "A vocabulary definition.",
    };
    render(
      <I18nProvider>
        <SentenceQuestionSupport
          word={word}
          lessonId={row.lessonId}
          sentence={row.text}
          prompt="Complete the sentence."
          answered={false}
        />
      </I18nProvider>
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText(/We’re updating this image/i)).toBeVisible();
  });
});
