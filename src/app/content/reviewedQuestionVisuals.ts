import records from "./reviewedQuestionVisuals.json";
import { isReviewedImageHeld, reviewedImageSourceKey } from "./reviewedImageHolds";
import type { PilotSentenceMedia } from "../exercises/content/pilotSentenceMedia";
import eye from "./visuals/questions/eye-light.svg?url";
import echo from "./visuals/questions/sound-echo.svg?url";
import vibration from "./visuals/questions/sound-vibration.svg?url";
import volume from "./visuals/questions/sound-volume.svg?url";

const reviewedDrawings = import.meta.glob<string>("./visuals/questions/review-*.svg", {
  eager: true,
  query: "?url",
  import: "default",
});

const drawings: Readonly<Record<string, { imagePath: string; imageAlt: string }>> = {
  "eye-light": {
    imagePath: eye,
    imageAlt: "A cross-section of an eye with light rays converging at the back.",
  },
  "sound-echo": {
    imagePath: echo,
    imageAlt: "Sound waves travel toward a wall and reflect back toward their source.",
  },
  "sound-vibration": {
    imagePath: vibration,
    imageAlt: "A tuning fork with curved motion lines beside its prongs.",
  },
  "sound-volume": {
    imagePath: volume,
    imageAlt: "A speaker emitting sound waves beside a control set near the middle.",
  },
};

function contextMatches(
  row: (typeof records)[number],
  wordId: string,
  sentence: string,
  lessonId?: string
): boolean {
  return row.wordId === wordId && row.text === sentence && (!lessonId || row.lessonId === lessonId);
}

/** Reviewed mismatches never fall back to an unreviewed vocabulary picture. */
export function hasReviewedQuestionVisual(wordId: string, sentence: string, lessonId?: string) {
  return records.some((row) => contextMatches(row, wordId, sentence, lessonId));
}

/** Remove rejected alternatives before the image component can display them after a load error. */
export function filterReviewedQuestionFallbacks(
  wordId: string,
  sentence: string,
  media: PilotSentenceMedia | undefined,
  lessonId?: string
): PilotSentenceMedia | undefined {
  if (!media?.imageFallbacks?.length) return media;
  const rejected = new Set(
    records
      .filter((row) => contextMatches(row, wordId, sentence, lessonId))
      .map((row) => reviewedImageSourceKey(row.sourceKey))
  );
  return {
    ...media,
    imageFallbacks: media.imageFallbacks.filter(
      (fallback) =>
        !rejected.has(reviewedImageSourceKey(fallback.imagePath)) &&
        !isReviewedImageHeld("sentence", wordId, sentence, fallback.imagePath, lessonId)
    ),
  };
}

/** A display-only decision pinned to the original source. No R2 objects or mappings are changed. */
export function reviewQuestionVisual(
  wordId: string,
  sentence: string,
  original: PilotSentenceMedia | undefined,
  lessonId?: string
): PilotSentenceMedia | undefined {
  if (!original) return original;
  const row = records.find(
    (item) =>
      contextMatches(item, wordId, sentence, lessonId) &&
      item.sourceKey === reviewedImageSourceKey(original.imagePath)
  );
  if (!row) return original;
  if (row.visual === "drawing" && row.drawingKey && row.drawingAlt) {
    const imagePath = reviewedDrawings[`./visuals/questions/review-${row.drawingKey}.svg`];
    return imagePath
      ? {
          imagePath,
          imageAlt: row.drawingAlt,
          imagePurpose: "word-reference",
          fallbackToVocabulary: false,
        }
      : undefined;
  }
  if (row.visual === "word-reference" && row.referencePath && row.referenceAlt) {
    return {
      imagePath: row.referencePath,
      imageAlt: row.referenceAlt,
      imagePurpose: "word-reference",
      fallbackToVocabulary: false,
    };
  }
  const drawing = row.visual ? drawings[row.visual] : undefined;
  return drawing ? { ...drawing, fallbackToVocabulary: false } : undefined;
}
