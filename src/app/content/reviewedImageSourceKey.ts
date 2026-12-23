import { resolveAssetUrl } from "../../utils/assetUrl";

const PREFIXES: ReadonlyArray<readonly [string, string]> = [
  ["^W/", "https://wordpix-media.creativemahdy.space/images/v1/word-images/"],
  ["^R/", "https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/"],
  ["^V/", "https://wordpix-media.creativemahdy.space/images/v1/"],
  ["^U/", "https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/"],
  ["^w/", "https://wordpix-media.creativemahdy.space/"],
  ["^r/", "https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/"],
  ["^l/", "question-images/v2/library-images/"],
  ["^s/", "question-images/v2/sentence-"],
  ["^h/", "question-images/v3/shared/"],
  ["^q/", "question-images/v2/"],
  ["^i/", "images/v1/word-images/"],
];

/** Expands compact runtime prefix tokens emitted by build_review_visual_runtime.mjs. */
export function expandReviewRuntimeString(value: string): string {
  for (const [short, full] of PREFIXES) {
    if (value.startsWith(short)) return full + value.slice(short.length);
  }
  return value;
}

/** Normalizes any local, CDN, or custom-domain asset reference to its canonical object key. */
export function reviewedImageSourceKey(path: string): string {
  return resolveAssetUrl(path)
    .replace(
      /^https:\/\/(?:wordpix-media\.creativemahdy\.space|pub-e84a3f9882a141ac9f33296bbad85e2a\.r2\.dev)\//,
      ""
    )
    .replace(/^\/wordpix\//, "")
    .replace(/^\.?\//, "");
}
