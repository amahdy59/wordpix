import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nProvider } from "../context/I18nContext";
import { CurriculumQuizEngine, type QuizQuestion } from "../shared/CurriculumQuizEngine";

const sampleQuestions: QuizQuestion[] = [
  {
    id: "q-1-1",
    stem: "Daniel works for what kind of company?",
    correctValue: "A",
    explanation: "Daniel works for a software company.",
    options: [
      { value: "A", label: "For a software company.", prefix: "A", accessibleLabel: "A: For a software company." },
      { value: "B", label: "For a retail bank.", prefix: "B", accessibleLabel: "B: For a retail bank." },
      { value: "C", label: "For an insurance firm.", prefix: "C", accessibleLabel: "C: For an insurance firm." },
    ],
  },
  {
    id: "q-1-2",
    stem: "What is Daniel's primary responsibility?",
    correctValue: "B",
    explanation: "Works with business clients after they start using the software.",
    options: [
      { value: "A", label: "Cold-calling prospective leads.", prefix: "A", accessibleLabel: "A: Cold-calling prospective leads." },
      { value: "B", label: "Working with business clients.", prefix: "B", accessibleLabel: "B: Working with business clients." },
    ],
  },
];

describe("CurriculumQuizEngine Hardening", () => {
  it("renders an accessible unavailable card when question list is empty", () => {
    render(
      <I18nProvider>
        <CurriculumQuizEngine questions={[]} />
      </I18nProvider>
    );

    const statusRegion = screen.getByRole("status");
    expect(statusRegion).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /unavailable|no questions/i })).toBeInTheDocument();
  });

  it("suppresses generic A2 Can-Do scenario fallback on specialist units", async () => {
    render(
      <I18nProvider>
        <CurriculumQuizEngine
          questions={sampleQuestions}
          unitId="unit-01"
          suppressGenericCanDo={true}
        />
      </I18nProvider>
    );

    // Answer both questions
    await userEvent.click(screen.getByRole("radio", { name: /software company/i }));
    await userEvent.click(screen.getByRole("button", { name: /next question/i }));
    await userEvent.click(screen.getByRole("radio", { name: /working with business clients/i }));
    await userEvent.click(screen.getByRole("button", { name: /view results/i }));

    // Completion screen is shown
    expect(screen.getByRole("heading", { name: /quiz completed/i })).toBeInTheDocument();

    // Generic Everyday Communication Can-Do challenge must NOT be present
    expect(screen.queryByText(/Everyday Communication/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Real-World Can-Do Challenge/i)).not.toBeInTheDocument();
  });

  it("supports deliberate submission mode before grading and feedback", async () => {
    render(
      <I18nProvider>
        <CurriculumQuizEngine
          questions={sampleQuestions}
          deliberateSubmission={true}
        />
      </I18nProvider>
    );

    const option = screen.getByRole("radio", { name: /software company/i });
    await userEvent.click(option);

    // Feedback should NOT be visible immediately
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    // Check answer button should be visible and clickable
    const checkBtn = screen.getByRole("button", { name: /check answer/i });
    expect(checkBtn).toBeInTheDocument();
    expect(checkBtn).not.toBeDisabled();

    // Click check answer
    await userEvent.click(checkBtn);

    // Feedback should now be visible
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByText("Daniel works for a software company.")).toBeInTheDocument();
  });

  it("restores previously saved attempts upon entry and emits attempt saves", async () => {
    const onSaveAttempt = vi.fn();
    render(
      <I18nProvider>
        <CurriculumQuizEngine
          questions={sampleQuestions}
          initialAttempt={{
            answers: { "q-1-1": "A" },
            completed: false,
          }}
          onSaveAttempt={onSaveAttempt}
        />
      </I18nProvider>
    );

    // First question should already be answered and show feedback
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByText("Daniel works for a software company.")).toBeInTheDocument();

    // Advance to Q2 and answer it
    await userEvent.click(screen.getByRole("button", { name: /next question/i }));
    await userEvent.click(screen.getByRole("radio", { name: /working with business clients/i }));

    expect(onSaveAttempt).toHaveBeenCalledWith(
      expect.objectContaining({
        answers: expect.objectContaining({ "q-1-1": "A", "q-1-2": "B" }),
        score: 2,
        total: 2,
      })
    );
  });
});
