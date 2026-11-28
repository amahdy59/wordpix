import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { I18nProvider } from "../context/I18nContext";
import { LibraryScreen } from "../core/ExploreWorlds";
import { loadVocabularySearch } from "../data/vocabularySearch";

vi.mock("../data/progress", () => ({
  useProgress: () => ({ progress: { wordMemory: {}, wordMastery: {} } }),
}));
vi.mock("../data/vocabularySearch", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../data/vocabularySearch")>()),
  loadVocabularySearch: vi.fn(),
}));

beforeEach(() => vi.resetAllMocks());

it("loads the index once, including an empty successful index, across edits", async () => {
  vi.mocked(loadVocabularySearch).mockResolvedValue([]);
  render(
    <I18nProvider>
      <LibraryScreen dispatch={vi.fn()} />
    </I18nProvider>
  );
  const search = screen.getByRole("searchbox");
  fireEvent.change(search, { target: { value: "passport" } });
  await waitFor(() => expect(loadVocabularySearch).toHaveBeenCalledTimes(1));
  fireEvent.change(search, { target: { value: "passport holder" } });
  fireEvent.change(search, { target: { value: "" } });
  fireEvent.change(search, { target: { value: "airport" } });
  expect(loadVocabularySearch).toHaveBeenCalledTimes(1);
});

it("keeps a failed load stable until the learner retries", async () => {
  vi.mocked(loadVocabularySearch).mockRejectedValueOnce(new Error("offline")).mockResolvedValue([]);
  render(
    <I18nProvider>
      <LibraryScreen dispatch={vi.fn()} />
    </I18nProvider>
  );
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "passport" } });
  const retry = await screen.findByRole("button", { name: /retry/i });
  expect(loadVocabularySearch).toHaveBeenCalledTimes(1);
  fireEvent.click(retry);
  await waitFor(() => expect(retry).not.toBeInTheDocument());
  expect(loadVocabularySearch).toHaveBeenCalledTimes(2);
});
