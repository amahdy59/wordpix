import { memo, useState } from "react";
import { createPortal } from "react-dom";
import { useModalA11y } from "../shared/useModalA11y";
import { useI18n } from "../../i18n";
import { AudioButton } from "../shared/AudioButton";
import { WordImage } from "../shared/WordImage";
import type { TopicCategory, VocabularyItem } from "../data/lessons";
import { useProgress } from "../data/progress";
import { type MasteryLevel } from "../context/LearnerContext";
import { useAudio } from "../shared/useAudio";
import { X, CheckCircle2 } from "lucide-react";
import { getAuthoredWord } from "../exercises/content/authoredLessonContent";
import { getWordMemory } from "../learning/wordIdentity";

interface Props {
  vocabulary: VocabularyItem[];
  /** Name of the word group being taught, used as the panel heading. */
  groupName: string;
  /** The active world's topic categories, for the filter chips below. */
  topics: TopicCategory[];
  /** Reserved for callers that pass the active word; the list renders from activeId. */
  activeWord?: VocabularyItem;
  activeId: string;
  isPlaying: boolean;
  isError: boolean;
  onSelectWord: (id: string) => void;
  onPlayGame: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

const MASTERY_BADGES: Record<MasteryLevel, { bg: string; text: string } | null> = {
  0: null,
  1: { bg: "bg-wp-brand/10", text: "text-primary border-wp-brand/20" },
  2: { bg: "bg-wp-amber/10", text: "text-wp-amber-foreground border-wp-amber/20" },
  3: { bg: "bg-wp-teal/10", text: "text-wp-teal border-wp-teal/20" },
};

/**
 * Below this many words a topic filter costs more than it saves: a lesson group
 * is five words, and six filter chips over a five-item list is noise.
 */
const TOPIC_FILTER_MIN_WORDS = 12;

export const VocabSidebar = memo(function VocabSidebar({
  vocabulary,
  groupName,
  topics,
  activeWord: _activeWord,
  activeId,
  isPlaying,
  isError,
  onSelectWord,
  onPlayGame,
  mobileOpen = false,
  onMobileClose,
}: Props) {
  const { t } = useI18n();
  const [selectedTopic, setSelectedTopic] = useState<string>("all");
  const { progress } = useProgress();
  const { speak } = useAudio();
  const drawerRef = useModalA11y<HTMLElement>({ isOpen: mobileOpen, onDismiss: onMobileClose });

  const showTopicFilter = vocabulary.length >= TOPIC_FILTER_MIN_WORDS;

  const filteredVocabulary =
    selectedTopic === "all" || !showTopicFilter
      ? vocabulary
      : vocabulary.filter((v) => v.topic === selectedTopic);

  const panel = (
    <aside
      ref={drawerRef}
      tabIndex={mobileOpen ? -1 : undefined}
      className={`${mobileOpen ? "fixed inset-0 z-50 flex" : "hidden"} lg:static lg:flex flex-col min-h-0 max-h-dvh w-full lg:w-96 xl:w-[420px] bg-wp-card border-s border-border h-full overflow-hidden overscroll-none shrink-0`}
      aria-label={`${groupName} vocabulary list`}
      aria-modal={mobileOpen || undefined}
      role={mobileOpen ? "dialog" : undefined}
    >
      {/* Panel header */}
      <div className="px-5 py-4 border-b border-border shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-sans font-bold text-foreground text-base">{groupName}</h2>
            <p className="font-sans text-muted-foreground text-sm mt-0.5">
              {t("lesson.wordsSelectListen", { count: filteredVocabulary.length })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-sans font-semibold text-sm px-2.5 py-1 rounded-full bg-secondary text-primary">
              {t("lesson.level1A1")}
            </span>
            {mobileOpen && (
              <button
                type="button"
                onClick={onMobileClose}
                aria-label="Close vocabulary browser"
                className="lg:hidden size-11 rounded-xl border border-border flex items-center justify-center"
              >
                <X className="size-5" />
              </button>
            )}
          </div>
        </div>

        {/* Topic Filter Chips */}
        <div
          className={`${showTopicFilter ? "flex" : "hidden"} items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar`}
        >
          <button
            type="button"
            aria-pressed={selectedTopic === "all"}
            onClick={() => setSelectedTopic("all")}
            className={`px-3 min-h-[44px] rounded-lg text-sm font-sans font-semibold shrink-0 transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary ${
              selectedTopic === "all"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {t("lesson.allCount", { count: vocabulary.length })}
          </button>
          {topics.map((topic) => {
            const count = vocabulary.filter((v) => v.topic === topic.id).length;
            const isSelected = selectedTopic === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedTopic(topic.id)}
                className={`px-3 min-h-[44px] rounded-lg text-sm font-sans font-semibold shrink-0 transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  isSelected
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {topic.name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Vocabulary items list */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2">
        {filteredVocabulary.map((word) => {
          const isSelected = word.id === activeId;
          const mastery = getWordMemory(progress.wordMemory, word.id, word.topic)?.mastery ?? "new";
          const levelNum = ["new", "learning", "familiar", "strong"].indexOf(
            mastery
          ) as MasteryLevel;
          const badge = MASTERY_BADGES[levelNum as MasteryLevel];
          const authored = getAuthoredWord(word.id, word.topic);
          const arabic = authored?.arabic ?? word.arabicTranslation;

          return (
            /*
              The row was a <div onClick>: not focusable, not keyboard-operable,
              and invisible to assistive tech as a control. It cannot simply
              become a <button> because it contains AudioButton, and nesting
              buttons is invalid HTML. So the row stays a container and the
              word-selection area becomes its own button, with the audio control
              as a sibling — two distinct actions, two distinct controls.
            */
            <div
              key={word.id}
              className={`p-3 rounded-2xl border transition-all flex items-center gap-3 ${
                isSelected
                  ? "bg-secondary border-primary border-[2px] shadow-wp-xs"
                  : "bg-wp-card border-border hover:border-primary/40"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectWord(word.id)}
                aria-pressed={isSelected}
                aria-label={`Select ${word.label}`}
                className="flex items-center gap-3 flex-1 min-w-0 text-start min-h-[44px] rounded-xl focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <div className="relative rounded-xl shrink-0 size-12 overflow-hidden border border-border bg-muted">
                  <WordImage
                    word={word}
                    width="48"
                    height="48"
                    sizePreset="thumb"
                    className="size-full object-cover"
                  />
                  {levelNum === 3 && (
                    <div className="absolute top-1 end-1 bg-wp-green text-wp-text-on-green p-0.5 rounded-full">
                      <CheckCircle2 className="size-3" aria-hidden />
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="break-words font-sans font-bold text-foreground text-base"
                      lang="en"
                      dir="ltr"
                    >
                      {word.label}
                    </span>
                    {badge && (
                      <span
                        className={`font-sans font-semibold text-[10px] px-2 py-0.5 rounded-full border ${badge.bg} ${badge.text}`}
                      >
                        {levelNum === 1
                          ? t("gamification.recognized")
                          : levelNum === 2
                            ? t("gamification.practiced")
                            : t("gamification.mastered")}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span
                      className="break-words font-sans text-muted-foreground text-base font-medium"
                      lang="en"
                      dir="ltr"
                    >
                      /{word.phonetic}/
                    </span>
                    {arabic && (
                      <span
                        className="break-words font-arabic font-medium text-foreground text-base"
                        dir="rtl"
                        lang="ar"
                      >
                        {arabic}
                      </span>
                    )}
                  </div>
                </div>
              </button>

              <AudioButton
                onPlay={() => speak(word.label)}
                label={word.label}
                size="sm"
                isPlaying={isSelected && isPlaying}
                isError={isSelected && isError}
              />
            </div>
          );
        })}
      </div>

      {/* Panel footer CTA */}
      <div className="p-4 border-t border-border shrink-0 bg-wp-card">
        <button
          type="button"
          onClick={onPlayGame}
          className="w-full bg-wp-blue rounded-xl py-3.5 font-sans font-bold text-wp-text-on-blue text-base min-h-[48px]
            focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-wp-blue
            shadow-wp-xs transition-all flex items-center justify-center gap-2"
        >
          <span>{`${t("lesson.playGame")} →`}</span>
        </button>
      </div>
    </aside>
  );
  return mobileOpen ? createPortal(panel, document.body) : panel;
});
