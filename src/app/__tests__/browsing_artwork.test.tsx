import { act, fireEvent, render, renderHook } from "@testing-library/react";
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

  it("keeps the icon visible while a photo loads or fails", () => {
    const { container, rerender } = render(
      <BrowsingArtwork unitId="bedroom" imageSrc="/bedroom.webp" mode="photos" />
    );
    expect(container.querySelector("svg")).toBeInTheDocument();
    const photo = container.querySelector("img")!;
    expect(photo).toHaveClass("opacity-0");
    fireEvent.load(photo);
    expect(photo).toHaveClass("opacity-100");
    expect(container.querySelector("svg")).toBeNull();

    rerender(<BrowsingArtwork unitId="kitchen" imageSrc="/kitchen.webp" mode="photos" />);
    expect(container.querySelector("svg")).toBeInTheDocument();
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).toBeInTheDocument();
  });
});
