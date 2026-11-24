import { imageObjectPosition } from "./imageObjectPosition";
import { emitLearningEvent } from "../analytics/learningAnalytics";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import type { VocabularyItem } from "../data/lessons";
import { resolveAssetUrl } from "../../utils/assetUrl";
import { useI18n } from "../context/I18nContext";
import { ImageOff } from "lucide-react";
import { PLACEHOLDER_DESCRIPTION } from "../data/placeholderDescription";
import { getTopicTokens } from "../../styles/topicTokens";
import { getReviewedVocabularyMedia } from "../content/reviewedVocabularyMedia";

export type ImageAltMode = "learning" | "assessment" | "decorative";
export type ImageSizePreset = "thumb" | "card" | "hero";

interface Props {
  word: VocabularyItem;
  className?: string;
  objectPosition?: string;
  loading?: "eager" | "lazy";
  decoding?: "async" | "auto" | "sync";
  fetchPriority?: "high" | "low" | "auto";
  width?: number | string;
  height?: number | string;
  altMode?: ImageAltMode;
  sizePreset?: ImageSizePreset;
  optionIndex?: number;
  checked?: boolean;
}

const OPTION_LABELS = ["A", "B", "C", "D", "E", "F"];

const PRESET_WIDTH: Record<ImageSizePreset, number> = { thumb: 160, hero: 800, card: 400 };

function withWidth(url: string, width: number): string {
  return url.includes("w=") ? url.replace(/w=\d+/, `w=${width}`) : `${url}&w=${width}`;
}

function getResponsiveImageUrl(url: string, preset: ImageSizePreset = "card"): string {
  if (!url || !url.includes("unsplash.com")) return resolveAssetUrl(url);
  return withWidth(url, PRESET_WIDTH[preset]);
}

/** The URL a `WordImage` would request for this word, for a prefetch warm-up. */
export function getWordImageSrc(word: VocabularyItem, preset: ImageSizePreset = "card"): string {
  return getResponsiveImageUrl(word.img, preset);
}

/**
 * A 2x variant alongside the base width, so retina displays get real pixel
 * density instead of a 1x image stretched over more device pixels.
 */
function getResponsiveSrcSet(url: string, preset: ImageSizePreset = "card"): string | undefined {
  if (!url || !url.includes("unsplash.com")) return undefined;
  const base = PRESET_WIDTH[preset];
  return `${withWidth(url, base)} 1x, ${withWidth(url, base * 2)} 2x`;
}

function escapeXml(value: string) {
  return value.replace(/[<>&"]/g, (character) => {
    const entities: Record<string, string> = {
      "<": "&lt;",
      ">": "&gt;",
      "&": "&amp;",
      '"': "&quot;",
    };
    return entities[character];
  });
}

