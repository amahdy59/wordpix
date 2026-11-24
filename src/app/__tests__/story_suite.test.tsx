import { describe, it, expect } from "vitest";
import { getOrGenerateStoryBundle, STORY_TALES_DICTIONARY } from "../data/storyTalesDictionary";
import { BEDROOM_GROUPS, BEDROOM_VOCABULARY } from "../data/lessons";

describe("Story Mastery Suite & Comprehension Quiz Integrity", () => {
  it("preserves authored bedroom stories and leaves unauthored groups unavailable", () => {
    for (const group of BEDROOM_GROUPS) {
      const bundle = getOrGenerateStoryBundle(
        group.id,
        group.name,
        BEDROOM_VOCABULARY.filter((w) => group.wordIds.includes(w.id))
      );

      if (!STORY_TALES_DICTIONARY[group.id]) {
        expect(bundle).toBeNull();
        continue;
      }
      expect(bundle).not.toBeNull();
      if (!bundle) throw new Error("Authored story missing");
      expect(bundle.passages.length).toBeGreaterThanOrEqual(3);
      expect(bundle.quiz.length).toBeGreaterThanOrEqual(3);

      // Verify each passage has English and Arabic content
      for (const passage of bundle.passages) {
        expect(passage.title).toBeTruthy();
        expect(passage.text).toBeTruthy();
        expect(passage.textArabic).toBeTruthy();
        expect(passage.partNumber).toBeGreaterThanOrEqual(1);
      }

      // Verify each quiz question has options, valid correctIndex, and explanation
      for (const q of bundle.quiz) {
        expect(q.question).toBeTruthy();
        expect(q.options.length).toBe(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(4);
        expect(q.explanation).toBeTruthy();
        expect(q.explanationArabic).toBeTruthy();
      }
    }
  });

  it("leaves missing stories unavailable instead of inventing a narrative", () => {
    const customBundle = getOrGenerateStoryBundle("custom_group", "Art & Craft", [
      { id: "brush", label: "Brush" },
      { id: "canvas", label: "Canvas" },
      { id: "paint", label: "Paint" },
    ]);

    expect(customBundle).toBeNull();
  });
});
