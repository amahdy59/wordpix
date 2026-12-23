import { resolveAssetUrl } from "../../../utils/assetUrl";

/**
 * Visually verified display-layer overrides for Specialist track artwork
 * (Beyond Business English and Conversation & Debate), preserving canonical
 * unit catalog paths and upstream R2 keys without mutation.
 */
export const REVIEWED_SPECIALIST_MEDIA_OVERRIDES: Readonly<Record<string, string>> = {
  // Business English fixes (unveiled women & text-leak slides replaced with verified clean R2 assets)
  "business/v1/images/unit-24/vocab-adapt.webp": "business/v1/images/unit-24/vocab-05-adapt.webp",
  "business/v1/heroes/unit-31-hero.webp": "business/v1/images/unit-31/vocab-trade-concessions.webp",
  "business/v1/heroes/unit-32-hero.webp":
    "business/v1/images/unit-32/vocab-balance-competing-interests.webp",
  "business/v1/heroes/unit-34-hero.webp":
    "business/v1/images/unit-34/vocab-integrate-operations.webp",
  "business/v1/heroes/unit-37-hero.webp": "business/v1/images/unit-37/vocab-rebuild-trust.webp",
  "business/v1/heroes/unit-38-hero.webp": "business/v1/images/unit-27/vocab-automation.webp",
  "business/v1/images/unit-38/vocab-redeployment.webp":
    "business/v1/images/unit-38/vocab-redeploy-employees.webp",
  "business/v1/heroes/unit-39-hero.webp": "business/v1/images/unit-40/vocab-defend-a-strategy.webp",
  "business/v1/images/unit-40/vocab-opportunity-cost.webp":
    "business/v1/images/unit-20/vocab-15-strike-a-balance.webp",

  // Conversation & Debate fixes (unveiled women, text/label mismatches, and hero replacements)
  "conversation/v1/images/unit-01/07-stay-in-touch.webp":
    "business/v1/images/unit-01/vocab-keep-in-touch.webp",
  "conversation/v1/images/unit-03/07-sell-out.webp": "phrase-images/sell-out.avif",
  "scene-images/family-hero.avif": "scene-images/extended-family-hero-b8a2d797e6e5.avif",
  "conversation/v1/images/unit-16/01-personal-data.webp":
    "word-images/embassy/identification-f704ac7b916a.avif",
  "conversation/v1/images/unit-23/01-precarity.webp":
    "business/v1/images/unit-23/vocab-06-uncertainty.webp",
  "conversation/v1/images/unit-37/03-choice-architecture.webp":
    "word-images/supermarket/shelf.avif",
  "scene-images/park-hero.avif": "word-images/park/bench.avif",
  "scene-images/newspaper-office-hero.webp": "word-images/newspaper-office/newspaper.avif",
};

export function resolveSpecialistAssetUrl(path: string | undefined): string {
  if (!path) return "";
  const relative = path.replace(/^\.?\//, "");
  const override = REVIEWED_SPECIALIST_MEDIA_OVERRIDES[relative];
  return resolveAssetUrl(override ? `/${override}` : path);
}
