import { LanguageInsightCard } from "./LanguageInsightCard";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Image as ImageIcon, LayoutGrid, Maximize2, Table, X } from "lucide-react";
import { useI18n } from "../../i18n";
import { AudioButton } from "./AudioButton";
import { AudioRecoveryStatus } from "./AudioRecoveryStatus";
import { useModalA11y } from "./useModalA11y";

import type { WordFamily, WordRegister } from "../data/lexiconDictionary";

export interface VocabularyTableItem {
  id: string;
  term: string;
  termAr?: string;
  type?: string;
  definition: string;
  definitionAr?: string;
  example: string;
  exampleAr?: string;
  imageSrc?: string;
  imageSrcSet?: string;
  imageAlt?: string;
  imageFit?: "contain" | "cover";
  fallbackLabel?: string;
  register?: WordRegister;
  collocations?: string[];
  wordFamily?: WordFamily;
}

export interface VocabularySidebars {
  wordFamily?: string;
  meaningContrast?: string;
  commonError?: string;
}

interface Props {
  items: readonly VocabularyTableItem[];
  sidebars?: VocabularySidebars;
  onPlayAudio?: (term: string) => void;
  activeAudioText?: string | null;
  isPlaying?: boolean;
  isAudioError?: boolean;
  isAudioLoading?: boolean;
  showArabic?: boolean;
  showType?: boolean;
  allowViewToggle?: boolean;
  defaultView?: "table" | "gallery";
  caption?: string;
  hideCaption?: boolean;
  className?: string;
}

function VocabularyImagePlaceholder({ term }: { term: string }) {
  const { t } = useI18n();
  return (
    <div className="flex size-full flex-col items-center justify-center gap-1 p-2 text-center text-foreground">
      <ImageIcon className="size-5 shrink-0" aria-hidden="true" />
      <span className="text-sm font-semibold">{t("story.imagePending")}</span>
      <span className="sr-only">{term}</span>
    </div>
  );
}

