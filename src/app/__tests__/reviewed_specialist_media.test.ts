import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  REVIEWED_SPECIALIST_MEDIA_OVERRIDES,
  resolveSpecialistAssetUrl,
} from "../learning/shared/reviewedSpecialistMedia";

describe("reviewed specialist media overrides", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("remaps confirmed defective business and conversation paths without mutating canonical catalogs", () => {
    vi.stubEnv("BASE_URL", "/wordpix/");

    for (const [source, replacement] of Object.entries(REVIEWED_SPECIALIST_MEDIA_OVERRIDES)) {
      expect(replacement).not.toBe(source);
      const url = resolveSpecialistAssetUrl(`/${source}`);
      expect(url).toContain(replacement);
      expect(url).not.toContain(source);
    }
  });

  it("points every business/conversation override to an existing R2 object when inventory is present", () => {
    const invPath = path.resolve("output/media-catalog/r2-inventory.json");
    if (!fs.existsSync(invPath)) return;
    const { keys } = JSON.parse(fs.readFileSync(invPath, "utf8")) as { keys: string[] };
    const keySet = new Set(keys);
    for (const replacement of Object.values(REVIEWED_SPECIALIST_MEDIA_OVERRIDES)) {
      const r2Key = /^(?:business|conversation)\//.test(replacement)
        ? replacement
        : `images/v1/${replacement}`;
      expect(keySet.has(r2Key), `Expected ${r2Key} in R2 inventory`).toBe(true);
    }
  });
});
