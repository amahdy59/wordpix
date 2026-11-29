import type { Action } from "../types";
import type { WordLearningState } from "../../features/gamification/sm2";
import { selectReviewWords } from "../learning/wordIdentity";
import { REVIEW_GROUP_ID } from "../data/courseCatalog";

export const DEFAULT_REVIEW_SESSION_SIZE = 10;

export function reviewSessionAction(
  due: readonly WordLearningState[],
  limit: number = DEFAULT_REVIEW_SESSION_SIZE
): Action | null {
  const reviewItems = selectReviewWords(due, limit);
  return reviewItems.length
    ? {
        type: "START_LESSON",
        lessonId: REVIEW_GROUP_ID,
        mode: "SMART_REVIEW",
        wordQueue: reviewItems.map((item) => item.wordId),
        reviewItems,
      }
    : null;
}
