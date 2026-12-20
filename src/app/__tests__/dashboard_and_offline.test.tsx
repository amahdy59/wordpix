import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HomeDashboard } from "../core/HomeDashboard";
import { LearningPath } from "../core/LearningPath";
import { SettingsModal } from "../core/SettingsModal";
import { loadUnitVocabulary } from "../data/vocabulary";
import { loadLexicon } from "../data/lexiconLoader";
import { loadLessonStory } from "../data/lessonStoryLoader";
import { LearnerProvider } from "../context/LearnerContext";
import { I18nProvider } from "../context/I18nContext";

vi.mock("../data/vocabulary", () => ({
  loadUnitVocabulary: vi.fn().mockResolvedValue([]),
  getWords: vi.fn().mockReturnValue([]),
}));

vi.mock("../shared/useAudio", () => ({ useAudio: () => ({ speak: vi.fn() }) }));
vi.mock("../data/lexiconLoader", () => ({ loadLexicon: vi.fn().mockResolvedValue({}) }));
vi.mock("../data/lessonStoryLoader", () => ({
  loadLessonStory: vi.fn().mockResolvedValue("passage"),
}));

afterEach(() => vi.unstubAllGlobals());

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <LearnerProvider>
      <I18nProvider>{ui}</I18nProvider>
    </LearnerProvider>
  );
}

describe("HomeDashboard Gamification & Daily Goals", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ version: "1.0.0", notes: [] }),
      })
    );
  });

  it("renders daily vocabulary target and study guide shortcut", async () => {
    localStorage.removeItem("wordpix_last_seen_version");
    const dispatch = vi.fn();
    renderWithProviders(<HomeDashboard dispatch={dispatch} />);

    expect(screen.queryByRole("button", { name: /What's New/i })).not.toBeInTheDocument();
    expect(screen.getByText("Suggested daily word target")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Unit reference:/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start lesson" })).toBeInTheDocument();
    expect(screen.getByText("5 words · About 4 min")).toBeInTheDocument();
    expect(screen.getByText("Reviews follow your first lesson")).toBeInTheDocument();
    expect(screen.queryByText(/Excellent memory retention/i)).not.toBeInTheDocument();
  });

  it("describes the saved session when the next unit has a resumable lesson", () => {
    const key = "wordpix:lesson-resume:numbers-counting";
    localStorage.setItem(
      key,
      JSON.stringify({
        id: "lesson",
        mode: "NEW_LESSON",
        sessionId: "home-resume",
        unitId: "numbers-counting",
        lessonId: "numbers-counting-1",
        wordQueue: ["one", "two"],
        step: 1,
        totalSteps: 10,
        attempts: [],
        startedAt: new Date().toISOString(),
      })
    );
    try {
      renderWithProviders(<HomeDashboard dispatch={vi.fn()} />);
      expect(screen.getByRole("button", { name: "Continue lesson" })).toBeInTheDocument();
      expect(screen.getByText("Two words · About two min")).toBeInTheDocument();
    } finally {
      localStorage.removeItem(key);
    }
  });

  it("opens a specialist course from the Home course cards", async () => {
    const dispatch = vi.fn();
    renderWithProviders(<HomeDashboard dispatch={dispatch} />);

    expect(screen.getByRole("heading", { name: "Your courses" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Conversation & Debate" }));
    expect(dispatch).toHaveBeenCalledWith({ type: "GO", to: "conversation-curriculum" });
  });

  it("opens the learning map directly from Home", async () => {
    const dispatch = vi.fn();
    renderWithProviders(<HomeDashboard dispatch={dispatch} />);

    await userEvent.click(screen.getByRole("button", { name: "View learning map" }));
    expect(dispatch).toHaveBeenCalledWith({ type: "GO", to: "learn" });
  });

  it("lets learners reveal the complete general English route", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LearningPath dispatch={vi.fn()} />);

    expect(
      screen.queryByRole("heading", { name: "Listening foundations" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "First letters and words" })
    ).not.toBeInTheDocument();
    expect(screen.getByText("General English words mastered")).toBeInTheDocument();

    await user.click(screen.getByText("View progress across the full vocabulary catalog"));
    expect(screen.getByText("General English words mastered")).toBeInTheDocument();
    const c1Pill = screen.getByRole("button", { name: "C1" });
    await user.click(c1Pill);
    expect(screen.getByText("C1 Mastery")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Explore all 21 units in this stage/i })
    ).toBeInTheDocument();
  });

  it("leads with the guided unit before optional specialist courses", () => {
    renderWithProviders(<LearningPath dispatch={vi.fn()} />);

    const recommendedHeading = document.getElementById("recommended-heading");
    const specialistHeading = screen.getByRole("heading", { name: /Pronunciation/i });

    expect(recommendedHeading).not.toBeNull();
    expect(
      (recommendedHeading as HTMLElement).compareDocumentPosition(specialistHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Map" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "List" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open unit" })).toBeInTheDocument();
  });
});

describe("SettingsModal Offline Preloader", () => {
  beforeEach(() => {
    vi.mocked(loadUnitVocabulary).mockReset().mockResolvedValue([]);
    vi.mocked(loadLexicon).mockClear();
    vi.mocked(loadLessonStory).mockClear();
  });
  it("reports loading failure and allows retry without claiming offline readiness", async () => {
    vi.mocked(loadUnitVocabulary).mockRejectedValueOnce(new Error("offline"));
    const user = userEvent.setup();
    renderWithProviders(<SettingsModal isOpen onClose={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: /Load vocabulary for this visit/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
    expect(screen.queryByText(/Vocabulary loaded|Ready Offline!/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Load vocabulary for this visit/i }));
    expect(await screen.findByText("Vocabulary loaded")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
  it("renders offline readiness section and handles course preloading", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    renderWithProviders(<SettingsModal isOpen={true} onClose={onClose} />);

    expect(screen.getByText(/Vocabulary availability/i)).toBeInTheDocument();
    expect(screen.getByText(/Load vocabulary \(201 units\)/i)).toBeInTheDocument();

    const preloadBtn = screen.getByRole("button", { name: /Load vocabulary for this visit/i });
    expect(preloadBtn).toBeInTheDocument();

    // Trigger preload
    await user.click(preloadBtn);

    // Completion describes vocabulary loading, not offline asset availability.
    await waitFor(
      () => {
        expect(screen.getByText(/Vocabulary loaded/i)).toBeInTheDocument();
      },
      { timeout: 5000 }
    );
    expect(loadLexicon).toHaveBeenCalledWith(expect.arrayContaining(["bed"]));
    expect(loadLessonStory).toHaveBeenCalledWith("bathroom-1");
  });
});
