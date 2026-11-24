import { describe, it, expect } from "vitest";
import { getBusinessUnit, BUSINESS_UNITS } from "../learning/business/businessCatalog";

/**
 * Independently verified expected answer keys and texts for the 13 confirmed conflicts
 * plus q-6-8 (repaired "ould" typo and answer alignment).
 * Derived from the lesson passages and explanations, NOT from the faulty catalog keys.
 */
export const VERIFIED_BUSINESS_ANSWERS: Record<
  string,
  { unitId: string; expectedKey: string; expectedText: string; rationale: string }
> = {
  "q-1-1": {
    unitId: "unit-01",
    expectedKey: "A",
    expectedText: "For a software company.",
    rationale: "Daniel explicitly states: 'I work for a software company.'",
  },
  "q-1-2": {
    unitId: "unit-01",
    expectedKey: "B",
    expectedText: "Works with business clients after they start using the software.",
    rationale: "Daniel explains his main customer-success role.",
  },
  "q-1-4": {
    unitId: "unit-01",
    expectedKey: "A",
    expectedText: "Training beginners to use AI/digital tools.",
    rationale: "Both Mariam and Daniel find common ground in training beginners on AI/digital tools.",
  },
  "q-1-5": {
    unitId: "unit-01",
    expectedKey: "B",
    expectedText: "role",
    rationale: "The vocabulary bank defines 'role' as your function or position in an organisation.",
  },
  "q-1-7": {
    unitId: "unit-01",
    expectedKey: "A",
    expectedText: "work on",
    rationale: "The vocabulary bank defines 'work on' as spending time developing or completing something.",
  },
  "q-1-8": {
    unitId: "unit-01",
    expectedKey: "B",
    expectedText: "for",
    rationale: "The usage guide specifies 'work for' + Organisation/Employer (e.g., 'a logistics company').",
  },
  "q-1-10": {
    unitId: "unit-01",
    expectedKey: "A",
    expectedText: "on",
    rationale: "The usage guide specifies 'work on' + Project/Task (e.g., 'a new product launch').",
  },
  "q-6-1": {
    unitId: "unit-06",
    expectedKey: "A",
    expectedText: "sales summary, corrected invoice, presentation slides",
    rationale: "Nour receives three requests: a sales summary, a corrected invoice, and presentation slides.",
  },
  "q-6-2": {
    unitId: "unit-06",
    expectedKey: "B",
    expectedText: "It affects payment, is urgent, and takes little time.",
    rationale: "Nour prioritizes the invoice because it affects payment, is urgent, and takes little time.",
  },
  "q-6-4": {
    unitId: "unit-06",
    expectedKey: "A",
    expectedText: "Priorities and timing.",
    rationale: "Nour makes her priorities and timing visible to colleagues.",
  },
  "q-6-5": {
    unitId: "unit-06",
    expectedKey: "B",
    expectedText: "priority",
    rationale: "The definition of 'priority' is something that should be dealt with before other things.",
  },
  "q-6-7": {
    unitId: "unit-06",
    expectedKey: "A",
    expectedText: "push back",
    rationale: "The phrasal verb 'push back' means to move something to a later time.",
  },
  "q-6-8": {
    unitId: "unit-06",
    expectedKey: "B",
    expectedText: "Could",
    rationale: "'Could we move the review to tomorrow morning?' is the correct polite request.",
  },
  "q-6-10": {
    unitId: "unit-06",
    expectedKey: "A",
    expectedText: "can",
    rationale: "'I can help after 1:30' indicates capability/availability in the context.",
  },
};

describe("Phase A: Business Assessment Defects Reproduction & Repair", () => {
  describe("A1. Confirmed Answer Key Conflicts", () => {
    for (const [qid, expected] of Object.entries(VERIFIED_BUSINESS_ANSWERS)) {
      it(`grades ${qid} in ${expected.unitId} correctly according to lesson evidence`, () => {
        const unit = getBusinessUnit(expected.unitId);
        expect(unit).toBeDefined();
        const question = unit!.exercises.find((q) => q.id === qid);
        expect(question).toBeDefined();

        // 1. The question's correctAnswer must match the verified expected key
        expect(question!.correctAnswer, `${qid} correctAnswer key mismatch`).toBe(expected.expectedKey);

        // 2. The chosen option's text must match the verified expected text
        const correctOpt = question!.options.find((o) => o.key === question!.correctAnswer);
        expect(correctOpt).toBeDefined();
        expect(correctOpt!.text.trim(), `${qid} option text mismatch`).toBe(expected.expectedText);

        // 3. The explanation must support the correct answer, not an incorrect option
        expect(question!.explanation).toBeTruthy();
        expect(question!.explanation.toLowerCase()).toContain(expected.expectedText.toLowerCase());
      });
    }

    it("verifies that no question has an explanation prefix contradicting the correct answer", () => {
      for (const unit of BUSINESS_UNITS) {
        for (const q of unit.exercises) {
          const correctOpt = q.options.find((o) => o.key === q.correctAnswer);
          expect(correctOpt, `Missing option for key ${q.correctAnswer} in ${unit.id}/${q.id}`).toBeDefined();

          const expl = (q.explanation || "").trim();
          const explPrefix = expl.split("—")[0].split(" - ")[0].split(":")[0].trim().toLowerCase();

          for (const opt of q.options) {
            const optText = opt.text.trim().toLowerCase();
            if (optText === explPrefix && opt.key !== q.correctAnswer) {
              expect.fail(
                `Contradiction in ${unit.id}/${q.id}: explanation starts with option ${opt.key} ("${opt.text}") but correctAnswer is ${q.correctAnswer} ("${correctOpt!.text}")`
              );
            }
          }
        }
      }
    });

    it("verifies unique option IDs, nonempty options, and no duplicate option text per question", () => {
      for (const unit of BUSINESS_UNITS) {
        for (const q of unit.exercises) {
          const keys = q.options.map((o) => o.key);
          expect(new Set(keys).size, `Duplicate option keys in ${unit.id}/${q.id}`).toBe(keys.length);

          const texts = q.options.map((o) => o.text.trim().toLowerCase());
          expect(new Set(texts).size, `Duplicate option texts in ${unit.id}/${q.id}`).toBe(texts.length);

          for (const opt of q.options) {
            expect(opt.text.trim().length, `Empty option text in ${unit.id}/${q.id}`).toBeGreaterThan(0);
          }
        }
      }
    });
  });

  describe("A2. Empty Business Units (Units 20, 22, 29)", () => {
    it("ensures every Business unit has a nonempty exercises array with at least 10 questions", () => {
      for (const unit of BUSINESS_UNITS) {
        expect(
          unit.exercises.length,
          `Unit ${unit.unitNumber} (${unit.id}) has ${unit.exercises.length} exercises, expected >= 10`
        ).toBeGreaterThanOrEqual(10);
      }
    });

    it("ensures Unit 20 (Project Tradeoffs) has 10 lesson-aligned questions", () => {
      const u20 = getBusinessUnit("unit-20");
      expect(u20).toBeDefined();
      expect(u20!.exercises).toHaveLength(10);
    });

    it("ensures Unit 22 (Management Conversations) has 10 lesson-aligned questions", () => {
      const u22 = getBusinessUnit("unit-22");
      expect(u22).toBeDefined();
      expect(u22!.exercises).toHaveLength(10);
    });

    it("ensures Unit 29 (Scaling Business) has 10 lesson-aligned questions", () => {
      const u29 = getBusinessUnit("unit-29");
      expect(u29).toBeDefined();
      expect(u29!.exercises).toHaveLength(10);
    });
  });
});
