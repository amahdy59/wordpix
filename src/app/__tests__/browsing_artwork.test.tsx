import { act, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BrowsingArtwork } from "../shared/BrowsingArtwork";
import {
  setBrowsingArtworkMode,
  useBrowsingArtworkMode,
  useBrowsingArtworkSaveFailed,
} from "../shared/browsingArtworkPreference";

const STORAGE_KEY = "wordpix:browsing-artwork";

describe("device-local browsing artwork preference", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("defaults invalid stored values to Photos", () => {
    localStorage.setItem(STORAGE_KEY, "collage");
    const { result } = renderHook(() => useBrowsingArtworkMode());
    expect(result.current).toBe("photos");
  });

  it("updates immediately, persists, and responds to another tab", () => {
    const { result } = renderHook(() => useBrowsingArtworkMode());
    act(() => setBrowsingArtworkMode("icons"));
    expect(result.current).toBe("icons");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("icons");

    act(() => {
      localStorage.setItem(STORAGE_KEY, "photos");
      window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY, newValue: "photos" }));
    });
    expect(result.current).toBe("photos");
  });

  it("keeps a session choice and reports failed persistence truthfully", () => {
    vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("Storage blocked", "SecurityError");
    });
    const { result } = renderHook(() => ({
      mode: useBrowsingArtworkMode(),
      saveFailed: useBrowsingArtworkSaveFailed(),
    }));

    act(() => setBrowsingArtworkMode("icons"));

    expect(result.current.mode).toBe("icons");
    expect(result.current.saveFailed).toBe(true);
  });

  it("does not mount a photo request in Icons mode and uses the same frame", () => {
    const { container, rerender } = render(
      <BrowsingArtwork unitId="bedroom" imageSrc="/existing-bedroom-image.webp" mode="icons" />
    );
    expect(container.querySelector("img")).toBeNull();
    const iconFrame = container.firstElementChild;
    expect(iconFrame).toHaveClass("overflow-hidden", "rounded-xl");

    rerender(
      <BrowsingArtwork unitId="bedroom" imageSrc="/existing-bedroom-image.webp" mode="photos" />
    );
    expect(container.querySelector("img")).toHaveAttribute("src", "/existing-bedroom-image.webp");
    expect(container.firstElementChild).toHaveClass("overflow-hidden", "rounded-xl");
  });
});
