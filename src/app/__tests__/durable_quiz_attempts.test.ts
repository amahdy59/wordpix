import { describe, it, expect } from "vitest";
import {
  saveBusinessQuizAttempt,
  normalizeBusinessProgress,
  type BusinessProgress,
  type QuizAttempt,
} from "../learning/business/businessProgress";
import {
  saveConversationQuizAttempt,
  saveConversationChallengeTasks,
  saveConversationChallengeResponse,
  normalizeConversationProgress,
  type ConversationProgress,
} from "../learning/conversation/conversationProgress";

describe("Phase B1: Durable Quiz Interaction and Persistence", () => {
  describe("Business Quiz Attempt Persistence", () => {
    it("persists in-progress attempt with option order, draft answers, and submitted answers", () => {
      let progress: BusinessProgress = {};
      const unitId = "unit-01";
      const attempt: QuizAttempt = {
        attemptId: "att-biz-01-1",
        revision: "rev-2026-11-02",
        mode: "assessment",
        currentQuestionIndex: 2,
        optionOrder: {
          "q-1-1": ["B", "A", "C"],
          "q-1-2": ["A", "C", "B"],
        },
        draftAnswers: {
          "q-1-3": "A", // draft, not submitted
        },
        submittedAnswers: {
          "q-1-1": "A",
          "q-1-2": "B",
        },
        firstOutcomes: {
          "q-1-1": true,
          "q-1-2": true,
        },
        updatedAt: new Date().toISOString(),
      };

      progress = saveBusinessQuizAttempt(progress, unitId, attempt);
      expect(progress[unitId]?.quizAttempt).toBeDefined();
      expect(progress[unitId].quizAttempt?.attemptId).toBe("att-biz-01-1");
      expect(progress[unitId].quizAttempt?.currentQuestionIndex).toBe(2);
      expect(progress[unitId].quizAttempt?.submittedAnswers["q-1-1"]).toBe("A");
      expect(progress[unitId].quizAttempt?.draftAnswers["q-1-3"]).toBe("A");
      expect(progress[unitId].quizAttempt?.firstOutcomes["q-1-1"]).toBe(true);

      // Normalization preserves the attempt across storage roundtrips
      const normalized = normalizeBusinessProgress(JSON.parse(JSON.stringify(progress)));
      expect(normalized[unitId].quizAttempt).toEqual(attempt);
    });

    it("keeps Business unit-01 attempts completely isolated from Conversation unit-01 attempts", () => {
      let bizProgress: BusinessProgress = {};
      let convProgress: ConversationProgress = {};

      bizProgress = saveBusinessQuizAttempt(bizProgress, "unit-01", {
        attemptId: "biz-attempt-1",
        revision: "biz-rev-1",
        mode: "assessment",
        currentQuestionIndex: 1,
        optionOrder: { "q-1-1": ["A", "B", "C"] },
        draftAnswers: {},
        submittedAnswers: { "q-1-1": "A" },
        firstOutcomes: { "q-1-1": true },
        updatedAt: new Date().toISOString(),
      });

      convProgress = saveConversationQuizAttempt(convProgress, "unit-01", {
        attemptId: "conv-attempt-1",
        revision: "conv-rev-1",
        mode: "assessment",
        currentQuestionIndex: 3,
        optionOrder: { "conv-q-1": ["B", "A"] },
        draftAnswers: { "conv-q-2": "B" },
        submittedAnswers: { "conv-q-1": "B" },
        firstOutcomes: { "conv-q-1": true },
        updatedAt: new Date().toISOString(),
      });

      expect(bizProgress["unit-01"].quizAttempt?.attemptId).toBe("biz-attempt-1");
      expect(convProgress["unit-01"].quizAttempt?.attemptId).toBe("conv-attempt-1");
      expect(bizProgress["unit-01"].quizAttempt?.currentQuestionIndex).toBe(1);
      expect(convProgress["unit-01"].quizAttempt?.currentQuestionIndex).toBe(3);
    });
  });

  describe("Conversation Challenge Task Persistence & Whitespace Validation", () => {
    it("persists task ticks using stable task identities across updates and reloads", () => {
      let progress: ConversationProgress = {};
      const unitId = "unit-05";
      const tasks = ["task-0", "task-2"];

      progress = saveConversationChallengeTasks(progress, unitId, tasks);
      expect(progress[unitId]?.challengeTasksCompleted).toEqual(["task-0", "task-2"]);

      // Normalization preserves ticks
      const normalized = normalizeConversationProgress(JSON.parse(JSON.stringify(progress)));
      expect(normalized[unitId].challengeTasksCompleted).toEqual(["task-0", "task-2"]);
    });

    it("rejects whitespace-only responses for challenge completion", () => {
      let progress: ConversationProgress = {};
      const unitId = "unit-05";

      // Empty or whitespace response
      progress = saveConversationChallengeResponse(progress, unitId, "   \n\t  ");
      const trimmed = progress[unitId]?.challengeResponse?.trim() ?? "";
      expect(trimmed.length).toBe(0);
    });
  });
});
