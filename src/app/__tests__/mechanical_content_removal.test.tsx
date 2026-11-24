import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { getOrGenerateStoryBundle } from "../data/storyTalesDictionary";
import { getRichSentence } from "../exercises/exerciseContent";
import { getLexiconEntry } from "../data/lexiconCore";
import { ExerciseStory } from "../exercises/ExerciseStory";
import { ExerciseContextFill } from "../exercises/ExerciseContextFill";
import { ExerciseContextGapFill } from "../exercises/ExerciseContextGapFill";
import { ExerciseSentenceBuilder } from "../exercises/ExerciseSentenceBuilder";
import { I18nProvider } from "../context/I18nContext";
import type { VocabularyItem } from "../data/courseCatalog";
import type { LessonUsageData } from "../data/usageTypes";
import en from "../../i18n/en.json";
import ar from "../../i18n/ar.json";

vi.mock("../data/usageRegistry", () => ({ loadLessonUsage: vi.fn(async () => null) }));
vi.mock("../data/lessonStoryLoader", () => ({ loadLessonStory: vi.fn(async () => undefined) }));

const words = [
  {
    id: "unreviewed-example",
    label: "Intend",
    topic: "test",
    img: "",
    description: "To have a plan.",
  },
] as VocabularyItem[];
beforeEach(() => localStorage.clear());

describe("mechanical content is never substituted for missing authored material", () => {
  it("cannot produce the Hadith word-insertion narrative or its fabricated quiz", () => {
    expect(
      getOrGenerateStoryBundle("hadith-niyyah-1", "Hadith: Niyyah", [
        { id: "judged", label: "Judged" },
        { id: "intend", label: "Intend" },
      ])
    ).toBeNull();
  });

  it("does not present unknown dictionary words as an everyday example", () => {
    const entry = getLexiconEntry({}, "unreviewed-example", "Intend");
    expect(entry.exampleSentence).toBe("");
    expect(entry.exampleArabic).toBe("");
    expect(entry.sentences).toEqual([]);
    expect(getRichSentence(words[0]).contextual).toBe(false);
  });

  it("does not invent completion quizzes for an absent answer or a substring", () => {
    const usage = {
      lessonId: "custom-1",
      globalOrder: 1,
      reading: { title: "At work", text: "Omar arrived early." },
      usage: {
        goal: "Arrange a meeting.",
        canDoStatement: "I can arrange a meeting.",
        scenes: [
          {
            scenario: "We walk carefully.",
            chunkNumber: 1,
            check: { expectedAnswer: "car", options: ["car", "bus"] },
          },
          {
            scenario: "We go by train.",
            chunkNumber: 2,
            check: { expectedAnswer: "train", options: ["train", "Train"] },
          },
        ],
      },
    } as LessonUsageData;
    expect(getOrGenerateStoryBundle("custom-1", "Travel", words, usage)?.quiz).toEqual([]);
  });

  it("retains a genuine completion and escapes punctuation in the target", () => {
    const usage = {
      lessonId: "custom-1",
      globalOrder: 1,
      reading: { title: "Getting there", text: "We go by car." },
      usage: {
        goal: "Choose transport.",
        canDoStatement: "I can choose transport.",
        scenes: [
          {
            scenario: "We go by car.",
            chunkNumber: 1,
            check: { expectedAnswer: "car", options: ["car", "bus"] },
          },
          {
            scenario: "Use the C++ compiler.",
            chunkNumber: 2,
            check: { expectedAnswer: "C++", options: ["C++", "Java"] },
          },
        ],
      },
    } as LessonUsageData;
    const quiz = getOrGenerateStoryBundle("custom-1", "Transport", words, usage)?.quiz;
    expect(quiz).toHaveLength(2);
    expect(quiz?.[0].question).toContain("We go by _____.");
    expect(quiz?.[1].question).toContain("Use the _____ compiler.");
  });

  it.each(["en", "ar"] as const)(
    "shows honest story/dialogue/quiz states in %s and allows continuation without an answer",
    async (language) => {
      localStorage.setItem("wordpix:interface-lang", language);
      const t = language === "ar" ? ar : en;
      const dispatch = vi.fn();
      render(
        <I18nProvider>
          <ExerciseStory step={5} words={words} lessonId="bedroom-3" dispatch={dispatch} />
        </I18nProvider>
      );
      for (const name of [t.story.tabDialogue, t.story.tabStory, t.story.tabQuiz]) {
        fireEvent.click(await screen.findByRole("button", { name }));
        expect(await screen.findByText(t.contentReview.unavailableTitle)).toBeVisible();
        expect(
          screen.queryByText(/Have you seen the new|Alex arrived at|used the intend/iu)
        ).not.toBeInTheDocument();
      }
      fireEvent.click(screen.getByRole("button", { name: t.action.continue }));
      expect(dispatch).toHaveBeenCalledWith({ type: "LESSON_NEXT" });
      expect(dispatch.mock.calls.some(([action]) => action.type === "LESSON_ATTEMPT")).toBe(false);
    }
  );

  it.each([ExerciseContextFill, ExerciseContextGapFill, ExerciseSentenceBuilder])(
    "does not assess a word-identification frame as contextual practice",
    async (Exercise) => {
      const dispatch = vi.fn();
      render(
        <I18nProvider>
          <Exercise step={3} words={words} lessonId="bedroom-3" dispatch={dispatch} />
        </I18nProvider>
      );
      await waitFor(() =>
        expect(screen.getByRole("button", { name: en.action.continue })).toBeEnabled()
      );
      expect(screen.queryByText(/The word is intend/iu)).not.toBeInTheDocument();
      fireEvent.keyDown(window, { key: "1" });
      expect(dispatch.mock.calls.some(([action]) => action.type === "LESSON_ATTEMPT")).toBe(false);
      fireEvent.click(screen.getByRole("button", { name: en.action.continue }));
      expect(dispatch).toHaveBeenCalledWith({ type: "LESSON_NEXT" });
    }
  );
});
