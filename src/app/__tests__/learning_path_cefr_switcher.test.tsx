import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LearningPath } from "../core/LearningPath";
import { LearnerProvider } from "../context/LearnerContext";
import { I18nProvider } from "../context/I18nContext";
import { LEARNING_PATH_UNIT_IDS } from "../data/courseCatalog";

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <LearnerProvider>
      <I18nProvider>{ui}</I18nProvider>
    </LearnerProvider>
  );
}

describe("LearningPath Sticky CEFR Switcher", () => {
  it("renders the sticky CEFR level navigation pills", () => {
    renderWithProviders(<LearningPath dispatch={vi.fn()} />);

    const nav = screen.getByRole("navigation", { name: /CEFR Levels/i });
    expect(nav).toBeInTheDocument();

    expect(within(nav).getByRole("button", { name: "Pre-A1" })).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "A1" })).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "A2" })).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "B1" })).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "B2" })).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "C1" })).toBeInTheDocument();
    expect(within(nav).queryByRole("button", { name: /^Specialist$/i })).not.toBeInTheDocument();
  });

  it("clicking a CEFR level pill reveals and expands that curriculum phase", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LearningPath dispatch={vi.fn()} />);

    await user.click(screen.getByText("View progress across the full vocabulary catalog"));
    expect(screen.getByText("General English words mastered")).toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: /CEFR Levels/i });
    const b1Pill = within(nav).getByRole("button", { name: "B1" });
    await user.click(b1Pill);

    // Full path is now expanded and B1 stage header is in document
    expect(screen.getByText("General English words mastered")).toBeInTheDocument();
    expect(screen.getByText("B1 Wider World")).toBeInTheDocument();
  });

  it("selects the same curriculum phase from the compact level control", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LearningPath dispatch={vi.fn()} />);

    const level = screen.getByRole("combobox", { name: "CEFR Levels" });
    await user.selectOptions(level, "3");

    expect(level).toHaveValue("3");
    expect(screen.getByRole("button", { name: /B1 Wider World Steps 102–141/ })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
  });

  it("keeps the same ordered unit IDs and actions in Map and List views", async () => {
    const user = userEvent.setup();
    const dispatch = vi.fn();
    renderWithProviders(<LearningPath dispatch={dispatch} />);
    await user.click(
      within(screen.getByRole("navigation", { name: /CEFR Levels/i })).getByRole("button", {
        name: "Pre-A1",
      })
    );

    const getUnitIds = () =>
      Array.from(document.querySelectorAll<HTMLButtonElement>("button[data-unit-id]"))
        .map((button) => button.dataset.unitId)
        .filter((id): id is string => Boolean(id));
    const mapIds = getUnitIds();
    expect(mapIds).toEqual(LEARNING_PATH_UNIT_IDS.slice(0, 5));

    await user.click(screen.getByRole("button", { name: "List" }));
    expect(getUnitIds()).toEqual(mapIds);

    const unitButton = document.querySelector<HTMLButtonElement>(
      `button[data-unit-id="${mapIds[0]}"]`
    );
    expect(unitButton).not.toBeNull();
    await user.click(unitButton as HTMLButtonElement);
    expect(dispatch).toHaveBeenCalledWith({
      type: "GO",
      to: "lesson-entry",
      unitId: mapIds[0],
      returnTo: "learn",
    });
  });

  it("keeps specialist courses separate from CEFR selection", async () => {
    const user = userEvent.setup();
    const dispatch = vi.fn();
    renderWithProviders(<LearningPath dispatch={dispatch} />);
    await user.click(screen.getByRole("button", { name: /Pronunciation curriculum/i }));
    expect(dispatch).toHaveBeenCalledWith({ type: "GO", to: "pronunciation-curriculum" });
  });
});
