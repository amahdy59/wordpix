import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../context/I18nContext";
import { HadithPractice } from "../learning/hadith/HadithPractice";
import type { HadithExerciseSet } from "../learning/hadith/hadithExerciseCatalog";

vi.mock("../shared/QuestionImage", () => ({
  QuestionImage: ({ onExhausted, onLoad }: { onExhausted: () => void; onLoad: () => void }) => (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Image lifecycle events simulate media failure and recovery.
    <img alt="Practice illustration" onError={onExhausted} onLoad={onLoad} />
  ),
}));

describe("Hadith Image Failure Defect Reproduction & Repair", () => {
  const makeExerciseSet = (imageRef: string): HadithExerciseSet => ({
    lessonId: "hadith-test",
    exercises: [
      {
        id: "ex-img-1",
        type: "image-choice",
        prompt: "Which image matches the virtue described in the Hadith?",
        imageRef,
        answerId: "opt-correct",
        options: [
          { id: "opt-1", label: "Breaking promises" },
          { id: "opt-correct", label: "Fulfilling trusts and commitments" },
          { id: "opt-2", label: "Ignoring responsibilities" },
          { id: "opt-3", label: "Speaking without thinking" },
        ],
        feedback: "Fulfilling trusts is a foundational Islamic virtue.",
      },
    ],
  });

  it("does not leak the correct answer text when imageRef is empty or missing", () => {
    const { container } = render(
      <I18nProvider>
        <HadithPractice exerciseSet={makeExerciseSet("")} onScoreChange={vi.fn()} />
      </I18nProvider>
    );

    const correctAnswerText = "Fulfilling trusts and commitments";

    // In the baseline defect, when imageRef is empty or failed,
    // HadithPractice passes clue={exercise.options.find(o => o.id === exercise.answerId)?.label}
    // to HadithImageClue, which renders <ScenePlaceholder clue={clue} />.
    // ScenePlaceholder then displays `<p>{clue}</p>`.
    const nonOptionElements = container.querySelectorAll("p, span, div:not([role='radio'])");
    for (const el of nonOptionElements) {
      if (el.closest("label") || el.closest("[role='radio']")) continue;
      expect(el.textContent?.trim(), "Leaked correct answer in placeholder/clue").not.toBe(
        correctAnswerText
      );
    }

    // Verify accessible unavailable status is shown
    expect(screen.getByRole("status", { name: /illustration unavailable/i })).toBeInTheDocument();
  });

  it("provides an accessible retry action when an image with a reference fails", () => {
    const { container } = render(
      <I18nProvider>
        <HadithPractice
          exerciseSet={makeExerciseSet("hadith-test-image")}
          onScoreChange={vi.fn()}
        />
      </I18nProvider>
    );

    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    fireEvent.error(img!);
    const retryBtn = screen.getByRole("button", { name: /retry/i });
    expect(
      screen.getByRole("radio", { name: "Fulfilling trusts and commitments" })
    ).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(retryBtn);
    const retried = container.querySelector("img");
    expect(retried).not.toBeNull();
    fireEvent.load(retried!);
    expect(
      screen.getByRole("radio", { name: "Fulfilling trusts and commitments" })
    ).not.toHaveAttribute("aria-disabled", "true");
  });

  it("never grades a missing illustration and recovers after a successful retry", () => {
    const score = vi.fn();
    const available = vi.fn();
    const { container } = render(
      <I18nProvider>
        <HadithPractice
          exerciseSet={makeExerciseSet("review-image")}
          onScoreChange={score}
          onAssessmentAvailability={available}
        />
      </I18nProvider>
    );
    const option = screen.getByRole("radio", { name: "Fulfilling trusts and commitments" });
    expect(option).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(option);
    expect(score).not.toHaveBeenCalledWith(100);
    fireEvent.error(container.querySelector("img")!);
    expect(available).toHaveBeenLastCalledWith(false);
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    fireEvent.load(container.querySelector("img")!);
    fireEvent.click(option);
    expect(score).toHaveBeenLastCalledWith(100);
    expect(available).toHaveBeenLastCalledWith(true);
  });
});
