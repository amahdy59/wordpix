import { describe, expect, it } from "vitest";
import conversationCatalog from "../learning/conversation/conversationCatalog.json";

describe("Phase D: Conversation Catalog Enhancements Verification", () => {
  it("verifies zero trailing ' ---' artifacts in any option across all 40 units", () => {
    let artifactCount = 0;
    for (const unit of conversationCatalog) {
      for (const question of unit.quiz || []) {
        for (const opt of question.options || []) {
          if (opt.text.includes("---")) {
            artifactCount++;
          }
        }
      }
    }
    expect(artifactCount).toBe(0);
  });

  it("verifies all 400 quiz questions have item-specific rationale entries", () => {
    let genericFormulaCount = 0;
    let totalQuestions = 0;

    for (const unit of conversationCatalog) {
      for (const question of unit.quiz || []) {
        totalQuestions++;
        const exp = question.explanation || "";
        if (/is the correct answer according to|specifically means.*describing this concept|According to the discussion/i.test(exp)) {
          genericFormulaCount++;
        }
        expect(exp.trim().length).toBeGreaterThan(15);
      }
    }

    expect(totalQuestions).toBe(400);
    expect(genericFormulaCount).toBe(0);
  });

  it("verifies all 120 warmup prompts have non-empty Arabic support fields", () => {
    let emptyArCount = 0;
    let totalPrompts = 0;

    for (const unit of conversationCatalog) {
      for (const prompt of unit.warmup?.prompts || []) {
        totalPrompts++;
        if (!prompt.ar || prompt.ar.trim() === "") {
          emptyArCount++;
        }
      }
    }

    expect(totalPrompts).toBe(120);
    expect(emptyArCount).toBe(0);
  });
});
