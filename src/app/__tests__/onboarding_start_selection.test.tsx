import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LanguageSelect } from "../onboarding/LanguageSelect";
import { I18nProvider } from "../context/I18nContext";
import type { PlacementRecommendation } from "../onboarding/placementRecommendation";

const { setPreferences } = vi.hoisted(() => ({ setPreferences: vi.fn() }));
vi.mock("../data/progress", () => ({ useProgress: () => ({ setPreferences }) }));
vi.mock("../onboarding/PlacementQuizModal", () => ({
  PlacementQuizModal: ({
    isOpen,
    onComplete,
    onClose,
  }: {
    isOpen: boolean;
    onComplete: (value: PlacementRecommendation) => void;
    onClose: () => void;
  }) =>
    isOpen ? (
      <button
        onClick={() => {
          onComplete({
            level: "A2",
            startingUnitId: "classroom",
            correctCount: 4,
            totalQuestions: 10,
          });
          onClose();
        }}
      >
        Finish placement fixture
      </button>
    ) : null,
}));

beforeEach(() => setPreferences.mockClear());
function setup() {
  const dispatch = vi.fn();
  render(
    <I18nProvider>
      <LanguageSelect dispatch={dispatch} />
    </I18nProvider>
  );
  return { dispatch, user: userEvent.setup() };
}

describe("Onboarding starting unit", () => {
  it("retains the placement unit when its recommended level is accepted", async () => {
    const { user, dispatch } = setup();
    await user.click(screen.getByRole("button", { name: "Suggest a starting point" }));
    await user.click(screen.getByRole("button", { name: "Finish placement fixture" }));
    await user.click(screen.getByRole("button", { name: "Start Learning" }));
    expect(setPreferences).toHaveBeenCalledWith(
      expect.objectContaining({ englishLevel: "A2", startingUnitId: "classroom" })
    );
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ to: "lesson-entry", unitId: "classroom" })
    );
  });

  it("uses the chosen level after the learner overrides placement", async () => {
    const { user, dispatch } = setup();
    await user.click(screen.getByRole("button", { name: "Suggest a starting point" }));
    await user.click(screen.getByRole("button", { name: "Finish placement fixture" }));
    await user.click(screen.getByRole("radio", { name: /B1/ }));
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Why are you learning?" }),
      "work"
    );
    await user.click(screen.getByRole("button", { name: "Start Learning" }));
    expect(setPreferences).toHaveBeenCalledWith(
      expect.objectContaining({
        englishLevel: "B1",
        startingUnitId: "business-communication",
        goal: "work",
      })
    );
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ unitId: "business-communication" })
    );
  });
});
