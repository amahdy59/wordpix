import shard0 from "../generated/reviewedImageHoldsRuntime-0.json";
import { expandReviewRuntimeString, reviewedImageSourceKey } from "./reviewedImageSourceKey";
import type { QuestionImageMedia } from "../shared/QuestionImage";

export { reviewedImageSourceKey };

interface HeldRow {
  lessonId: string;
  sourceKey: string;
}

const byContext = new Map<string, HeldRow[]>();
for (const shard of [shard0]) {
  const { strings, rows } = shard;
  for (const [kindCode, lessonIdx, wordIdx, textIdx, sourceIdx] of rows) {
    const kind = kindCode === 1 ? "usage-scene" : "sentence";
    const key = JSON.stringify([kind, strings[wordIdx], strings[textIdx]]);
    const entry = {
      lessonId: strings[lessonIdx],
      sourceKey: expandReviewRuntimeString(strings[sourceIdx]),
    };
    const list = byContext.get(key);
    if (list) list.push(entry);
    else byContext.set(key, [entry]);
  }
}

/** Display-only holds are pinned to the text, source object and lesson context. */
export function isReviewedImageHeld(
  kind: "sentence" | "usage-scene",
  wordId: string,
  text: string,
  imagePath: string | undefined,
  lessonId?: string
): boolean {
  if (!imagePath) return false;
  return (byContext.get(JSON.stringify([kind, wordId, text])) ?? []).some(
    (row) =>
      (!lessonId || row.lessonId === lessonId) &&
      row.sourceKey === reviewedImageSourceKey(imagePath)
  );
}

/** A scene's responsive alternatives and load-error fallbacks need the same
 * exact-context rejection checks as its primary picture. */
export function filterHeldSceneAlternatives(
  media: QuestionImageMedia,
  lessonId: string,
  sceneId: string,
  scenario: string
): QuestionImageMedia {
  const allowed = (path: string) =>
    !isReviewedImageHeld("usage-scene", sceneId, scenario, path, lessonId);
  return {
    ...media,
    imageFallbacks: media.imageFallbacks?.filter((item) => allowed(item.imagePath)),
    responsiveSources: media.responsiveSources?.filter((item) => allowed(item.url)),
  };
}