export function CurriculumVocabularyTable({
  items,
  sidebars,
  onPlayAudio,
  activeAudioText,
  isPlaying = false,
  isAudioError = false,
  isAudioLoading = false,
  showArabic = false,
  showType = false,
  allowViewToggle = true,
  defaultView = "table",
  caption,
  hideCaption = false,
  className = "",
}: Props) {
  const { t } = useI18n();
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<"table" | "gallery">(defaultView);
  const [activeModalItem, setActiveModalItem] = useState<VocabularyTableItem | null>(null);

  useEffect(() => {
    // Preload gallery images for current items to eliminate pop-in
    items.forEach((item) => {
      if (item.imageSrc && !imageErrors[item.id]) {
        const img = new Image();
        img.src = item.imageSrc;
      }
    });
  }, [items, imageErrors]);

  const modalContainerRef = useModalA11y({
    isOpen: Boolean(activeModalItem),
    onDismiss: () => setActiveModalItem(null),
  });

  const handleImageError = (id: string) => {
    setImageErrors((prev) => ({ ...prev, [id]: true }));
  };

  const isTermPlaying = (term: string) =>
    Boolean(isPlaying && activeAudioText && activeAudioText.toLowerCase() === term.toLowerCase());

  const isTermError = (term: string) =>
    Boolean(
      isAudioError && activeAudioText && activeAudioText.toLowerCase() === term.toLowerCase()
    );

  return (
    <div className={`wp-vocabulary space-y-3 sm:space-y-4 ${className}`}>
      <AudioRecoveryStatus failed={isAudioError} />
      {/* Top View Toggle Toolbar */}
      {allowViewToggle && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {!hideCaption && (
            <p className="text-base font-semibold text-foreground">
              {caption || t("vocabulary.tableCaption") || "Vocabulary and Collocations"}
            </p>
          )}

          <div
            className="inline-flex max-w-full items-center gap-1 rounded-xl border border-border bg-card p-1 shadow-wp-xs"
            role="group"
            aria-label={t("vocabulary.viewMode") || "View mode"}
          >
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-pressed={viewMode === "table"}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-base font-semibold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                viewMode === "table"
                  ? "bg-primary text-primary-foreground shadow-wp-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Table className="size-4" aria-hidden="true" />
              <span>{t("vocabulary.tableView") || "Table"}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("gallery")}
              aria-pressed={viewMode === "gallery"}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-base font-semibold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                viewMode === "gallery"
                  ? "bg-primary text-primary-foreground shadow-wp-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <LayoutGrid className="size-4" aria-hidden="true" />
              <span>{t("vocabulary.galleryView") || "Gallery"}</span>
            </button>
          </div>
        </div>
      )}

      {/* ── MODE 1: TABLE VIEW ── */}
      {viewMode === "table" && (
        <>
          {/* Reflow according to available lesson width, including sidebar layouts. */}
          <div className="wp-vocabulary-table overflow-hidden rounded-2xl border border-border bg-card shadow-wp-xs">
            <table className="w-full table-fixed border-collapse text-start">
              <caption className="sr-only">
                {caption || t("vocabulary.tableCaption") || "Vocabulary and Collocations Table"}
              </caption>
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th
                    scope="col"
                    className="w-[14%] py-3 ps-4 pe-3 text-start text-sm font-bold text-primary"
                  >
                    {t("vocabulary.imageHeader") || "Image"}
                  </th>
                  <th
                    scope="col"
                    className="w-[25%] py-3 px-3 text-start text-sm font-bold text-primary"
                  >
                    {t("vocabulary.wordHeader") || "Word/Phrase"}
                  </th>
                  <th
                    scope="col"
                    className="w-[28%] py-3 px-3 text-start text-sm font-bold text-primary"
                  >
                    {t("vocabulary.definitionHeader") || "Definition"}
                  </th>
                  <th
                    scope="col"
                    className="py-3 ps-3 pe-4 text-start text-sm font-black text-primary"
                  >
                    {t("vocabulary.exampleHeader") || "Example"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {items.map((item, index) => {
                  const hasImg = item.imageSrc && !imageErrors[item.id];
                  const isItemPlaying = isTermPlaying(item.term);
                  const isItemError = isTermError(item.term);
                  const isEven = index % 2 === 0;

                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors hover:bg-secondary ${
                        isEven ? "bg-card" : "bg-muted/20"
                      }`}
                    >
                      {/* Column 1: Image Thumbnail + Enlarge Trigger */}
                      <td className="py-3 ps-4 pe-3 align-top">
                        <div className="relative group/thumb aspect-[4/3] w-full max-w-24 shrink-0 overflow-hidden rounded-xl border border-border bg-muted/40 shadow-wp-xs">
                          {hasImg ? (
                            <img
                              src={item.imageSrc}
                              srcSet={item.imageSrcSet}
                              sizes="96px"
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              onError={() => handleImageError(item.id)}
                              className={`size-full object-center transition-transform duration-300 motion-safe:group-hover/thumb:scale-105 ${item.imageFit === "contain" ? "object-contain" : "object-cover"}`}
                            />
                          ) : (
                            <VocabularyImagePlaceholder term={item.term} />
                          )}
                          {hasImg && item.imageAlt && (
                            <span className="sr-only">{item.imageAlt}</span>
                          )}

                          {/* Enlarge Overlay Button */}
                          {hasImg && (
                            <button
                              type="button"
                              onClick={() => setActiveModalItem(item)}
                              aria-label={
                                t("vocabulary.enlargeImage", { term: item.term }) ||
                                `Enlarge image for ${item.term}`
                              }
                              className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-200 group-hover/thumb:opacity-100 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                            >
                              <span className="flex size-9 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur-sm border border-white/20 shadow-wp-sm motion-safe:hover:scale-110 transition-transform">
                                <Maximize2 className="size-4" aria-hidden="true" />
                              </span>
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Column 2: Word/Phrase + Pronounce Button + Arabic Subtitle */}
                      <th scope="row" className="py-3 px-3 align-top text-start font-normal">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                          <div className="min-w-0">
                            <span
                              className="block break-words text-base font-bold leading-relaxed text-foreground"
                              lang="en"
                              dir="ltr"
                            >
                              {item.term}
                            </span>
                            {showArabic && item.termAr && (
                              <span
                                dir="rtl"
                                lang="ar"
                                className="mt-1 block w-fit max-w-full break-words font-arabic text-lg font-semibold text-foreground"
                              >
                                {item.termAr}
                              </span>
                            )}
                            {showType && item.type && (
                              <span className="mt-2 inline-block rounded-lg bg-muted px-2 py-1 text-sm font-semibold text-muted-foreground">
                                {item.type}
                              </span>
                            )}
                          </div>
                          {onPlayAudio && (
                            <AudioButton
                              onPlay={() => onPlayAudio(item.term)}
                              isPlaying={isItemPlaying}
                              isLoading={isAudioLoading && isItemPlaying}
                              isError={isItemError}
                              label={t("vocabulary.playPronunciation", { term: item.term })}
                              size="sm"
                              className="rounded-lg bg-secondary text-primary hover:bg-secondary"
                            />
                          )}
                        </div>
                      </th>

                      {/* Column 3: Definition */}
                      <td className="py-3 px-3 align-top">
                        <p
                          className="text-base leading-relaxed text-foreground"
                          lang="en"
                          dir="ltr"
                        >
                          {item.definition}
                        </p>
                        {showArabic && item.definitionAr && (
                          <p
                            dir="rtl"
                            lang="ar"
                            className="mt-2 text-lg font-arabic leading-relaxed text-foreground"
                          >
                            {item.definitionAr}
                          </p>
                        )}
                      </td>

                      {/* Column 4: Example */}
                      <td className="py-3 ps-3 pe-4 align-top">
                        <p
                          className="border-s-2 border-primary ps-3 text-base leading-relaxed text-foreground"
                          lang="en"
                          dir="ltr"
                        >
                          {item.example}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Narrow containers retain all fields without horizontal scrolling. */}
          <div className="wp-vocabulary-cards gap-4">
            {items.map((item) => {
              const hasImg = item.imageSrc && !imageErrors[item.id];
              const isItemPlaying = isTermPlaying(item.term);
              const isItemError = isTermError(item.term);

              return (
                <article
                  key={item.id}
                  className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4 text-start"
                >
                  <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-start gap-2.5">
                    <div className="relative group/thumb size-14 shrink-0 overflow-hidden rounded-lg border border-border bg-muted/40">
                      {hasImg ? (
                        <img
                          src={item.imageSrc}
                          srcSet={item.imageSrcSet}
                          sizes="56px"
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          onError={() => handleImageError(item.id)}
                          className={`size-full object-center ${item.imageFit === "contain" ? "object-contain" : "object-cover"}`}
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-foreground">
                          <ImageIcon className="size-5" aria-hidden />
                          <span className="sr-only">{t("story.imagePending")}</span>
                        </div>
                      )}
                      {hasImg && item.imageAlt && <span className="sr-only">{item.imageAlt}</span>}

                      {hasImg && (
                        <button
                          type="button"
                          onClick={() => setActiveModalItem(item)}
                          aria-label={
                            t("vocabulary.enlargeImage", { term: item.term }) ||
                            `Enlarge image for ${item.term}`
                          }
                          className="absolute inset-0 flex items-end justify-end p-1 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary cursor-pointer"
                        >
                          <span className="flex size-7 items-center justify-center rounded-full bg-black/70 text-white shadow-wp-xs">
                            <Maximize2 className="size-3.5" aria-hidden="true" />
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="min-w-0">
                      <h3
                        className="break-words text-base font-bold leading-snug text-foreground"
                        lang="en"
                        dir="ltr"
                      >
                        {item.term}
                      </h3>
                      {showType && item.type && (
                        <span className="text-base text-muted-foreground">{item.type}</span>
                      )}

                      {showArabic && item.termAr && (
                        <p
                          dir="rtl"
                          lang="ar"
                          className="mt-0.5 w-fit max-w-full break-words font-arabic text-base font-semibold text-foreground"
                        >
                          {item.termAr}
                        </p>
                      )}
                    </div>
                    {onPlayAudio && (
                      <AudioButton
                        onPlay={() => onPlayAudio(item.term)}
                        isPlaying={isItemPlaying}
                        isLoading={isAudioLoading && isItemPlaying}
                        isError={isItemError}
                        label={t("vocabulary.playPronunciation", { term: item.term })}
                        size="sm"
                      />
                    )}
                  </div>

                  <div>
                    <p className="text-base text-foreground leading-relaxed" lang="en" dir="ltr">
                      {item.definition}
                    </p>
                    {showArabic && item.definitionAr && (
                      <p
                        dir="rtl"
                        lang="ar"
                        className="mt-1 text-base font-arabic text-foreground leading-relaxed"
                      >
                        {item.definitionAr}
                      </p>
                    )}
                  </div>

                  {item.example && (
                    <p
                      lang="en"
                      dir="ltr"
                      className="border-s-2 border-primary ps-3 text-base leading-relaxed text-foreground"
                    >
                      {item.example}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* ── MODE 2: GALLERY VIEW ── */}
      {viewMode === "gallery" && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] items-start gap-4">
          {items.map((item) => {
            const hasImg = item.imageSrc && !imageErrors[item.id];
            const isItemPlaying = isTermPlaying(item.term);
            const isItemError = isTermError(item.term);

            return (
              <article
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-wp-xs transition-all "
              >
                {/* Gallery Image Header */}
                <div className="relative group/thumb h-36 sm:h-48 w-full bg-muted/40 overflow-hidden shrink-0 border-b border-border/60">
                  {hasImg ? (
                    <>
                      <img
                        src={item.imageSrc}
                        srcSet={item.imageSrcSet}
                        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        onError={() => handleImageError(item.id)}
                        className={`size-full object-center transition-transform duration-300 motion-safe:group-hover/thumb:scale-105 ${item.imageFit === "contain" ? "object-contain" : "object-cover"}`}
                      />
                      {item.imageAlt && <span className="sr-only">{item.imageAlt}</span>}
                      {/* Enlarge Overlay Button */}
                      <button
                        type="button"
                        onClick={() => setActiveModalItem(item)}
                        aria-label={
                          t("vocabulary.enlargeImage", { term: item.term }) ||
                          `Enlarge image for ${item.term}`
                        }
                        className="absolute top-3 end-3 flex size-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm border border-white/20 shadow-wp-sm motion-safe:hover:scale-110 transition-transform cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                      >
                        <Maximize2 className="size-4" aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <div className="relative flex size-full flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-primary/10 via-primary/5 to-muted/50 select-none">
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(120,119,198,0.1),rgba(255,255,255,0))]" />
                      {item.termAr ? (
                        <span
                          dir="rtl"
                          lang="ar"
                          className="font-arabic text-3xl font-extrabold text-primary leading-normal drop-shadow-sm transition-transform duration-300 motion-safe:group-hover:scale-105"
                        >
                          {item.termAr}
                        </span>
                      ) : (
                        <div className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-primary mb-2 shadow-wp-xs">
                          <BookOpen className="size-7" aria-hidden="true" />
                        </div>
                      )}
                      <span className="mt-2 text-sm font-black uppercase tracking-widest text-muted-foreground">
                        {item.term}
                      </span>
                      <span className="mt-2 text-base font-semibold text-foreground">
                        {t("story.imagePending")}
                      </span>
                    </div>
                  )}
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-3 sm:p-5 space-y-3">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-lg font-black text-foreground tracking-tight" lang="en">
                          {item.term}
                        </h3>
                        {item.type && (
                          <span className="mt-1 inline-block rounded-md bg-muted px-2 py-0.5 text-sm font-bold text-muted-foreground">
                            {item.type}
                          </span>
                        )}
                        {showArabic && item.termAr && (
                          <p
                            dir="rtl"
                            lang="ar"
                            className="mt-1 w-fit max-w-full font-arabic text-base font-semibold text-foreground"
                          >
                            {item.termAr}
                          </p>
                        )}
                      </div>
                      {onPlayAudio && (
                        <AudioButton
                          onPlay={() => onPlayAudio(item.term)}
                          isPlaying={isItemPlaying}
                          isLoading={isAudioLoading && isItemPlaying}
                          isError={isItemError}
                          label={t("vocabulary.playPronunciation", { term: item.term })}
                          size="sm"
                          className="rounded-lg bg-secondary text-primary hover:bg-secondary"
                        />
                      )}
                    </div>

                    <p className="mt-3 text-base leading-relaxed text-foreground">
                      {item.definition}
                    </p>
                    {showArabic && item.definitionAr && (
                      <p
                        dir="rtl"
                        lang="ar"
                        className="mt-1 text-base font-arabic leading-relaxed text-foreground"
                      >
                        {item.definitionAr}
                      </p>
                    )}
                  </div>

                  <div className="border-s-2 border-primary ps-3 text-base leading-relaxed text-foreground">
                    {item.example}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ── Pedagogical Sidebars: Word Family, Contrast, Common Error ── */}
      {sidebars && (sidebars.wordFamily || sidebars.meaningContrast || sidebars.commonError) && (
        <div className="grid items-start gap-3 pt-2 md:grid-cols-3">
          {sidebars.wordFamily && (
            <LanguageInsightCard
              kind="family"
              title={t("hadith.wordFamily")}
              text={sidebars.wordFamily}
            />
          )}
          {sidebars.meaningContrast && (
            <LanguageInsightCard
              kind="contrast"
              title={t("hadith.synonymContrast")}
              text={sidebars.meaningContrast}
            />
          )}
          {sidebars.commonError && (
            <LanguageInsightCard
              kind="error"
              title={t("hadith.commonError")}
              text={sidebars.commonError}
            />
          )}
        </div>
      )}

      {/* ── ACCESSIBLE IMAGE & MEANING MODAL ── */}
      {activeModalItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            {/* Backdrop Dismiss Area */}
            <div
              className="absolute inset-0 cursor-pointer"
              onClick={() => setActiveModalItem(null)}
              aria-hidden="true"
            />

            {/* Modal Dialog Card */}
            <div
              ref={modalContainerRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="vocab-modal-term"
              tabIndex={-1}
              className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-border bg-card shadow-wp-lg z-10 flex flex-col max-h-[90dvh]"
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setActiveModalItem(null)}
                aria-label={t("vocabulary.closeModal") || "Close dialog"}
                className="absolute top-4 end-4 z-20 flex size-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md transition-colors hover:bg-black/90 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-white cursor-pointer"
              >
                <X className="size-5" aria-hidden="true" />
              </button>

              {/* Top Enlarged Image Banner */}
              <div className="relative h-64 sm:h-72 w-full bg-muted/60 overflow-hidden shrink-0">
                {activeModalItem.imageSrc && !imageErrors[activeModalItem.id] ? (
                  <img
                    src={activeModalItem.imageSrc}
                    srcSet={activeModalItem.imageSrcSet}
                    sizes="(min-width: 960px) 960px, 100vw"
                    alt=""
                    aria-hidden="true"
                    onError={() => handleImageError(activeModalItem.id)}
                    className={`size-full object-center ${activeModalItem.imageFit === "contain" ? "object-contain" : "object-cover"}`}
                  />
                ) : (
                  <VocabularyImagePlaceholder term={activeModalItem.term} />
                )}
                {activeModalItem.imageSrc &&
                  !imageErrors[activeModalItem.id] &&
                  activeModalItem.imageAlt && (
                    <span className="sr-only">{activeModalItem.imageAlt}</span>
                  )}
                <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-black/30" />

                <div className="absolute bottom-4 start-6 end-6 flex items-end justify-between gap-3">
                  <div>
                    {activeModalItem.type && (
                      <span className="inline-block rounded-md bg-secondary text-secondary-foreground text-sm font-black px-2.5 py-0.5 mb-1.5 backdrop-blur-sm border border-primary/30">
                        {activeModalItem.type}
                      </span>
                    )}
                    <h2
                      id="vocab-modal-term"
                      className="text-2xl sm:text-3xl font-black text-foreground drop-shadow-sm"
                      lang="en"
                    >
                      {activeModalItem.term}
                    </h2>
                    {showArabic && activeModalItem.termAr && (
                      <p
                        dir="rtl"
                        lang="ar"
                        className="mt-0.5 font-arabic text-base font-bold text-primary"
                      >
                        {activeModalItem.termAr}
                      </p>
                    )}
                  </div>

                  {onPlayAudio && (
                    <AudioButton
                      onPlay={() => onPlayAudio(activeModalItem.term)}
                      isPlaying={isTermPlaying(activeModalItem.term)}
                      isLoading={isAudioLoading && isTermPlaying(activeModalItem.term)}
                      isError={isTermError(activeModalItem.term)}
                      label={t("vocabulary.playPronunciation", { term: activeModalItem.term })}
                      size="md"
                      className="rounded-2xl bg-primary text-primary-foreground shadow-wp-md "
                    />
                  )}
                </div>
              </div>

              {/* Meaning & Context Panel */}
              <div className="p-6 space-y-4 overflow-y-auto">
                <AudioRecoveryStatus failed={isTermError(activeModalItem.term)} />
                <div>
                  <span className="text-sm font-black text-primary block mb-1">
                    {t("vocabulary.definitionHeader") || "Definition"}
                  </span>
                  <p className="text-base font-medium leading-relaxed text-foreground">
                    {activeModalItem.definition}
                  </p>
                  {showArabic && activeModalItem.definitionAr && (
                    <p
                      dir="rtl"
                      lang="ar"
                      className="mt-1 text-base font-semibold font-arabic leading-relaxed text-muted-foreground"
                    >
                      {activeModalItem.definitionAr}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-border/80 bg-muted/40 p-4">
                  <span className="text-sm font-bold text-muted-foreground block mb-1">
                    {t("vocabulary.exampleInContext") || "Example in Context"}
                  </span>
                  <p
                    className="text-base font-medium italic text-foreground leading-relaxed"
                    lang="en"
                  >
                    {activeModalItem.example}
                  </p>
                  {showArabic && activeModalItem.exampleAr && (
                    <p
                      dir="rtl"
                      lang="ar"
                      className="mt-1 text-sm font-arabic text-muted-foreground leading-relaxed"
                    >
                      {activeModalItem.exampleAr}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
