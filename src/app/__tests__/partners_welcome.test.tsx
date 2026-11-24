import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PartnersWelcome } from "../onboarding/PartnersWelcome";
import { I18nProvider } from "../context/I18nContext";
import { LearnerProvider } from "../context/LearnerContext";

describe("PartnersWelcome slide", () => {
  const setup = () => {
    const dispatch = vi.fn();
    const result = render(
      <I18nProvider>
        <LearnerProvider>
          <PartnersWelcome dispatch={dispatch} />
        </LearnerProvider>
      </I18nProvider>
    );
    return { ...result, dispatch };
  };

  it("presents the four factual course descriptions without endorsements or invented statistics", () => {
    setup();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    for (const name of ["Pronunciation", "Hadith English", "Conversation", "Business English"]) expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    expect(screen.queryByText(/Vodafone|Microsoft|Siemens|Etisalat|AstraZeneca|HSBC|Emirates|Deloitte|99.4|50,000|corporate programs/i)).not.toBeInTheDocument();
    expect(screen.getByRole("list").children).toHaveLength(4);
  });

  it("dispatches ONBOARD_NEXT when clicking continue", () => {
    const { dispatch } = setup();
    const continueBtn = screen.getByRole("button", { name: /continue/i });
    fireEvent.click(continueBtn);
    expect(dispatch).toHaveBeenCalledWith({ type: "ONBOARD_NEXT" });
  });

  it("dispatches ONBOARD_BACK when clicking back", () => {
    const { dispatch } = setup();
    const backBtn = screen.getByRole("button", { name: /back/i });
    fireEvent.click(backBtn);
    expect(dispatch).toHaveBeenCalledWith({ type: "ONBOARD_BACK" });
  });

  it("bypasses onboarding and navigates to home when clicking skip setup", () => {
    const { dispatch } = setup();
    const skipBtn = screen.getByRole("button", { name: /skip setup/i });
    fireEvent.click(skipBtn);
    expect(dispatch).toHaveBeenCalledWith({ type: "GO", to: "home" });
  });
});
