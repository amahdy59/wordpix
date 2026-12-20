import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { I18nProvider } from "../context/I18nContext";
import { LibraryScreen } from "../core/LibraryScreen";
import { COURSE_UNITS } from "../data/courseCatalog";

vi.mock("../data/progress", () => ({
  useProgress: () => ({ progress: { wordMastery: {}, wordMemory: {} } }),
}));

it("opens a featured topic as a Library reference", () => {
  const dispatch = vi.fn();
  render(
    <I18nProvider>
      <LibraryScreen dispatch={dispatch} />
    </I18nProvider>
  );

  const topics = screen.getByRole("region", { name: "Browse topics" });
  fireEvent.click(within(topics).getByRole("button", { name: "Numbers & Counting" }));
  expect(dispatch).toHaveBeenCalledWith({
    type: "GO",
    to: "learning-materials",
    area: "reference",
    unitId: "numbers-counting",
    returnTo: "library",
  });
});

it("opens a searched Library unit as reference with returnTo library", () => {
  const dispatch = vi.fn();
  const unit = Object.values(COURSE_UNITS).find((item) => item.name === "The Office")!;
  render(
    <I18nProvider>
      <LibraryScreen dispatch={dispatch} />
    </I18nProvider>
  );
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "The Office" } });
  fireEvent.click(screen.getByRole("button", { name: /The Office.*Unit reference/ }));
  expect(dispatch).toHaveBeenCalledWith({
    type: "GO",
    to: "learning-materials",
    area: "reference",
    unitId: unit.id,
    returnTo: "library",
  });
});

it("opens Study Materials directly from the Library card without entering its lesson", () => {
  const dispatch = vi.fn();
  const unit = Object.values(COURSE_UNITS).find((item) => item.name === "The Office")!;
  render(
    <I18nProvider>
      <LibraryScreen dispatch={dispatch} />
    </I18nProvider>
  );
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "The Office" } });
  fireEvent.click(screen.getByRole("button", { name: /Study materials: The Office/i }));
  expect(dispatch).toHaveBeenCalledWith({
    type: "GO",
    to: "learning-materials",
    unitId: unit.id,
    area: "learn",
    returnTo: "library",
  });
});
