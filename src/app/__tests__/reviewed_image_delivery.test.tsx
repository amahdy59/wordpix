import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import delivery from "../generated/reviewedImageDelivery.json";
import review from "../../../docs/media/IMAGE_DELIVERY_REVIEW_2026-11-04.json";
import publication from "../../../docs/media/PUBLISHED_IMAGE_DELIVERY_2026-11-04.json";
import historical from "../generated/reviewedVocabularyImageSelections.json";
import { loadUnitVocabulary } from "../data/vocabulary";
import { getReviewedVocabularyMedia } from "../content/reviewedVocabularyMedia";
import { getImageAltText, WordImage } from "../shared/WordImage";
import type { VocabularyItem } from "../data/lessons";

vi.mock("../context/I18nContext", () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

describe("November supplied image delivery", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("links only reviewed, checksum-verified objects to exact current vocabulary identities", async () => {
    expect(review.decisions).toHaveLength(381);
    expect(publication.verifiedFiles).toBe(380);
    expect(publication.receipts).toHaveLength(publication.expectedFiles);
    expect(Object.keys(delivery)).toHaveLength(review.displayChoices);
    const expected = new Set<string>();
    for (const row of review.decisions) {
      const receipt = publication.receipts.find((r) => r.key === row.key);
      if (row.status === "excluded-placeholder") {
        expect(row.key).toBeNull();
        expect(row.bindings).toHaveLength(0);
        continue;
      }
      expect(receipt?.sha256).toBe(row.encodedSha256);
      expect(receipt?.bytes).toBe(row.bytes);
      expect(receipt?.publicVerified && receipt.corsVerified && receipt.checksumVerified).toBe(true);
      if (row.status !== "linked-vocabulary-reference") {
        expect(Object.values(delivery).some((choice) => choice.imagePath === row.key)).toBe(false);
        continue;
      }
      for (const binding of row.bindings) {
        expected.add(binding.sourcePath);
        const choice = getReviewedVocabularyMedia(binding.sourcePath)!;
        expect(choice.imagePath).toBe(row.key);
        expect(choice.description).toBe(row.description);
        expect(historical).not.toHaveProperty(binding.sourcePath);
        if (binding.track === "core") {
          const word = (await loadUnitVocabulary(binding.unitId)).find((w) => w.id === binding.wordId)!;
          expect(word.img.replace(/^\.?\//, "")).toBe(binding.sourcePath);
          expect(getImageAltText(word, "assessment")).toBe(`Picture option A: ${row.description}`);
          expect(choice.description.toLowerCase()).not.toContain(word.label.toLowerCase());
        }
      }
    }
    expect([...expected].sort()).toEqual(Object.keys(delivery).sort());
  });

  it("withholds wrong senses and contradictory clocks even though their compressed copies exist", () => {
    for (const name of ["wp-app-02-hook.png", "wp-app-09-bit.png", "wp-core-22-half-past.png", "wp-core-26-mold.png"]) {
      const row = review.decisions.find((r) => r.name === name)!;
      expect(row.status).toBe("uploaded-unassigned");
      expect(row.bindings).toHaveLength(0);
      expect(publication.receipts.some((r) => r.key === row.key)).toBe(true);
    }
  });

  it("contains the complete reviewed frame and describes the image without leaking the unchecked answer", () => {
    const word: VocabularyItem = {
      id: "dog-bed", label: "Dog Bed", phonetic: "", topic: "pet-shop",
      img: "/word-images/pet-shop/dog-bed.avif", description: "A visual representation of this specific concept.",
    };
    render(<WordImage word={word} altMode="assessment" className="object-cover" />);
    const image = screen.getByRole("img");
    expect(image.style.objectFit).toBe("contain");
    expect(image.getAttribute("alt")).toContain("padded oval resting cushion");
    expect(image.getAttribute("alt")).not.toContain("Dog Bed");
    expect(getImageAltText(word, "assessment", 0, true)).toContain("Dog Bed");
  });

  it("resolves published copies on the production CDN while preserving unrelated sources and URL idempotency", async () => {
    vi.stubEnv("MODE", "production");
    vi.stubEnv("VITE_ASSET_BASE_URL", "https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev");
    vi.resetModules();
    const { resolveAssetUrl } = await import("../../utils/assetUrl");
    for (const [source, choice] of Object.entries(delivery)) {
      const expected = `https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/${choice.imagePath}`;
      expect(resolveAssetUrl(source)).toBe(expected);
      expect(resolveAssetUrl(`/${source}`)).toBe(expected);
      expect(resolveAssetUrl(expected)).toBe(expected);
    }
    expect(getReviewedVocabularyMedia("/word-images/bedroom/lamp.avif")).toBeUndefined();
    expect(resolveAssetUrl("https://example.com/word-images/pet-shop/dog-bed.avif")).toBe(
      "https://example.com/word-images/pet-shop/dog-bed.avif"
    );
  });
});
