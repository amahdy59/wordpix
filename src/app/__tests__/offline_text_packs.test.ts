import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { pinOfflineText, inspectOfflineText, TEXT_DOWNLOAD_CACHE } from "../media/offlineTextPacks";
const stores = new Map<string, Map<string, Response>>();
const address = (value: string | Request) => (typeof value === "string" ? value : value.url);
const moduleUrl = () => new URL("/assets/unit-example.js", location.origin).href;
beforeEach(() => {
  stores.clear();
  vi.stubGlobal("caches", {
    keys: async () => [...stores.keys()],
    match: async (url: string) => {
      for (const store of stores.values()) {
        const found = store.get(address(url));
        if (found) return found.clone();
      }
      return undefined;
    },
    open: async (name: string) => {
      const store = stores.get(name) ?? new Map<string, Response>();
      stores.set(name, store);
      return {
        match: async (url: string) => store.get(address(url))?.clone(),
        put: async (url: string, response: Response) => {
          store.set(address(url), response.clone());
        },
      };
    },
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("real module bytes"))
  );
});
afterEach(() => vi.unstubAllGlobals());
describe("Durable text preparation", () => {
  it("verifies pinned modules after a fresh readiness read", async () => {
    expect(await pinOfflineText("bedroom", [moduleUrl()], () => true)).toBe(true);
    expect(await inspectOfflineText("bedroom")).toBe(true);
    stores.get(TEXT_DOWNLOAD_CACHE)!.delete(moduleUrl());
    expect(await inspectOfflineText("bedroom")).toBe(false);
  });
  it("does not publish completion when cancelled", async () => {
    expect(await pinOfflineText("bedroom", [moduleUrl()], () => false)).toBe(false);
    expect(await inspectOfflineText("bedroom")).toBe(false);
  });
  it("does not accept empty or failed responses", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(""));
    await expect(pinOfflineText("bedroom", [moduleUrl()], () => true)).rejects.toThrow();
    expect(await inspectOfflineText("bedroom")).toBe(false);
  });
  it("rejects partial storage writes and permits a later retry", async () => {
    const original = caches.open;
    vi.spyOn(caches, "open").mockImplementationOnce(async () => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    await expect(pinOfflineText("bedroom", [moduleUrl()], () => true)).rejects.toThrow();
    vi.mocked(caches.open).mockImplementation(original);
    expect(await inspectOfflineText("bedroom")).toBe(false);
    expect(await pinOfflineText("bedroom", [moduleUrl()], () => true)).toBe(true);
  });
  it("never requests media or another origin", async () => {
    await expect(
      pinOfflineText(
        "bedroom",
        ["https://other.example/assets/unit.js", "https://media.example/a.mp3"],
        () => true
      )
    ).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });
});
