import type { PronunciationSession, PronunciationTargetEvidence } from "./pronunciationProgress";
import type { FigmaPronunciationImage } from "./figmaPronunciationCatalog";
import { pronunciationTargetId } from "./pronunciationTargets";

export const emptySession = (): PronunciationSession => ({
  version: 2,
  targetEvidence: {},
  trial: 0,
  attempts: 0,
  answer: null,
  unlockedStage: 0,
  outcomes: {},
});

export function populateUnassessedSpeaking(
  current: Record<string, PronunciationTargetEvidence> | undefined,
  targets: readonly FigmaPronunciationImage[]
): Record<string, PronunciationTargetEvidence> {
  const updated = { ...current };
  const now = Date.now();
  const nextReview = new Date(now + 86400000).toISOString();
  const updatedIso = new Date(now).toISOString();
  for (const item of targets) {
    const tId = pronunciationTargetId(item.label);
    if (!updated[tId]?.speaking) {
      updated[tId] = {
        ...updated[tId],
        speaking: "unassessed",
        updatedAt: updatedIso,
        nextReviewAt: nextReview,
      };
    }
  }
  return updated;
}
