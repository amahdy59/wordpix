import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../../i18n";
import { LearnerProvider, useLearner } from "../context/LearnerContext";
import { BusinessCurriculumScreen } from "../learning/business/BusinessCurriculumScreen";
import { HadithCurriculumScreen } from "../learning/hadith/HadithCurriculumScreen";

function CheckpointControls() {
  const { recordHadithCheckpoint, checkpointBusiness } = useLearner();
  return (
    <>
      <button type="button" onClick={() => recordHadithCheckpoint("hadith-01", 0)}>
        Checkpoint Hadith
      </button>
      <button type="button" onClick={() => checkpointBusiness("unit-01", 0)}>
        Checkpoint Business
      </button>
    </>
  );
}

describe("specialist course opening actions", () => {
  it("says Start for new lessons and Continue after a checkpoint", () => {
    render(
      <I18nProvider>
        <LearnerProvider>
          <HadithCurriculumScreen dispatch={vi.fn()} />
          <BusinessCurriculumScreen dispatch={vi.fn()} />
          <CheckpointControls />
        </LearnerProvider>
      </I18nProvider>
    );

    expect(screen.getByRole("button", { name: "Start Hadith 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start Unit" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Checkpoint Hadith" }));
    fireEvent.click(screen.getByRole("button", { name: "Checkpoint Business" }));

    expect(screen.getByRole("button", { name: "Continue with Hadith 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeInTheDocument();
  });
});
