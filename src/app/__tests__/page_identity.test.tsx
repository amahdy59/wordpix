import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { LearnerProvider } from "../context/LearnerContext";
import { I18nProvider } from "../context/I18nContext";
import { AppShell } from "../shared/AppShell";

describe("persistent page identity", () => {
  it("keeps one named h1 outside the shell's scrolling main and routes its setting action", () => {
    const dispatch = vi.fn();
    render(
      <LearnerProvider>
        <I18nProvider>
          <AppShell activeTab="home" dispatch={dispatch} pageTitle="Home">
            <h2>Welcome back</h2>
          </AppShell>
        </I18nProvider>
      </LearnerProvider>
    );

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("main", { name: "Home" })).toBeInTheDocument();
    const heading = document.getElementById("app-page-title");
    const identityHeader = heading?.closest("header");
    expect(identityHeader).not.toBeNull();
    fireEvent.click(
      within(identityHeader as HTMLElement).getByRole("button", {
        name: "Settings & Accessibility",
      })
    );
    expect(dispatch).toHaveBeenCalledWith({ type: "GO", to: "settings" });
  });
});
