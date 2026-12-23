import shard0 from "../generated/reviewedQuestionVisualsRuntime-0.json";
import shard1 from "../generated/reviewedQuestionVisualsRuntime-1.json";
import shard2 from "../generated/reviewedQuestionVisualsRuntime-2.json";
import { isReviewedImageHeld } from "./reviewedImageHolds";
import { expandReviewRuntimeString, reviewedImageSourceKey } from "./reviewedImageSourceKey";
import { isReviewedVocabularyHeld } from "./reviewedVocabularyHolds";
import type { PilotSentenceMedia } from "../exercises/content/pilotSentenceMedia";
import type { VocabularyItem } from "../data/courseCatalog";
import { PLACEHOLDER_DESCRIPTION } from "../data/placeholderDescription";
import eye from "./visuals/questions/eye-light.svg?url&no-inline";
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

interface ReviewedVisualRecord {
  lessonId: string;
  wordId: string;
  text: string;
  sourceKey: string;
  visual: string | null;
  drawingKey?: string;
  drawingAlt?: string;
  referencePath?: string;
  referenceAlt?: string;
}

const recordsByContext = new Map<string, ReviewedVisualRecord[]>();
for (const shard of [shard0, shard1, shard2]) {
  const { strings, rows } = shard;
  for (const [lessonIdx, wordIdx, textIdx, sourceIdx, visualIdx, keyIdx, altIdx] of rows) {
    const visual = visualIdx === -1 ? null : strings[visualIdx];
    const wordId = strings[wordIdx];
    const text = strings[textIdx];
    const record: ReviewedVisualRecord = {
      lessonId: strings[lessonIdx],
      wordId,
      text,
      sourceKey: expandReviewRuntimeString(strings[sourceIdx]),
      visual,
      ...(visual === "drawing" && keyIdx !== -1 && altIdx !== -1
        ? {
            drawingKey: expandReviewRuntimeString(strings[keyIdx]),
            drawingAlt: strings[altIdx],
          }
        : visual === "word-reference" && keyIdx !== -1 && altIdx !== -1
          ? {
              referencePath: expandReviewRuntimeString(strings[keyIdx]),
              referenceAlt: strings[altIdx],
            }
          : {}),
    };
    const key = `${wordId}\0${text}`;
    const list = recordsByContext.get(key);
    if (list) list.push(record);
    else recordsByContext.set(key, [record]);
  }
}

function getContextRecords(wordId: string, sentence: string, lessonId?: string) {
  const list = recordsByContext.get(`${wordId}\0${sentence}`) ?? [];
  return lessonId ? list.filter((row) => row.lessonId === lessonId) : list;
}

/** Reviewed mismatches never fall back to an unreviewed vocabulary picture. */
export function hasReviewedQuestionVisual(wordId: string, sentence: string, lessonId?: string) {
  return getContextRecords(wordId, sentence, lessonId).length > 0;
}

export function getSentenceVocabularyFallback(
  word: VocabularyItem,
  sentence: string,
  media: PilotSentenceMedia | undefined,
  lessonId?: string
): PilotSentenceMedia | undefined {
  if (
    !word.img ||
    media?.fallbackToVocabulary === false ||
    hasReviewedQuestionVisual(word.id, sentence, lessonId) ||
    isReviewedImageHeld("sentence", word.id, sentence, word.img, lessonId) ||
    isReviewedVocabularyHeld(word.topic, word.id, word.img)
  )
    return undefined;
  return {
    imagePath: word.img,
    imageAlt:
      word.description && word.description !== PLACEHOLDER_DESCRIPTION
        ? word.description
        : word.label,
  };
}

/** Remove rejected alternatives before the image component can display them after a load error. */
export function filterReviewedQuestionFallbacks(
  wordId: string,
  sentence: string,
  media: PilotSentenceMedia | undefined,
  lessonId?: string
): PilotSentenceMedia | undefined {
  if (!media || (!media.imageFallbacks?.length && !media.responsiveSources?.length)) return media;
  const rejected = new Set(
    getContextRecords(wordId, sentence, lessonId).map((row) =>
      reviewedImageSourceKey(row.sourceKey)
    )
  );
  const allowed = (path: string) =>
    !rejected.has(reviewedImageSourceKey(path)) &&
    !isReviewedImageHeld("sentence", wordId, sentence, path, lessonId);
  return {
    ...media,
    ...(media.imageFallbacks && {
      imageFallbacks: media.imageFallbacks.filter((fallback) => allowed(fallback.imagePath)),
    }),
    ...(media.responsiveSources && {
      responsiveSources: media.responsiveSources.filter((source) => allowed(source.url)),
    }),
  };
}

/** A display-only decision pinned to the original source. No R2 objects or mappings are changed. */
export function reviewQuestionVisual(
  wordId: string,
  sentence: string,
  original: PilotSentenceMedia | undefined,
  lessonId?: string,
  originalSourceKey?: string
): PilotSentenceMedia | undefined {
  if (!original) return original;
  const candidateKeys = new Set([reviewedImageSourceKey(original.imagePath)]);
  if (originalSourceKey) candidateKeys.add(reviewedImageSourceKey(originalSourceKey));
  const row = getContextRecords(wordId, sentence, lessonId).find((item) =>
    candidateKeys.has(item.sourceKey)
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
