import runtimeHolds from "../generated/reviewedVocabularyHoldsRuntime.json";
import { expandReviewRuntimeString, reviewedImageSourceKey } from "./reviewedImageSourceKey";

const { strings, rows } = runtimeHolds;
const byKey = new Map<string, string[]>();
for (const [unitIdx, wordIdx, sourceIdx] of rows) {
  const key = `${strings[unitIdx]}|${strings[wordIdx]}`;
  const source = expandReviewRuntimeString(strings[sourceIdx]);
  const list = byKey.get(key);
  if (list) list.push(source);
  else byKey.set(key, [source]);
}

function normalizeVocabKey(path: string): string {
  return reviewedImageSourceKey(path).replace(/^images\/v1\//, "");
}

/** Suppresses confirmed defective vocabulary-card R2 artwork without modifying read-only R2 URLs. */
export function isReviewedVocabularyHeld(
  unitId: string | undefined,
  wordId: string,
  imagePath: string | undefined
): boolean {
  if (!unitId || !imagePath) return false;
  const sourceKey = normalizeVocabKey(imagePath);
  return (byKey.get(`${unitId}|${wordId}`) ?? []).some(
    (heldSourceKey) => normalizeVocabKey(heldSourceKey) === sourceKey
  );
}