export function getWordFallbackDataUrl(
  word: VocabularyItem,
  altMode: ImageAltMode = "learning",
  placeholderLabel = "Image placeholder"
) {
  const token = getTopicTokens(word.topic);
  const label = escapeXml(word.label);
  const placeholder = escapeXml(placeholderLabel);

  const centerText = altMode === "assessment" ? "?" : label.slice(0, 1).toUpperCase();
  const bottomText = altMode === "assessment" ? "VISUAL OPTION" : label;

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" role="img">
      <style>
        .topic-bg { fill: ${token.bgLight}; }
        .topic-circle { fill: ${token.fgLight}; opacity: .12; }
        .topic-fg { fill: ${token.fgLight}; }
        @media (prefers-color-scheme: dark) {
          .topic-bg { fill: ${token.bgDark}; }
          .topic-circle { fill: ${token.fgDark}; opacity: .15; }
          .topic-fg { fill: ${token.fgDark}; }
        }
      </style>
      <rect width="800" height="600" rx="48" class="topic-bg"/>
      <circle cx="400" cy="220" r="112" class="topic-circle"/>
      <text x="400" y="255" text-anchor="middle" font-family="Arial, sans-serif" font-size="112" font-weight="800" class="topic-fg">
        ${centerText}
      </text>
      <text x="400" y="405" text-anchor="middle" font-family="Arial, sans-serif" font-size="64" font-weight="800" class="topic-fg">
        ${bottomText}
      </text>
      <text x="400" y="465" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" font-weight="700" class="topic-fg">
        ${placeholder}
      </text>
    </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

/**
 * Alt text for a vocabulary image.
 *
 * "assessment" is the mode used by graded exercises. Two competing constraints
 * meet here:
 *
 *   1. The alt text must not contain the word, or a screen reader reads the
 *      answer aloud before the learner can attempt the question.
 *   2. It must still describe what the picture shows, or the question is
 *      unanswerable without sight — "Picture option A" is safe but useless,
 *      which is what this returned before descriptions existed.
 *
 * VocabularyItem.description satisfies both: it describes the object without naming
 * it, verified by lessons_content.test.ts. The label itself is revealed only
 * once the option has been chosen (`checked`), which is the teaching moment.
 */
export function getImageAltText(
  word: VocabularyItem,
  altMode: ImageAltMode,
  optionIndex = 0,
  checked = false
): string {
  if (altMode === "decorative") return "";
  const reviewed = getReviewedVocabularyMedia(word.img);
  const description = reviewed?.description ?? word.description;
  if (altMode === "assessment") {
    const letter = OPTION_LABELS[optionIndex] ?? String(optionIndex + 1);
    if (checked) return `Picture option ${letter}: ${word.label}. ${description}`;
    return `Picture option ${letter}: ${description}`;
  }
  return reviewed ? `${word.label}. ${description}` : word.label;
}

const loadedUrls = new Set<string>();

export const WordImage = memo(function WordImage({
  word,
  className,
  objectPosition,
  loading = "lazy",
  decoding = "async",
  fetchPriority = "auto",
  width,
  height,
  altMode = "learning",
  sizePreset = "card",
  optionIndex = 0,
  checked = false,
}: Props) {
  const { t } = useI18n();
  const reviewed = getReviewedVocabularyMedia(word.img);
  const [failed, setFailed] = useState(false);
  // One retry with a cache-busting param before giving up: a transient network
  // blip on a third-party CDN shouldn't permanently swap a lesson's picture
  // for a generic placeholder.
  const [retryToken, setRetryToken] = useState(0);
  const placeholderLabel = t("story.imagePending");
  const fallback = useMemo(
    () => getWordFallbackDataUrl(word, altMode, placeholderLabel),
    [word, altMode, placeholderLabel]
  );
  const optimizedUrl = useMemo(
    () => getResponsiveImageUrl(word.img, sizePreset),
    [word.img, sizePreset]
  );
  const srcSet = useMemo(() => getResponsiveSrcSet(word.img, sizePreset), [word.img, sizePreset]);

  const [isLoaded, setIsLoaded] = useState(
    () => loading === "eager" || loadedUrls.has(optimizedUrl)
  );

  useEffect(() => {
    setFailed(false);
    setRetryToken(0);
    setIsLoaded(loading === "eager" || loadedUrls.has(optimizedUrl));
  }, [word.id, word.img, optimizedUrl, loading]);

  const handleLoad = useCallback(() => {
    loadedUrls.add(optimizedUrl);
    setIsLoaded(true);
  }, [optimizedUrl]);

  const handleError = useCallback(() => {
    setRetryToken((current) => {
      if (current >= 1) {
        setFailed(true);
        emitLearningEvent({ name: "media_failed", properties: { category: "image" } });
        return current;
      }
      return current + 1;
    });
  }, []);

  const withRetryParam = (url: string) =>
    retryToken > 0 ? `${url}${url.includes("?") ? "&" : "?"}retry=${retryToken}` : url;

  const altText = getImageAltText(word, altMode, optionIndex, checked);

  // React 18 does not type the camelCase form, and the component accepted this
  // prop while never forwarding it — every caller asking for a priority hint
  // was silently ignored.
  const priorityAttr = { fetchpriority: fetchPriority } as Record<string, string>;

  if ((failed || !word.img.trim()) && altMode !== "decorative") {
    const clue =
      reviewed?.description ??
      (word.description.trim() && word.description !== PLACEHOLDER_DESCRIPTION
        ? word.description
        : word.label);
    return (
      <div
        className={`${className ?? ""} flex flex-col items-center justify-center gap-2 border border-dashed border-border bg-secondary p-4 text-center text-foreground`}
      >
        <ImageOff className="size-8 shrink-0" aria-hidden />
        <span className="text-sm font-bold">{placeholderLabel}</span>
        <span className="text-sm">{t("exercise.scenePlaceholderDescription")}</span>
        <p lang="en" dir="ltr" className="text-base font-semibold leading-relaxed">
          {clue}
        </p>
      </div>
    );
  }

  return (
    // onError is an image lifecycle event, not a user interaction; it drives
    // one retry and then the SVG fallback when a remote photo keeps failing.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <img
      {...priorityAttr}
      src={failed ? fallback : withRetryParam(optimizedUrl)}
      // Suppressed while retrying: srcSet candidates would otherwise win over
      // the cache-busted src and keep requesting the same failing URL.
      srcSet={failed || retryToken > 0 ? undefined : srcSet}
      alt={failed && altMode !== "decorative" ? `${placeholderLabel}. ${altText}` : altText}
      className={`${className ? className + " object-center" : "object-center"} motion-safe:transition-opacity motion-safe:duration-200 ${isLoaded || failed ? "opacity-100" : "opacity-0"}`}
      style={{
        objectPosition: reviewed ? "center" : objectPosition ?? imageObjectPosition(word),
        objectFit: reviewed ? "contain" : undefined,
      }}
      loading={loading}
      decoding={decoding}
      width={width}
      height={height}
      onLoad={handleLoad}
      onError={handleError}
    />
  );
});
