import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { BUSINESS_UNITS } from "../learning/business/businessCatalog";
import { BusinessReviewStage } from "../learning/business/stages/BusinessReviewStage";

describe("Business review status", () => {
  it("keeps a direct review neutral and reserves completion for saved progress", async () => {
    const onSaveConfidence = vi.fn();
    const props = {
      unit: BUSINESS_UNITS[1],
      onSaveConfidence,
      onCompleteUnit: vi.fn(),
    };
    const { rerender } = render(<BusinessReviewStage {...props} isComplete={false} />);
    expect(screen.getByRole("heading", { name: "Review this unit" })).toBeVisible();
    expect(screen.queryByText("Lesson Completed")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Ready to use" }));
    expect(onSaveConfidence).toHaveBeenCalledWith("ready");
    expect(screen.getByRole("button", { name: "Ready to use", pressed: true })).toBeVisible();
    expect(screen.queryByText("Lesson Completed")).toBeNull();

    rerender(<BusinessReviewStage {...props} isComplete />);
    expect(screen.getByText("Lesson Completed")).toBeVisible();
    expect(screen.queryByText(/you have mastered/i)).toBeNull();
  });
});
