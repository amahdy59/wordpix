import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { LearningPathStep } from "../shared/LearningPathStep";
import { I18nProvider } from "../context/I18nContext";
import { COURSE_UNITS, LEARNING_PATH_UNIT_IDS } from "../data/courseCatalog";

const unit = COURSE_UNITS[LEARNING_PATH_UNIT_IDS[0]];
function setup(mastered: number, current = false, familiar = 0) {
  const dispatch = vi.fn();
  render(
    <I18nProvider>
      <ol>
        <LearningPathStep
          unit={unit}
          step={1}
          mastered={mastered}
          familiar={familiar}
          due={0}
          isCurrent={current}
          priority={false}
          artworkMode="photos"
          viewMode="map"
          dispatch={dispatch}
        />
      </ol>
    </I18nProvider>
  );
  return dispatch;
}
describe("Learning journey progress", () => {
  it("identifies the recommended step and opens the stable unit ID", async () => {
    const dispatch = setup(0, true);
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("Your next step")).toBeVisible();
    await userEvent.click(button);
    expect(dispatch).toHaveBeenCalledWith({
      type: "GO",
      to: "lesson-entry",
      unitId: unit.id,
      returnTo: "learn",
    });
  });
  it("does not mark partial mastery as completed", () => {
    setup(unit.wordIds.length - 1, false, unit.wordIds.length);
    expect(screen.queryByText("Mastered")).not.toBeInTheDocument();
    expect(screen.getByText("In progress")).toBeVisible();
  });
  it("marks mastery only when every word is strong", () => {
    setup(unit.wordIds.length);
    expect(screen.getByText("Mastered")).toBeVisible();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
  });
  it("keeps future units available for exploration", () => {
    setup(0);
    expect(screen.getByText("Explore anytime")).toBeVisible();
    expect(screen.getByRole("button")).toBeEnabled();
  });
});
