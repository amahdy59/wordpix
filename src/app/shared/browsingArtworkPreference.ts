import { useSyncExternalStore } from "react";

export type BrowsingArtworkMode = "photos" | "icons";

const STORAGE_KEY = "wordpix:browsing-artwork";
const CHANGE_EVENT = "wordpix:browsing-artwork-change";
let sessionMode: BrowsingArtworkMode = "photos";
let saveFailed = false;

function isMode(value: string | null): value is BrowsingArtworkMode {
  return value === "photos" || value === "icons";
}

function readMode(): BrowsingArtworkMode {
  if (saveFailed) return sessionMode;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isMode(stored)) sessionMode = stored;
    return isMode(stored) ? stored : "photos";
  } catch {
    return sessionMode;
  }
}

function readSaveFailed() {
  return saveFailed;
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

function serverModeSnapshot(): BrowsingArtworkMode {
  return "photos";
}

function serverSaveSnapshot() {
  return false;
}

export function setBrowsingArtworkMode(mode: BrowsingArtworkMode) {
  sessionMode = mode;
  try {
    localStorage.setItem(STORAGE_KEY, mode);
    saveFailed = false;
  } catch {
    saveFailed = true;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useBrowsingArtworkMode() {
  return useSyncExternalStore(subscribe, readMode, serverModeSnapshot);
}

export function useBrowsingArtworkSaveFailed() {
  return useSyncExternalStore(subscribe, readSaveFailed, serverSaveSnapshot);
}

export function isValidBrowsingArtworkMode(value: string | null): value is BrowsingArtworkMode {
  return isMode(value);
}
