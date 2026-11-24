import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nProvider } from "../context/I18nContext";
import {
  CurriculumQuizEngine,
  type QuizQuestion,
  type QuizResult,
} from "../shared/CurriculumQuizEngine";
import { createQuizAttempt, quizRevision, type QuizAttempt } from "../learning/shared/quizAttempt";
import {
  saveBusinessQuizAttempt,
  recordBusinessQuizResult,
  type BusinessProgress,
} from "../learning/business/businessProgress";
import { mergeSpecialistRecord } from "../../lib/persistence/specialistProgress";

const questions: QuizQuestion[] = [
  {
    id: "a",
    stem: "Choose a client.",
    correctValue: "client",
    explanation: "A client receives a professional service.",
    options: [
      { value: "client", label: "A client", prefix: "A", accessibleLabel: "A: A client" },
      { value: "supplier", label: "A supplier", prefix: "B", accessibleLabel: "B: A supplier" },
    ],
  },
  {
    id: "b",
    stem: "Choose a supplier.",
    correctValue: "supplier",
    options: [
      { value: "client", label: "A client", prefix: "A", accessibleLabel: "A: A client" },
      { value: "supplier", label: "A supplier", prefix: "B", accessibleLabel: "B: A supplier" },
    ],
  },
];
function mount(
  initialAttempt?: QuizAttempt,
  onSaveAttempt: (a: QuizAttempt) => void = vi.fn(),
  onComplete: (r: QuizResult) => void = vi.fn(),
  changed = questions
) {
  return render(
    <I18nProvider>
      <CurriculumQuizEngine
        unitId="unit-01"
        questions={changed}
        initialAttempt={initialAttempt}
        deliberateSubmission
        randomizeOptions
        suppressGenericCanDo
        onSaveAttempt={onSaveAttempt}
        onComplete={onComplete}
      />
    </I18nProvider>
  );
}
it("restores actual navigation, unsubmitted draft, option order and independent outcomes after remount", async () => {
  let progress: BusinessProgress = {};
  const save = (a: QuizAttempt) => {
    progress = saveBusinessQuizAttempt(progress, "unit-01", JSON.parse(JSON.stringify(a)));
  };
  const view = mount(undefined, save);
  await userEvent.click(screen.getByRole("radio", { name: /A client/ }));
  expect(progress["unit-01"].quizAttempt?.submittedAnswers).toEqual({});
  await userEvent.click(screen.getByRole("button", { name: /Check answer/i }));
  await userEvent.click(screen.getByRole("button", { name: /Next question/i }));
  await userEvent.click(screen.getByRole("radio", { name: /A supplier/ }));
  const attempt = progress["unit-01"].quizAttempt!;
  const order = screen.getAllByRole("radio").map((radio) => radio.textContent);
  expect(attempt.currentQuestionIndex).toBe(1);
  expect(attempt.submittedAnswers).toEqual({ a: "client" });
  expect(attempt.draftAnswers).toEqual({ a: "client", b: "supplier" });
  expect(attempt.firstOutcomes).toEqual({ a: true });
  view.unmount();
  mount(attempt, save);
  expect(screen.getByRole("heading", { name: /Choose a supplier\./ })).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: /A supplier/ })).toBeChecked();
  expect(screen.getAllByRole("radio").map((radio) => radio.textContent)).toEqual(order);
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});
it("completes once, reopens results without a duplicate, and keeps missed practice separate", async () => {
  const a = createQuizAttempt(questions, true);
  a.submittedAnswers = { a: "supplier", b: "supplier" };
  a.firstOutcomes = { a: false, b: true };
  a.currentQuestionIndex = 1;
  let saved = a;
  const complete = vi.fn();
  const save = (value: QuizAttempt) => {
    saved = value;
  };
  const view = mount(a, save, complete);
  await userEvent.click(screen.getByRole("button", { name: /View results/i }));
  expect(complete).toHaveBeenCalledWith(
    expect.objectContaining({ attemptId: a.attemptId, correct: 1, total: 2 })
  );
  expect(saved.completedAt).toBeTruthy();
  view.unmount();
  mount(saved, save, complete);
  expect(screen.getByRole("heading", { name: /Quiz completed/i })).toBeInTheDocument();
  expect(complete).toHaveBeenCalledTimes(1);
  await userEvent.click(screen.getByRole("button", { name: /Practise missed/i }));
  expect(saved.mode).toBe("practice");
  expect(saved.questionIds).toEqual(["a"]);
  expect(saved.attemptId).not.toBe(a.attemptId);
  await userEvent.click(screen.getByRole("radio", { name: /A client/ }));
  await userEvent.click(screen.getByRole("button", { name: /Check answer/i }));
  await userEvent.click(screen.getByRole("button", { name: /View results/i }));
  expect(complete).toHaveBeenCalledTimes(1);
});
it("archives a superseded attempt and restarts changed content without applying previous answers", () => {
  const old = createQuizAttempt(questions, true);
  old.submittedAnswers = { a: "client" };
  const changed = questions.map((q) => ({ ...q, stem: q.stem + " Revised." }));
  let progress = saveBusinessQuizAttempt({}, "unit-01", old);
  const view = mount(
    old,
    (next) => {
      progress = saveBusinessQuizAttempt(progress, "unit-01", next);
    },
    vi.fn(),
    changed
  );
  expect(progress["unit-01"].quizAttempt?.revision).toBe(quizRevision(changed));
  expect(progress["unit-01"].quizAttempt?.submittedAnswers).toEqual({});
  expect(progress["unit-01"].archivedQuizAttempts).toEqual([old]);
  view.unmount();
});
it("deduplicates result identity and preserves concurrent history during merge", () => {
  let progress = recordBusinessQuizResult({}, "unit-01", 2, 2, "same", "r");
  progress = recordBusinessQuizResult(progress, "unit-01", 2, 2, "same", "r");
  expect(progress["unit-01"].quizHistory).toHaveLength(1);
  const left = { updatedAt: "2026-11-01", quizHistory: [{ attemptId: "a", score: 1 }] };
  const right = { updatedAt: "2026-11-02", quizHistory: [{ attemptId: "b", score: 2 }] };
  expect(mergeSpecialistRecord(left, right).quizHistory.map((item) => item.attemptId)).toEqual([
    "a",
    "b",
  ]);
});
