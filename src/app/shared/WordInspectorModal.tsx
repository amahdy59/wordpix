import { memo, useRef } from "react";
import { createPortal } from "react-dom";
import { X, Volume2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { VocabularyItem } from "../data/lessons";
// Header and details share the per-word loader's cache.
import { useAudio } from "./useAudio";
import { useModalA11y } from "./useModalA11y";
import { useI18n } from "../context/I18nContext";
import { WordDetailsContent } from "./WordDetailsContent";
import { Button } from "./Button";
import { useLexicon } from "./useLexicon";
import { WordImage } from "./WordImage";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

interface Props {
  word: VocabularyItem | null;
  unitId?: string;
  lessonPanel?: boolean;
  bilingual?: boolean;
  isOpen: boolean;
  onClose: () => void;
}

export const WordInspectorModal = memo(function WordInspectorModal({
  word,
  unitId,
  lessonPanel = false,
  bilingual = true,
  isOpen,
  onClose,
}: Props) {
  const { t } = useI18n();
  const { speak } = useAudio();
  const reduceMotion = usePrefersReducedMotion();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const containerRef = useModalA11y({ isOpen, onDismiss: onClose });
  // Reviewed phonetic for the header. The unit's own phonetic renders
  // immediately and stays as the fallback, so a failed fetch changes nothing
  // visible — the details body below carries the loading/error UI.
  const { lexicon } = useLexicon(isOpen && word ? [word.id] : []);
  const lexiconPhonetic = word
    ? lexicon?.getLexiconEntry(word.id, word.label, unitId).phonetic
    : null;

  if (!isOpen || !word) return null;

  return createPortal(
    <AnimatePresence>
      <div
        className={`fixed inset-0 z-50 flex items-end ${lessonPanel ? "lg:items-stretch lg:justify-end" : "sm:items-center justify-center sm:p-6"} bg-black/70`}
      >
        {/* Backdrop dismiss */}
        <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

        <motion.div
          ref={containerRef}
          initial={reduceMotion ? false : { opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="word-inspector-title"
          tabIndex={-1}
          className={`${lessonPanel ? "lg:max-w-sm lg:h-dvh lg:!max-h-dvh lg:!rounded-none" : "max-w-xl sm:rounded-3xl"} relative w-full bg-wp-card border-t sm:border border-border rounded-t-[28px] lg:rounded-3xl shadow-wp-lg overflow-hidden flex flex-col max-h-[90dvh] z-10 pb-[env(safe-area-inset-bottom)] sm:pb-0 pointer-events-auto`}
        >
          {/* Top Header with Image & Close Button */}
          <div className="relative h-[min(18dvh,9rem)] sm:h-[min(22dvh,12rem)] w-full bg-muted overflow-hidden shrink-0">
            <WordImage
              word={word}
              altMode="decorative"
              loading="eager"
              className="size-full object-cover"
            />

            {/* Close button */}
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label={t("action.close")}
              className="absolute top-3 end-3 size-11 min-h-[44px] min-w-[44px] rounded-full border border-border bg-card hover:bg-secondary text-foreground flex items-center justify-center motion-safe:transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary cursor-pointer"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Word and audio controls remain on an opaque surface. */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3">
            <div className="min-w-0 flex-1">
              <h2
                id="word-inspector-title"
                lang="en"
                dir="ltr"
                className="font-sans font-bold text-foreground text-2xl sm:text-3xl leading-tight break-words"
              >
                {word.label}
              </h2>
              <p
                lang="en"
                dir="ltr"
                className="text-muted-foreground text-sm font-mono break-words mt-0.5"
              >
                {lexiconPhonetic || word.phonetic}
              </p>
            </div>

            {/* Fast Pronounce Button */}
            <Button
              type="button"
              variant="primary"
              size="sm"
              iconLeft={<Volume2 className="size-4" />}
              onClick={() => speak(word.label)}
              aria-label={t("wordInspector.pronounce", { word: word.label })}
              className="rounded-xl shadow-wp-xs shrink-0"
            >
              {t("action.listen")}
            </Button>
          </div>
          <WordDetailsContent word={word} unitId={unitId} bilingual={bilingual} />

          {/* Bottom Footer */}
          <div className="p-4 border-t border-border bg-muted/20 flex items-center justify-end">
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={onClose}
              className="w-full sm:w-auto"
            >
              {t("action.done")}
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
});
