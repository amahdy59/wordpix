import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { LearnerProvider } from "../context/LearnerContext";
import { I18nProvider } from "../context/I18nContext";
import { SettingsPage } from "../core/SettingsPage";
import en from "../../i18n/en.json";

const mocks = vi.hoisted(() => ({ pin: vi.fn(), inspect: vi.fn(), audio: vi.fn() }));
vi.mock("../media/offlineTextPacks", () => ({
  pinOfflineText: mocks.pin,
  inspectOfflineText: mocks.inspect,
}));
vi.mock("../../lib/persistence/db", async (original) => ({
  ...(await original<typeof import("../../lib/persistence/db")>()),
  inspectSavedAudio: mocks.audio,
}));
vi.mock("../data/vocabulary", () => ({ loadUnitVocabulary: vi.fn(async () => []) }));
vi.mock("../data/lexiconLoader", () => ({ loadLexicon: vi.fn(async () => ({})) }));
vi.mock("../data/lessonStoryLoader", () => ({ loadLessonStory: vi.fn(async () => "text") }));
vi.mock("../data/reviewedUsageIllustrations", () => ({
  loadReviewedUnitMedia: vi.fn(async () => {}),
}));
vi.mock("../lesson/LessonWorldEntry", () => ({}));
vi.mock("../lesson/LearnWordsScreen", () => ({}));
vi.mock("../exercises/ExerciseStory", () => ({}));
let descriptor: PropertyDescriptor | undefined;
beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  mocks.inspect.mockResolvedValue(false);
  mocks.pin.mockResolvedValue(true);
  mocks.audio.mockResolvedValue({ count: 3, bytes: 1048576 });
  descriptor = Object.getOwnPropertyDescriptor(navigator, "serviceWorker");
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: { controller: {} },
  });
  vi.stubGlobal("caches", { keys: async () => [], open: async () => ({ keys: async () => [] }) });
});
afterEach(() => {
  vi.unstubAllGlobals();
  if (descriptor) Object.defineProperty(navigator, "serviceWorker", descriptor);
  else Reflect.deleteProperty(navigator, "serviceWorker");
});
async function open() {
  render(
    <LearnerProvider>
      <I18nProvider>
        <SettingsPage dispatch={vi.fn()} />
      </I18nProvider>
    </LearnerProvider>
  );
  await userEvent.click(screen.getByRole("button", { name: /offline storage/i }));
}
describe("Routed Settings download recovery", () => {
  it("reports storage failure, keeps readiness unconfirmed, and retries", async () => {
    mocks.pin.mockRejectedValueOnce(new DOMException("Full", "QuotaExceededError"));
    await open();
    await userEvent.click(screen.getByRole("button", { name: en.reviewUpdate.downloadText }));
    await waitFor(() => expect(mocks.pin).toHaveBeenCalledTimes(1));
    await screen.findByText(en.reviewUpdate.offline_error);
    expect(screen.queryByText(en.reviewUpdate.offline_ready)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: en.action.retry }));
    await screen.findByText(en.reviewUpdate.offline_ready);
  });
  it("cancels an interrupted preparation without later showing ready", async () => {
    let finish!: (value: boolean) => void;
    mocks.pin.mockImplementationOnce(
      () =>
        new Promise<boolean>((resolve) => {
          finish = resolve;
        })
    );
    await open();
    await userEvent.click(screen.getByRole("button", { name: en.reviewUpdate.downloadText }));
    await waitFor(() => expect(mocks.pin).toHaveBeenCalled());
    await userEvent.click(screen.getByRole("button", { name: en.action.cancel }));
    finish(false);
    await screen.findByText(en.reviewUpdate.offline_cancelled);
    expect(screen.queryByText(en.reviewUpdate.offline_ready)).not.toBeInTheDocument();
  });
  it("inspects persisted audio instead of inferring it from playback", async () => {
    await open();
    await userEvent.click(screen.getByRole("button", { name: en.savedAudio.check }));
    await screen.findByText(/3 saved recordings/);
    expect(mocks.audio).toHaveBeenCalledTimes(1);
  });
});
