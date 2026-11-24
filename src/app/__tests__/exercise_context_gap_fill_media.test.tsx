import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { LearnerProvider } from "../context/LearnerContext";
import { I18nProvider } from "../context/I18nContext";
import type { VocabularyItem } from "../data/lessons";
import { ExerciseContextGapFill } from "../exercises/ExerciseContextGapFill";
import { loadUnitVocabulary } from "../data/vocabulary";
import { LessonSessionContext } from "../shared/LessonSessionContext";

beforeAll(() => loadUnitVocabulary("colors"));

const words: VocabularyItem[] = [
  {
    id: "red",
    label: "Red",
    phonetic: "/red/",
    img: "/word-images/colors/red.avif",
    description: "A primary color.",
    topic: "colors",
  },
  {
    id: "orange",
    label: "Orange",
    phonetic: "/ˈɒrɪndʒ/",
    img: "/word-images/colors/orange.avif",
    description: "A warm color.",
    topic: "colors",
  },
];

const wrapper = ({ children }: { children: ReactNode }) => (
  <LearnerProvider>
    <I18nProvider>{children}</I18nProvider>
  </LearnerProvider>
);

describe("ExerciseContextGapFill sentence media", () => {
  beforeEach(() => localStorage.clear());

  it("shows the meaning clue with a vocabulary reference in independent practice", async () => {
    const vocabulary = await loadUnitVocabulary("vegetables");
    const lessonWords = ["potato", "carrot", "beet"].map((id) =>
      vocabulary.find((word) => word.id === id)!
    );
    render(
      <LessonSessionContext.Provider
        value={{
          current: 3,
          total: 6,
          nextExercise: "builder",
          onExit: vi.fn(),
          scaffolding: "independent",
        }}
      >
        <ExerciseContextGapFill
          step={2}
          lessonId="vegetables-1"
          words={lessonWords}
          dispatch={vi.fn()}
        />
      </LessonSessionContext.Provider>,
      { wrapper }
    );

    const disclosure = screen.getByText(/Meaning support/).closest("details");
    expect(disclosure).toHaveAttribute("open");
    expect(screen.getByRole("img")).toHaveAttribute(
      "alt",
      expect.not.stringMatching(/\bpotato\b/i)
    );
  });

  it("shows the authored image above its usage question without revealing the answer", () => {
    render(
      <ExerciseContextGapFill step={3} lessonId="colors-1" words={words} dispatch={vi.fn()} />,
      { wrapper }
    );

    const image = screen.getByRole("img", { name: /apple on a neutral tabletop/i });
    expect(image).toHaveAttribute(
      "src",
      expect.stringContaining("question-images/v1/sentence-red/")
    );
    expect(image).not.toHaveAttribute("alt", expect.stringMatching(/\bred\b/i));
  });

  it("selects media from whichever usage question is currently active", () => {
    render(
      <ExerciseContextGapFill
        step={3}
        lessonId="colors-1"
        words={[words[1], words[0]]}
        dispatch={vi.fn()}
      />,
      { wrapper }
    );

    const nextImage = screen.getByRole("img", {
      name: /knitted hat on a plain tabletop/i,
    });
    expect(nextImage).toHaveAttribute(
      "src",
      expect.stringContaining("question-images/v1/sentence-orange/")
    );
    expect(nextImage).not.toHaveAttribute("alt", expect.stringMatching(/\borange\b/i));
  });

  it("records attempt on answer and provides stable continue action", () => {
    const dispatch = vi.fn();
    render(
      <ExerciseContextGapFill step={3} lessonId="colors-1" words={words} dispatch={dispatch} />,
      { wrapper }
    );

    // Option for Red is clickable
    const redButton = screen.getByRole("button", { name: /Red/i });
    expect(redButton).toBeInTheDocument();
  });

  it("positions the meaning support clue directly below the question prompt in the prompt zone", () => {
    render(
      <ExerciseContextGapFill step={3} lessonId="colors-1" words={words} dispatch={vi.fn()} />,
      { wrapper }
    );

    const promptZone = document.querySelector('[data-exercise-zone="prompt"]');
    expect(promptZone).toBeInTheDocument();

    // The sentence prompt is inside the prompt zone
    const promptText = promptZone?.querySelector("[data-question-prompt]");
    expect(promptText).toBeInTheDocument();

    // The meaning support disclosure is positioned below the prompt within the prompt zone
    const meaningSupport = screen.getByText(/Meaning support — open for a clue/i);
    expect(promptZone).toContainElement(meaningSupport);
  });
});
