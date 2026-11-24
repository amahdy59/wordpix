import { expect, it } from "vitest";
import business from "../learning/business/businessCatalog.json";
import glosses from "../learning/business/businessArabicGlosses.json";
import conversation from "../learning/conversation/conversationCatalog.json";
import feedback from "../learning/conversation/conversationFeedback.json";
import { getHadithExerciseSet } from "../learning/hadith/hadithExerciseCatalog";
import { selectWeakPronunciationTargets } from "../learning/foundations/PronunciationWeakTargetReview";
import {
  getPronunciationTargets,
  pronunciationTargetId,
} from "../learning/foundations/pronunciationTargets";
it("supplies an Arabic vocabulary aid for every Business row and central support for every Conversation unit", () => {
  for (const unit of business)
    for (const word of unit.languageBank)
      expect((glosses as Record<string, string>)[word.term]).toMatch(/[\u0600-\u06ff]/);
  for (const unit of conversation) expect(unit.warmup.bigQuestionAr).toMatch(/[\u0600-\u06ff]/);
});
it("keeps every rendered rationale tied to its item-level authored entry", () => {
  const questions = conversation.flatMap((unit) => unit.quiz);
  expect(questions).toHaveLength(400);
  expect(new Set(questions.map((q) => q.explanation)).size).toBe(400);
  for (const question of questions)
    expect(question.explanation).toBe((feedback as Record<string, string>)[question.id]);
});
it("adds three understanding checks without growing the concise Hadith assessment or changing vocabulary IDs", () => {
  for (let number = 6; number <= 42; number++) {
    const set = getHadithExerciseSet(`hadith-${String(number).padStart(2, "0")}`)!;
    expect(set.exercises).toHaveLength(10);
    expect(set.exercises.filter((q) => q.id.startsWith("understanding-"))).toHaveLength(3);
    expect(set.exercises.some((q) => q.id === "vocabulary-meaning-1")).toBe(true);
    for (const q of set.exercises)
      if (q.type !== "sequence") expect(q.options.some((o) => o.id === q.answerId)).toBe(true);
  }
});
it("bounds weak review to existing failed listening targets and excludes unassessed speaking", () => {
  const targets = getPronunciationTargets(1, false);
  const id = pronunciationTargetId(targets[0].label);
  const selected = selectWeakPronunciationTargets({
    "lesson-01": {
      status: "needs-practice",
      currentStage: 0,
      bestScorePercent: 0,
      sessions: 1,
      updatedAt: "2026-11-02T00:00:00Z",
      targetEvidence: {
        [id]: { listening: false, speaking: "unassessed", updatedAt: "2026-11-02T00:00:00Z" },
      },
    },
  });
  expect(selected).toEqual([{ lessonNumber: 1, targetId: id }]);
  expect(selectWeakPronunciationTargets({})).toEqual([]);
});
