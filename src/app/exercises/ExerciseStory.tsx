import React, { memo, useRef, useEffect, useMemo, useState, useCallback } from "react";
import { getSuppliedSceneMedia } from "../content/suppliedMedia";
import { filterHeldSceneAlternatives, isReviewedImageHeld } from "../content/reviewedImageHolds";
import { isReviewedVocabularyHeld } from "../content/reviewedVocabularyHolds";
import type { Action } from "../types";
import type { VocabularyItem } from "../data/lessons";
import { resolveGroup } from "../data/courseCatalog";
import { ExerciseShell } from "../shared/ExerciseShell";
import { playCorrectSound, playIncorrectSound } from "../shared/useSound";
import { useAudio } from "../shared/useAudio";
import { useSpokenFeedback } from "../shared/useSpokenFeedback";
import {
  BookOpen,
  ArrowRight,
  ArrowLeft,
  Volume2,
  Square,
  Sparkles,
  MessageSquare,
  Layers,
  Play,
  Info,
  HelpCircle,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Languages,
  Award,
  ChevronRight,
  Check,
  ImageOff,
} from "lucide-react";
import { WordInspectorModal } from "../shared/WordInspectorModal";
import { getOrGenerateStoryBundle } from "../data/storyTalesDictionary";
import { resolveAssetUrl } from "../../utils/assetUrl";
import { useI18n } from "../context/I18nContext";
import { ClozeText } from "../shared/SentenceBlank";

import { rotateOptions } from "../data/lessonContext";
import { LessonTransferPractice } from "./LessonTransferPractice";
import { QuestionImage } from "../shared/QuestionImage";
import { ImageReportButton } from "../shared/ImageReportButton";
import { getScenarioForLesson } from "../data/scenarios/scenarioService";
import { UnitScenarioPlayer } from "../learning/study/UnitScenarioPlayer";
import { z } from "zod";
import { useStageCheckpoint } from "../shared/useStageCheckpoint";

interface Props {
  step: number;
  words: VocabularyItem[];
  lessonId: string;
  dispatch: React.Dispatch<Action>;
}

import { useStoryContent } from "./useStoryContent";
import { useStorySession } from "./useStorySession";
import { useDevicePreference } from "../shared/devicePreferences";
export type { ContextSection } from "./useStorySession";

export const ExerciseStory = memo(function ExerciseStory({
  step,
  words,
  lessonId,
  dispatch,
}: Props) {
  const { t } = useI18n();
  const group = resolveGroup(lessonId);
  const { usageData, currentPassage, setStoryAttempt } = useStoryContent(lessonId);
  const {
    activeSection,
    setActiveSection,
    quizAnswers,
    setQuizAnswers,
    activeQuizIndex,
    setActiveQuizIndex,
  } = useStorySession(lessonId);
  const shortcutsEnabled = useDevicePreference("character-shortcuts");
  const [showOptionalPhrases, setShowOptionalPhrases] = useState(false);
  const [activeChunkIndex, setActiveChunkIndex] = useStageCheckpoint(
    "story-chunk",
    0,
    z.number().int().min(0).max(1000)
  );
  const [chunkAnswers, setChunkAnswers] = useStageCheckpoint<Record<number, string>>(
    "story-answers",
    {},
    z.record(z.coerce.number(), z.string())
  );
  const [failedSceneImages, setFailedSceneImages] = useState<Record<string, boolean>>({});
  const lessonScenario = getScenarioForLesson(lessonId);

  const phraseGroups = useMemo(() => {
    const phrases = usageData?.usage.phrases ?? [];
    return {
      core: phrases.filter((phrase) => phrase.slot !== "optional-1"),
      optional: phrases.filter((phrase) => phrase.slot === "optional-1"),
    };
  }, [usageData]);

  const visiblePhrases = useMemo(
    () => [...phraseGroups.core, ...(showOptionalPhrases ? phraseGroups.optional : [])],
    [phraseGroups, showOptionalPhrases]
  );

  useEffect(() => {
    setShowOptionalPhrases(false);
  }, [lessonId]);

  const storyText =
    usageData?.reading?.text ||
    (currentPassage?.status === "ready" ? currentPassage.text : undefined) ||
    "No reading material available for this lesson yet. Stay tuned!";

  const [activeWordId, setActiveWordId] = useState<string | null>(null);
  const [inspectedWord, setInspectedWord] = useState<VocabularyItem | null>(null);
  const [expandedTranslations, setExpandedTranslations] = useState<Record<number, boolean>>({});

  const { speak, stop, isPlaying } = useAudio();
  const { speakFeedback } = useSpokenFeedback();
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Focus next button on section change
  useEffect(() => {
    nextBtnRef.current?.focus();
    if (typeof window !== "undefined") {
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    }
  }, [activeSection]);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  // Retrieve or generate 3-passage story & comprehension quiz
  const storyBundle = useMemo(() => {
    return getOrGenerateStoryBundle(group.id, group.name, words, usageData);
  }, [group.id, group.name, usageData, words]);

  const wordMap = useMemo(() => {
    const map = new Map<string, VocabularyItem>();
    (words || []).forEach((w) => {
      if (w?.label) map.set(w.label.toLowerCase(), w);
    });
    return map;
  }, [words]);

  const heroWord = words.find(
    (item) => item?.img && !isReviewedVocabularyHeld(item.topic, item.id, item.img)
  );
  const heroImage = resolveAssetUrl(heroWord?.img || "./word-images/bed.webp");

  const handlePlayWord = (wordLabel: string, wordId?: string) => {
    if (wordId) setActiveWordId(wordId);
    speak(wordLabel);
    setTimeout(() => setActiveWordId(null), 1500);
  };

  /**
   * Helper to highlight vocabulary words with interactive audio buttons
   */
  const renderHighlightedText = (text: string) => {
    if (!words || words.length === 0) return text;
    const labels = words
      .map((w) => w?.label)
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);
    if (labels.length === 0) return text;
    const escaped = labels.map((l) => l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const pattern = new RegExp("(" + escaped.join("|") + ")", "gi");

    const segs = text.split(pattern);
    return segs.map((seg, i) => {
      const matchedWord = wordMap.get(seg.toLowerCase());
      if (matchedWord) {
        return (
          <button
            key={i}
            type="button"
            onClick={() => handlePlayWord(matchedWord.label, matchedWord.id)}
            aria-label={t("story.pronounceWord", { word: matchedWord.label })}
            className={
              "cursor-pointer inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md font-bold not-italic transition-all mx-0.5 border " +
              (activeWordId === matchedWord.id
                ? "bg-primary text-primary-foreground scale-105 border-primary"
                : "bg-secondary text-primary hover:bg-secondary border-primary/30")
            }
          >
            <mark className="bg-transparent text-inherit font-bold not-italic p-0 m-0">{seg}</mark>
            <Volume2 className="size-3 opacity-60" aria-hidden />
          </button>
        );
      }
      return <React.Fragment key={i}>{seg}</React.Fragment>;
    });
  };

  // Generate a natural two-speaker dialogue using the group vocabulary
  const dialogueLines = useMemo(() => {
    const list = words.slice(0, 4);
    if (list.length < 2) return [];

    return [
      {
        speaker: "Alex",
        text: "Have you seen the new " + list[0]?.label.toLowerCase() + " over there?",
        highlight: list[0]?.label.toLowerCase(),
      },
      {
        speaker: "Sam",
        text: "Yes! It looks great next to the " + list[1]?.label.toLowerCase() + ".",
        highlight: list[1]?.label.toLowerCase(),
      },
      ...(list[2]
        ? [
            {
              speaker: "Alex",
              text:
                "We should also check the " + list[2]?.label.toLowerCase() + " before we finish.",
              highlight: list[2]?.label.toLowerCase(),
            },
          ]
        : []),
      ...(list[3]
        ? [
            {
              speaker: "Sam",
              text: "Good idea, let's put it near the " + list[3]?.label.toLowerCase() + ".",
              highlight: list[3]?.label.toLowerCase(),
            },
          ]
        : []),
    ];
  }, [words]);

  const toggleTranslation = (partIdx: number) => {
    setExpandedTranslations((prev) => ({
      ...prev,
      [partIdx]: !prev[partIdx],
    }));
  };

  const handleSelectQuizAnswer = useCallback(
    (questionId: string, optionIdx: number) => {
      if (quizAnswers[questionId] !== undefined) return;
      const q = storyBundle.quiz.find((item) => item.id === questionId);
      if (q) {
        const questionIndex = storyBundle.quiz.findIndex((item) => item.id === questionId);
        const assessedWord = words[Math.max(0, questionIndex) % Math.max(1, words.length)];
        if (assessedWord) {
          dispatch({
            type: "LESSON_ATTEMPT",
            wordId: assessedWord.id,
            correct: q.correctIndex === optionIdx,
            dimension: "independent-transfer",
          });
        }
        if (q.correctIndex === optionIdx) {
          playCorrectSound();
        } else {
          playIncorrectSound();
        }
        speak(q.explanation);
      }
      setQuizAnswers((prev) =>
        prev[questionId] !== undefined
          ? prev
          : {
              ...prev,
              [questionId]: optionIdx,
            }
      );
    },
    [dispatch, quizAnswers, setQuizAnswers, storyBundle.quiz, speak, words]
  );

  // Keyboard number hotkeys (1, 2, 3, 4) for active quiz question
  useEffect(() => {
    if (!shortcutsEnabled || activeSection !== "story-quiz") return;
    const activeQ = storyBundle.quiz[activeQuizIndex];
    if (!activeQ) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore when typing inside inputs
      const target = e.target as HTMLElement | null;
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat ||
        target?.isContentEditable ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT"
      )
        return;

      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= activeQ.options.length) {
        e.preventDefault();
        handleSelectQuizAnswer(activeQ.id, num - 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [shortcutsEnabled, activeSection, activeQuizIndex, storyBundle.quiz, handleSelectQuizAnswer]);

  const score = useMemo(() => {
    return storyBundle.quiz.reduce((acc, q) => {
      return quizAnswers[q.id] === q.correctIndex ? acc + 1 : acc;
    }, 0);
  }, [storyBundle.quiz, quizAnswers]);

  const answeredCount = Object.keys(quizAnswers).length;
  const isQuizComplete = answeredCount === storyBundle.quiz.length;

  const footerContent = (
    <div className="w-full">
      {activeSection === "passage" && (
        <button
          ref={nextBtnRef}
          type="button"
          onClick={() => setActiveSection("visual-flow")}
          className="flex items-center justify-center gap-2 w-full min-h-[56px] rounded-2xl bg-primary text-primary-foreground font-sans font-bold text-base shadow-wp-xs transition-opacity focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
        >
          <span>{t("story.nextVisualFlow")}</span>
          <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
        </button>
      )}

      {activeSection === "visual-flow" && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveSection("passage")}
            className="flex items-center justify-center gap-1.5 px-4 min-h-[56px] rounded-2xl bg-secondary text-foreground border border-border font-sans font-bold text-sm hover:bg-secondary/80 transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
            <span>{t("story.previous")}</span>
          </button>
          <button
            ref={nextBtnRef}
            type="button"
            onClick={() => setActiveSection("dialogue")}
            className="flex-1 flex items-center justify-center gap-2 min-h-[56px] rounded-2xl bg-primary text-primary-foreground font-sans font-bold text-base shadow-wp-xs transition-opacity focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
          >
            <span>
              {usageData?.usage?.scenes?.length
                ? t("story.nextUsageScenes")
                : t("story.nextDialogue")}
            </span>
            <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
          </button>
        </div>
      )}

      {activeSection === "dialogue" && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveSection("visual-flow")}
            className="flex items-center justify-center gap-1.5 px-4 min-h-[56px] rounded-2xl bg-secondary text-foreground border border-border font-sans font-bold text-sm hover:bg-secondary/80 transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
            <span>{t("story.previous")}</span>
          </button>
          <button
            ref={nextBtnRef}
            type="button"
            onClick={() => setActiveSection("story-tales")}
            className="flex-1 flex items-center justify-center gap-2 min-h-[56px] rounded-2xl bg-primary text-primary-foreground font-sans font-bold text-base shadow-wp-xs transition-opacity focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
          >
            <span>{t("story.nextStory")}</span>
            <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
          </button>
        </div>
      )}

      {activeSection === "story-tales" && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveSection("dialogue")}
            className="flex items-center justify-center gap-1.5 px-4 min-h-[56px] rounded-2xl bg-secondary text-foreground border border-border font-sans font-bold text-sm hover:bg-secondary/80 transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
            <span>{t("story.previous")}</span>
          </button>
          <button
            ref={nextBtnRef}
            type="button"
            onClick={() => {
              setActiveSection("story-quiz");
              setActiveQuizIndex(0);
            }}
            className="flex-1 flex items-center justify-center gap-2 min-h-[56px] rounded-2xl bg-primary text-primary-foreground font-sans font-bold text-base shadow-wp-xs transition-opacity focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
          >
            <span>{t("story.nextQuiz")}</span>
            <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
          </button>
        </div>
      )}

      {activeSection === "story-quiz" && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveSection("story-tales")}
            className="flex items-center justify-center gap-1.5 px-4 min-h-[56px] rounded-2xl bg-secondary text-foreground border border-border font-sans font-bold text-sm hover:bg-secondary/80 transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
            <span>{t("story.reviewStory")}</span>
          </button>
          <button
            ref={nextBtnRef}
            type="button"
            onClick={() => dispatch({ type: "LESSON_NEXT" })}
            className="flex-1 flex items-center justify-center gap-2 min-h-[56px] rounded-2xl bg-primary text-primary-foreground font-sans font-bold text-base shadow-wp-xs transition-opacity focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
          >
            <span>{t("story.completeAndContinue")}</span>
            <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );

  const storyProgress = useMemo(() => {
    switch (activeSection) {
      case "passage":
        return { current: 1, total: 5 };
      case "visual-flow":
        return { current: 2, total: 5 };
      case "dialogue":
        return { current: 3, total: 5 };
      case "story-tales":
        return { current: 4, total: 5 };
      case "story-quiz": {
        const quizFrac = answeredCount / Math.max(1, storyBundle.quiz.length);
        return { current: Math.min(5, Math.round((4 + quizFrac) * 10) / 10), total: 5 };
      }
      default:
        return { current: 1, total: 5 };
    }
  }, [activeSection, answeredCount, storyBundle.quiz.length]);

  return (
    <ExerciseShell
      step={step}
      title="Context &amp; Story Suite"
      words={words}
      lessonId={lessonId}
      dispatch={dispatch}
      progress={storyProgress}
      subtitle={
        <>
          <span className="uppercase tracking-wider">{group.name}</span>
          <span className="text-primary font-semibold bg-secondary border border-primary/20 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
            <BookOpen className="size-3" aria-hidden />
            <span>{t("story.masterySuite")}</span>
          </span>
        </>
      }
      footer={footerContent}
    >
      <div ref={scrollContainerRef} className="wp-container-content flex flex-col gap-4 pb-6">
        {/* Top 5-Section Sequential Stepper Navigation */}
        <nav
          aria-label="Story and context sections"
          className="flex items-center gap-1 sm:gap-1.5 bg-secondary/90 p-1.5 rounded-2xl border border-border overflow-x-auto no-scrollbar"
        >
          <button
            type="button"
            onClick={() => setActiveSection("passage")}
            aria-current={activeSection === "passage" ? "step" : undefined}
            className={
              "flex-1 min-w-[90px] sm:min-w-0 flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-2 min-h-[44px] rounded-xl font-sans font-bold text-xs transition-all cursor-pointer " +
              (activeSection === "passage"
                ? "bg-wp-card text-foreground shadow-sm border border-border"
                : "text-muted-foreground hover:text-foreground")
            }
          >
            <BookOpen className="size-3.5 shrink-0 text-primary" aria-hidden />
            <span className="truncate">{t("story.tabScene")}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection("visual-flow")}
            aria-current={activeSection === "visual-flow" ? "step" : undefined}
            className={
              "flex-1 min-w-[95px] sm:min-w-0 flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-2 min-h-[44px] rounded-xl font-sans font-bold text-xs transition-all cursor-pointer " +
              (activeSection === "visual-flow"
                ? "bg-wp-card text-foreground shadow-sm border border-border"
                : "text-muted-foreground hover:text-foreground")
            }
          >
            <Layers className="size-3.5 shrink-0 text-primary" aria-hidden />
            <span className="truncate">{t("story.tabVisualFlow")}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection("dialogue")}
            aria-current={activeSection === "dialogue" ? "step" : undefined}
            className={
              "flex-1 min-w-[85px] sm:min-w-0 flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-2 min-h-[44px] rounded-xl font-sans font-bold text-xs transition-all cursor-pointer " +
              (activeSection === "dialogue"
                ? "bg-wp-card text-foreground shadow-sm border border-border"
                : "text-muted-foreground hover:text-foreground")
            }
          >
            <MessageSquare className="size-3.5 shrink-0 text-primary" aria-hidden />
            <span className="truncate">
              {usageData?.usage?.scenes?.length
                ? t("story.tabUsageScenes")
                : t("story.tabDialogue")}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection("story-tales")}
            aria-current={activeSection === "story-tales" ? "step" : undefined}
            className={
              "flex-1 min-w-[95px] sm:min-w-0 flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-2 min-h-[44px] rounded-xl font-sans font-bold text-xs transition-all cursor-pointer " +
              (activeSection === "story-tales"
                ? "bg-wp-card text-foreground shadow-sm border border-border"
                : "text-muted-foreground hover:text-foreground")
            }
          >
            <Sparkles className="size-3.5 shrink-0 text-wp-amber-foreground" aria-hidden />
            <span className="truncate">{t("story.tabStory")}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection("story-quiz")}
            aria-current={activeSection === "story-quiz" ? "step" : undefined}
            className={
              "flex-1 min-w-[85px] sm:min-w-0 flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-2 min-h-[44px] rounded-xl font-sans font-bold text-xs transition-all cursor-pointer " +
              (activeSection === "story-quiz"
                ? "bg-wp-card text-foreground shadow-sm border border-border"
                : "text-muted-foreground hover:text-foreground")
            }
          >
            <HelpCircle className="size-3.5 shrink-0 text-primary" aria-hidden />
            <span className="truncate">{t("story.tabQuiz")}</span>
          </button>
        </nav>

        {/* ── SECTION 1: SCENE OVERVIEW PASSAGE ───────────────────────────── */}
        {activeSection === "passage" && (
          <div className="flex flex-col gap-4">
            <article
              className="bg-wp-card border border-border rounded-3xl overflow-hidden shadow-wp-xs flex flex-col"
              aria-label="Story passage"
            >
              <div className="relative h-44 sm:h-56 w-full overflow-hidden bg-muted">
                <img
                  src={heroImage}
                  alt={words[0]?.description || words[0]?.label || t("story.vocabularyReference")}
                  className="size-full object-contain"
                  loading="eager"
                  decoding="async"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

                <div className="absolute bottom-3 start-4 end-4 flex items-end justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-sans font-bold uppercase tracking-wider text-wp-amber flex items-center gap-1">
                      <Sparkles className="size-3" />
                      <span>{t("story.inContext", { group: group.name })}</span>
                    </span>
                    <h2 className="font-sans font-black text-white text-lg sm:text-xl leading-tight drop-shadow-md">
                      {group.name}
                    </h2>
                  </div>

                  <button
                    type="button"
                    disabled={currentPassage?.status !== "ready"}
                    onClick={() => {
                      if (isPlaying) stop();
                      else speak(storyText);
                    }}
                    aria-label={
                      isPlaying ? t("story.stopStoryAudio") : t("story.listenFullStoryAudio")
                    }
                    className={
                      "flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-full font-sans font-bold text-xs sm:text-sm shadow-lg transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary cursor-pointer " +
                      (isPlaying
                        ? "bg-wp-rose text-wp-text-on-rose hover:bg-wp-rose/90 motion-safe:animate-pulse"
                        : "bg-primary text-primary-foreground ")
                    }
                  >
                    {isPlaying ? (
                      <>
                        <Square className="size-4 fill-current" aria-hidden />
                        <span>{t("story.stop")}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="size-4" aria-hidden />
                        <span>{t("story.listenAloud")}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="p-5 sm:p-6 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs leading-relaxed text-foreground">
                    {t("story.vocabularyReference")}:{" "}
                    <span lang="en" dir="ltr">
                      {words[0]?.label}
                    </span>
                  </p>
                  <ImageReportButton
                    overlay={false}
                    imagePath={heroImage}
                    context={{
                      kind: "scene",
                      unitId: words[0]?.topic,
                      wordId: `${lessonId}-hero`,
                      text: storyText || group.name,
                    }}
                  />
                </div>
                {currentPassage?.status === "ready" ? (
                  <p className="font-sans text-foreground text-base sm:text-lg leading-relaxed">
                    {renderHighlightedText(storyText)}
                  </p>
                ) : currentPassage?.status === "error" ? (
                  <div role="alert" className="flex flex-col items-start gap-2 text-foreground">
                    <p>{t("learningMaterials.loadErrorTitle")}</p>
                    <p>{t("learningMaterials.loadErrorDesc")}</p>
                    <button
                      type="button"
                      onClick={() => setStoryAttempt((value) => value + 1)}
                      className="min-h-[44px] px-4 rounded-xl bg-primary text-primary-foreground focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      {t("action.tryAgain")}
                    </button>
                  </div>
                ) : (
                  <p role="status">{t("learningMaterials.loading")}</p>
                )}
                <div className="flex items-center gap-2 text-xs font-sans font-medium text-muted-foreground pt-2 border-t border-border/60">
                  <Info className="size-3.5 text-primary shrink-0" />
                  <span>{t("story.tapWordHint")}</span>
                </div>
              </div>
            </article>
          </div>
        )}

        {/* ── SECTION 2: VISUAL VOCABULARY FLOW ───────────────────────────── */}
        {activeSection === "visual-flow" && (
          <div className="flex flex-col gap-4">
            <div className="bg-wp-card border border-border rounded-3xl p-5 sm:p-6 shadow-wp-xs flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Layers className="size-4 text-primary" />
                <h3 className="font-sans font-bold text-foreground text-sm">
                  {t("story.wordExplorer", { count: words.length })}
                </h3>
              </div>
              <p className="font-sans text-xs text-muted-foreground">
                {t("story.wordExplorerDesc")}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
              {words.map((item) => {
                const isActive = activeWordId === item.id;
                const isWordPlaying = isPlaying && activeWordId === item.id;

                return (
                  // Static card container: the word-details action and the audio action
                  // are independent sibling buttons (never nested), ensuring exact HTML validity
                  // and one interactive role per control for keyboard and screen-reader users.
                  <article
                    key={item.id}
                    className={
                      "group relative w-full aspect-[4/3] rounded-3xl overflow-hidden border shadow-wp-xs transition-all hover:shadow-wp-md " +
                      (isActive
                        ? "border-primary ring-2 ring-primary/40 bg-secondary"
                        : "border-border hover:border-primary/60 bg-wp-card")
                    }
                  >
                    {/* Immersive background media occupying the entire card */}
                    <div className="absolute inset-0 size-full overflow-hidden bg-muted">
                      {item.img && !isReviewedVocabularyHeld(item.topic, item.id, item.img) ? (
                        <img
                          src={resolveAssetUrl(item.img)}
                          alt=""
                          aria-hidden="true"
                          className="size-full object-cover object-center transition-transform duration-500 motion-safe:group-hover:scale-105"
                          loading="lazy"
                        />
                      ) : (
                        <div
                          className="flex size-full items-center justify-center bg-secondary text-primary/40"
                          aria-hidden="true"
                        >
                          <Sparkles className="size-10" />
                        </div>
                      )}
                      {/* Top vignette to preserve floating speaker contrast on bright photos */}
                      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent via-25% to-transparent pointer-events-none" />
                      {/* Bottom gradient scrim providing AAA 7:1+ contrast for word typography */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 via-45% to-transparent pointer-events-none" />
                    </div>

                    {/* Primary card action: tapping anywhere on the card opens Oxford/Cambridge dictionary insights */}
                    <button
                      type="button"
                      onClick={() => setInspectedWord(item)}
                      aria-label={`${item.label}${item.phonetic ? `, /${item.phonetic}/` : ""}. ${t("story.inspectWordHint")}`}
                      className="absolute inset-0 size-full z-0 flex flex-col justify-end p-4 sm:p-5 text-start cursor-pointer focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary rounded-3xl"
                    >
                      <div className="flex flex-col gap-1.5 w-full">
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="font-sans font-black text-white text-base sm:text-lg lg:text-xl leading-tight drop-shadow-sm group-hover:text-primary-foreground transition-colors">
                            {item.label}
                          </h4>
                          {item.phonetic && (
                            <span className="font-mono text-xs sm:text-sm text-white/95 bg-black/40 border border-white/20 px-2.5 py-0.5 rounded-lg backdrop-blur-md shrink-0">
                              /{item.phonetic}/
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/15 text-xs text-white/80">
                          <span className="inline-flex items-center gap-1.5 font-medium text-wp-amber">
                            <BookOpen className="size-3.5 shrink-0" aria-hidden="true" />
                            <span>{t("story.inspectDetails")}</span>
                          </span>
                          <ArrowRight
                            className="size-4 text-white/70 rtl:rotate-180 transition-transform motion-safe:group-hover:translate-x-1 rtl:motion-safe:group-hover:-translate-x-1"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </button>

                    {/* Audio playback button: independent sibling with min 44x44px target (never nested in button) */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlayWord(item.label, item.id);
                      }}
                      aria-label={t("story.listenToWord", { word: item.label })}
                      className={
                        "absolute top-3 end-3 z-10 size-11 min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center cursor-pointer backdrop-blur-md border shadow-md transition-all motion-safe:active:scale-90 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-white " +
                        (isWordPlaying
                          ? "bg-primary text-primary-foreground border-primary motion-safe:animate-pulse ring-2 ring-primary/40"
                          : "bg-black/60 hover:bg-black/85 text-white border-white/20")
                      }
                    >
                      <Volume2 className="size-4" aria-hidden="true" />
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* ── SECTION 3: USAGE SCENES (OR FALLBACK DIALOGUE) ─────────────── */}
        {activeSection === "dialogue" && (
          <div className="flex flex-col gap-4">
            {lessonScenario && (
              <UnitScenarioPlayer
                scenarios={[lessonScenario]}
                onInspectWord={(term: string) => {
                  const match = words.find((w) => w.label.toLowerCase() === term.toLowerCase());
                  if (match) setInspectedWord(match);
                }}
              />
            )}
            {usageData?.usage?.scenes && usageData.usage.scenes.length > 0 ? (
              <div className="flex flex-col gap-4">
                {/* Header with Goal */}
                <div className="bg-wp-card border border-border rounded-3xl p-5 sm:p-6 shadow-wp-xs flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-border/60 pb-3 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="size-4 text-primary" aria-hidden />
                      <h3 className="font-sans font-bold text-foreground text-sm sm:text-base">
                        {t("story.usageScenesTitle")}
                      </h3>
                    </div>
                    {usageData.usage.canDoStatement && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-secondary text-primary border border-primary/20">
                        {usageData.usage.canDoStatement}
                      </span>
                    )}
                  </div>

                  {usageData.usage.goal && (
                    <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-secondary/70 border border-border text-xs sm:text-sm">
                      <span className="shrink-0 font-bold text-primary px-2 py-0.5 rounded-full bg-secondary">
                        {t("story.usageGoalBadge")}
                      </span>
                      <p className="text-foreground font-medium leading-relaxed">
                        {usageData.usage.goal}
                      </p>
                    </div>
                  )}

                  {/* Chunk Stepper Navigation */}
                  <div
                    className="flex items-center gap-2 overflow-x-auto pb-1"
                    role="tablist"
                    aria-label="Usage chunks"
                  >
                    {usageData.usage.scenes.map((chunk, idx) => {
                      const isCompleted = chunkAnswers[idx] !== undefined;
                      const isCorrect = chunkAnswers[idx] === chunk.check.expectedAnswer;
                      const isActive = activeChunkIndex === idx;

                      return (
                        <button
                          key={chunk.chunkNumber}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setActiveChunkIndex(idx)}
                          className={`flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary ${
                            isActive
                              ? "bg-primary text-primary-foreground border-primary shadow-xs"
                              : isCompleted
                                ? isCorrect
                                  ? "bg-feedback-success-surface border-feedback-success text-feedback-success-foreground"
                                  : "bg-feedback-error-surface border-feedback-error text-feedback-error-foreground"
                                : "bg-secondary text-foreground border-border hover:bg-secondary/80"
                          }`}
                        >
                          <span>
                            {t("story.chunkLabel", {
                              current: idx + 1,
                              total: usageData.usage.scenes.length,
                            })}
                          </span>
                          {isCompleted &&
                            (isCorrect ? (
                              <CheckCircle2 className="size-3.5 shrink-0" aria-hidden />
                            ) : (
                              <XCircle className="size-3.5 shrink-0" aria-hidden />
                            ))}
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Chunk Content */}
                  {(() => {
                    const currentChunk =
                      usageData.usage.scenes[activeChunkIndex] || usageData.usage.scenes[0];
                    if (!currentChunk) return null;
                    const answered = chunkAnswers[activeChunkIndex] !== undefined;
                    const chunkOptions = rotateOptions(
                      currentChunk.check.options,
                      usageData.globalOrder + activeChunkIndex
                    );

                    return (
                      <div className="flex flex-col gap-4 mt-1">
                        {/* Target Vocabulary in this Chunk */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-muted-foreground me-1">
                            {t("story.tabScene")}:
                          </span>
                          {currentChunk.targetWords.map((wordLabel) => {
                            const matchedItem = wordMap.get(wordLabel.toLowerCase());
                            return (
                              <button
                                key={wordLabel}
                                type="button"
                                onClick={() => handlePlayWord(wordLabel, matchedItem?.id)}
                                aria-label={t("story.listenToWord", { word: wordLabel })}
                                className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-1.5 rounded-xl border border-primary/30 bg-secondary text-primary font-bold text-xs hover:bg-secondary transition-colors cursor-pointer focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
                              >
                                <span>{wordLabel}</span>
                                <Volume2 className="size-3.5 opacity-70" aria-hidden />
                              </button>
                            );
                          })}
                        </div>

                        {/* Scenario Narrative Box */}
                        <div className="p-4 sm:p-5 rounded-2xl bg-secondary/50 border border-border flex items-start justify-between gap-3 shadow-wp-xs">
                          <p className="font-sans text-base sm:text-lg leading-relaxed text-foreground flex-1">
                            {renderHighlightedText(currentChunk.scenario)}
                          </p>
                          <button
                            type="button"
                            onClick={() => (isPlaying ? stop() : speak(currentChunk.scenario))}
                            aria-label={
                              isPlaying ? t("story.stopStoryAudio") : t("exercise.listenSentence")
                            }
                            aria-pressed={isPlaying}
                            className="size-11 min-h-[44px] min-w-[44px] rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer shadow-xs transition-opacity"
                          >
                            <Volume2 className="size-4" aria-hidden />
                          </button>
                        </div>

                        {/* Show a scene-specific visual when authored; retain the brief as
                            accessible context and a useful fallback when no image exists. */}
                        {currentChunk.imageBrief &&
                          (() => {
                            const supplied = getSuppliedSceneMedia(lessonId, currentChunk);
                            const normalize = (s: string) =>
                              s
                                .toLowerCase()
                                .replace(/['’]/g, "")
                                .replace(/[^a-z0-9]+/g, "-")
                                .replace(/^-+|-+$/g, "");
                            const targetNorm = normalize(currentChunk.check.expectedAnswer);
                            const matchingWord =
                              !currentChunk.imagePath && !currentChunk.imageReviewHold
                                ? words.find((w) => {
                                    const labelNorm = normalize(w.label);
                                    const idNorm = normalize(w.id);
                                    return (
                                      labelNorm === targetNorm ||
                                      idNorm === targetNorm ||
                                      w.label.toLowerCase() ===
                                        currentChunk.check.expectedAnswer.toLowerCase() ||
                                      w.id.toLowerCase() ===
                                        currentChunk.check.expectedAnswer.toLowerCase()
                                    );
                                  })
                                : undefined;
                            const candidateImagePath =
                              supplied?.imagePath ??
                              (currentChunk.imageReviewHold
                                ? undefined
                                : (currentChunk.imagePath ?? matchingWord?.img));
                            const effectiveImagePath = isReviewedImageHeld(
                              "usage-scene",
                              `scene-${currentChunk.chunkNumber}`,
                              currentChunk.scenario,
                              candidateImagePath,
                              lessonId
                            )
                              ? undefined
                              : candidateImagePath;
                            const isWordRef =
                              supplied?.imagePurpose === "word-reference" ||
                              currentChunk.imagePurpose === "word-reference" ||
                              Boolean(!currentChunk.imagePath && matchingWord);
                            const effectiveAlt =
                              supplied?.imageAlt ??
                              (isWordRef
                                ? !currentChunk.imagePath && matchingWord?.description
                                  ? matchingWord.description
                                  : (currentChunk.imageAlt ??
                                    matchingWord?.description ??
                                    currentChunk.imageBrief)
                                : (currentChunk.imageAlt ?? currentChunk.imageBrief));

                            return (
                              <figure className="relative overflow-hidden rounded-2xl border border-border/60 bg-muted/40">
                                {effectiveImagePath && !failedSceneImages[effectiveImagePath] ? (
                                  <QuestionImage
                                    reportContext={{
                                      kind: "scene",
                                      unitId: words[0]?.topic,
                                      wordId: `${lessonId}-scene-${currentChunk.chunkNumber}`,
                                      text: currentChunk.scenario,
                                    }}
                                    media={filterHeldSceneAlternatives(
                                      {
                                        imagePath: effectiveImagePath,
                                        imageAlt: effectiveAlt,
                                        imageFallbacks: supplied
                                          ? undefined
                                          : currentChunk.imageFallbacks,
                                        responsiveSources: supplied?.responsiveSources,
                                      },
                                      lessonId,
                                      `scene-${currentChunk.chunkNumber}`,
                                      currentChunk.scenario
                                    )}
                                    loading="eager"
                                    className="w-full max-h-[28dvh] object-contain"
                                    onExhausted={() =>
                                      setFailedSceneImages((current) => ({
                                        ...current,
                                        [effectiveImagePath]: true,
                                      }))
                                    }
                                  />
                                ) : (
                                  <div
                                    role="img"
                                    aria-label={t("story.imagePendingAria")}
                                    className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-secondary px-6 text-center text-muted-foreground"
                                  >
                                    <ImageOff className="size-8 text-primary" aria-hidden="true" />
                                    <span className="font-bold text-foreground">
                                      {t("story.imagePending")}
                                    </span>
                                    <span className="text-xs">
                                      {t("story.imagePendingDescription")}
                                    </span>
                                  </div>
                                )}
                                <figcaption className="p-3 text-xs text-muted-foreground">
                                  <span className="font-bold text-foreground">
                                    {t(
                                      isWordRef
                                        ? "story.vocabularyReference"
                                        : "story.chunkVisualBrief"
                                    )}
                                    :{" "}
                                  </span>
                                  <span lang="en" dir="ltr">
                                    {effectiveAlt}
                                  </span>
                                </figcaption>
                              </figure>
                            );
                          })()}

                        {/* Interactive Context Check Question */}
                        {currentChunk.check?.question && (
                          <div className="space-y-3 pt-3 border-t border-border/80">
                            <div className="flex items-center gap-2">
                              <span className="rounded-full bg-feedback-warning-surface px-2.5 py-0.5 text-xs font-bold text-feedback-warning-foreground">
                                {t("story.checkContext")}
                              </span>
                              <h4 data-question-prompt className="wp-question-prompt">
                                <ClozeText text={currentChunk.check.question} />
                              </h4>
                            </div>

                            <p className="text-xs text-muted-foreground">
                              {t("story.selectAnswer")}
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                              {chunkOptions.map((opt) => {
                                const isSelected = chunkAnswers[activeChunkIndex] === opt;
                                const isCorrectOption = opt === currentChunk.check.expectedAnswer;

                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => {
                                      if (answered) return;
                                      setChunkAnswers((prev) => ({
                                        ...prev,
                                        [activeChunkIndex]: opt,
                                      }));
                                      if (isCorrectOption) {
                                        playCorrectSound();
                                      } else {
                                        playIncorrectSound();
                                      }
                                      stop();
                                      speakFeedback({
                                        correct: isCorrectOption,
                                        targetLabel: currentChunk.check.expectedAnswer,
                                        chosenLabel: opt,
                                      });
                                    }}
                                    disabled={answered}
                                    className={`flex min-h-[48px] items-center justify-between px-4 py-2.5 rounded-xl border text-sm font-bold transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary ${
                                      answered
                                        ? isCorrectOption
                                          ? "bg-feedback-success-surface border-feedback-success text-feedback-success-foreground"
                                          : isSelected
                                            ? "bg-feedback-error-surface border-feedback-error text-feedback-error-foreground"
                                            : "bg-muted border-border text-muted-foreground"
                                        : "bg-wp-card border-border text-foreground hover:bg-secondary cursor-pointer"
                                    }`}
                                  >
                                    <span>{opt}</span>
                                    {answered && isCorrectOption && (
                                      <CheckCircle2
                                        className="size-4 text-feedback-success shrink-0"
                                        aria-hidden
                                      />
                                    )}
                                    {answered && isSelected && !isCorrectOption && (
                                      <XCircle
                                        className="size-4 text-feedback-error shrink-0"
                                        aria-hidden
                                      />
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Chunk Stepper Prev / Next Footer */}
                            <div className="flex items-center justify-between pt-2">
                              {activeChunkIndex > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => setActiveChunkIndex((i) => i - 1)}
                                  className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                                >
                                  <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden />
                                  <span>{t("story.previous")}</span>
                                </button>
                              ) : (
                                <div />
                              )}

                              {activeChunkIndex < usageData.usage.scenes.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() => setActiveChunkIndex((i) => i + 1)}
                                  className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold transition-opacity cursor-pointer shadow-xs"
                                >
                                  <span>
                                    {t("story.chunkLabel", {
                                      current: activeChunkIndex + 2,
                                      total: usageData.usage.scenes.length,
                                    })}
                                  </span>
                                  <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden />
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {usageData.usage.phrases.length > 0 && (
                  <section
                    aria-labelledby="usage-phrases-heading"
                    className="bg-wp-card border border-border rounded-3xl p-5 sm:p-6 shadow-wp-xs flex flex-col gap-4"
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-3">
                      <div className="flex items-center gap-2">
                        <BookOpen className="size-4 text-primary" aria-hidden />
                        <div>
                          <h3
                            id="usage-phrases-heading"
                            className="font-sans font-bold text-foreground text-sm sm:text-base"
                          >
                            {t("story.usagePhrasesTitle")}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {t("story.usagePhrasesDescription")}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-feedback-success/30 bg-feedback-success-surface px-2.5 py-1 text-[11px] font-bold text-feedback-success-foreground">
                        {t("story.usagePhraseApproved")}
                      </span>
                    </div>

                    <div id="usage-phrase-cards" className="grid gap-3 md:grid-cols-3">
                      {visiblePhrases.map((phrase) => (
                        <article
                          key={phrase.id}
                          className="flex flex-col gap-2 rounded-2xl border border-border bg-secondary/40 p-4"
                        >
                          {phrase.imagePath && (
                            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border/60 bg-wp-card">
                              <img
                                src={resolveAssetUrl(phrase.imagePath)}
                                alt={phrase.imageAlt || phrase.phrase}
                                className="size-full object-cover"
                                loading="lazy"
                              />
                            </div>
                          )}
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-bold text-foreground">{phrase.phrase}</h4>
                            <button
                              type="button"
                              onClick={() => speak(phrase.phrase)}
                              aria-label={t("story.usagePhraseListen", { phrase: phrase.phrase })}
                              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-wp-card text-primary hover:bg-secondary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
                            >
                              <Volume2 className="size-4" aria-hidden />
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <span className="w-fit rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-primary">
                              {t(`story.usagePhraseKinds.${phrase.kind}`)}
                            </span>
                            <span className="w-fit rounded-full border border-border bg-wp-card px-2 py-0.5 text-[11px] font-semibold text-foreground">
                              {phrase.cefrStage}
                            </span>
                            {phrase.slot === "optional-1" && (
                              <span className="w-fit rounded-full border border-feedback-warning-border bg-feedback-warning-surface px-2 py-0.5 text-[11px] font-semibold text-feedback-warning-foreground">
                                {t("story.usagePhraseOptional")}
                              </span>
                            )}
                          </div>
                          <p className="text-xs leading-relaxed text-foreground">
                            <strong>{t("story.usagePhraseMeaning")}:</strong> {phrase.meaning}
                          </p>
                          <p
                            lang="ar"
                            dir="rtl"
                            className="text-xs leading-relaxed text-foreground"
                          >
                            <strong>{t("story.usagePhraseArabic")}:</strong> {phrase.arabicMeaning}
                          </p>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs italic leading-relaxed text-muted-foreground flex-1 min-w-0">
                              <strong className="not-italic">
                                {t("story.usagePhraseExample")}:
                              </strong>{" "}
                              {phrase.example}
                            </p>
                            {phrase.example && (
                              <button
                                type="button"
                                onClick={() => speak(phrase.example)}
                                aria-label={`Listen to example: ${phrase.example}`}
                                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-wp-card text-primary hover:bg-secondary focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-primary"
                              >
                                <Volume2 className="size-4" aria-hidden />
                              </button>
                            )}
                          </div>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            <strong className="text-foreground">
                              {t("story.usagePhrasePattern")}:
                            </strong>{" "}
                            {phrase.pattern}
                          </p>
                        </article>
                      ))}
                    </div>
                    {phraseGroups.optional.length > 0 && (
                      <button
                        type="button"
                        aria-expanded={showOptionalPhrases}
                        aria-controls="usage-phrase-cards"
                        onClick={() => setShowOptionalPhrases((current) => !current)}
                        className="inline-flex min-h-[44px] w-fit items-center rounded-xl border border-primary/30 bg-secondary px-4 py-2 text-sm font-bold text-primary hover:bg-secondary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        {showOptionalPhrases
                          ? t("story.usagePhraseHideOptional")
                          : t("story.usagePhraseExploreOptional", {
                              level: phraseGroups.optional[0]?.cefrStage ?? "",
                            })}
                      </button>
                    )}
                    <span className="sr-only" aria-live="polite">
                      {showOptionalPhrases && phraseGroups.optional.length > 0
                        ? t("story.usagePhraseOptionalShown")
                        : ""}
                    </span>
                  </section>
                )}
              </div>
            ) : (
              /* Fallback to original Casual Dialogue */
              <div className="bg-wp-card border border-border rounded-3xl p-5 sm:p-6 shadow-wp-xs flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-border/60 pb-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="size-4 text-primary" />
                    <h3 className="font-sans font-bold text-foreground text-sm">
                      {t("story.dialogueTitle")}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const fullDialogue = dialogueLines
                        .map((d) => d.speaker + " says: " + d.text)
                        .join(". ");
                      speak(fullDialogue);
                    }}
                    className="flex min-h-11 items-center gap-1.5 rounded-xl border border-primary/20 bg-secondary px-3 py-1.5 font-sans text-xs font-bold text-primary hover:bg-secondary cursor-pointer"
                  >
                    <Play className="size-3.5" />
                    <span>{t("story.playDialogue")}</span>
                  </button>
                </div>

                {/* Dialogue bubbles */}
                <div className="flex flex-col gap-3">
                  {dialogueLines.map((line, idx) => (
                    <div
                      key={idx}
                      className={
                        "flex flex-col gap-1 " +
                        (line.speaker === "Alex" ? "items-start" : "items-end")
                      }
                    >
                      <span className="text-[11px] font-sans font-bold text-muted-foreground px-2">
                        {line.speaker}
                      </span>
                      <div
                        className={
                          "max-w-[85%] rounded-2xl px-4 py-3 text-sm font-sans leading-relaxed flex items-center gap-2.5 shadow-wp-xs " +
                          (line.speaker === "Alex"
                            ? "bg-secondary text-foreground rounded-ss-sm border border-border"
                            : "bg-primary text-primary-foreground rounded-se-sm")
                        }
                      >
                        <p className="flex-1">{line.text}</p>
                        <button
                          type="button"
                          onClick={() => speak(line.text)}
                          aria-label={"Play line by " + line.speaker}
                          className={
                            "size-11 rounded-lg flex items-center justify-center shrink-0 transition-opacity cursor-pointer " +
                            (line.speaker === "Alex"
                              ? "bg-wp-card text-primary border border-border"
                              : "bg-primary-foreground/15 text-primary-foreground")
                          }
                        >
                          <Volume2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-secondary border border-primary/20 rounded-2xl p-4 flex items-center gap-3.5 mt-2">
                  <div className="size-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                    <Sparkles className="size-5" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-sans font-bold text-foreground text-sm">
                      {t("story.spokenDrillTitle")}
                    </h4>
                    <p className="font-sans text-xs text-muted-foreground mt-0.5">
                      {t("story.spokenDrillDesc")}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── SECTION 4: 3-PASSAGE EXTENDED NARRATIVE STORY ──────────────── */}
        {activeSection === "story-tales" && (
          <div className="flex flex-col gap-4">
            {/* Story Header Banner */}
            <div className="bg-gradient-to-r from-primary/15 via-secondary to-primary/10 border border-primary/20 rounded-3xl p-5 sm:p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="size-8 rounded-xl bg-wp-amber/20 text-wp-amber-foreground flex items-center justify-center">
                    <Sparkles className="size-4" />
                  </span>
                  <div>
                    <span className="text-[11px] font-sans font-bold uppercase tracking-wider text-primary">
                      {t("story.extendedStoryBadge")}
                    </span>
                    <h3 className="font-sans font-black text-foreground text-lg sm:text-xl">
                      {storyBundle.themeTitle}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const fullStoryAudio = storyBundle.passages
                      .map((p) => p.title + ". " + p.text)
                      .join(". ");
                    if (isPlaying) stop();
                    else speak(fullStoryAudio);
                  }}
                  className={
                    "flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-full font-sans font-bold text-xs sm:text-sm shadow-sm transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary cursor-pointer " +
                    (isPlaying
                      ? "bg-wp-rose text-wp-text-on-rose motion-safe:animate-pulse"
                      : "bg-primary text-primary-foreground ")
                  }
                >
                  {isPlaying ? (
                    <>
                      <Square className="size-4 fill-current" />
                      <span>{t("story.stopStory")}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="size-4" />
                      <span>{t("story.playFullParts")}</span>
                    </>
                  )}
                </button>
              </div>
              <p className="font-sans text-xs text-muted-foreground leading-relaxed">
                {t("story.extendedStoryDesc")}
              </p>
            </div>

            {/* 3 Sequential Story Passages */}
            <div className="flex flex-col gap-4">
              {storyBundle.passages.map((passage, idx) => (
                <article
                  key={idx}
                  className="bg-wp-card border border-border rounded-3xl p-5 sm:p-6 shadow-wp-xs flex flex-col gap-3 hover:border-primary/30 transition-colors"
                >
                  <div className="flex items-center justify-between border-b border-border/60 pb-3 flex-wrap gap-2">
                    <div className="flex flex-col">
                      <span className="text-xs font-sans font-bold text-primary">
                        {passage.title}
                      </span>
                      {passage.titleArabic && (
                        <span
                          className="text-[11px] font-arabic font-semibold text-muted-foreground"
                          dir="rtl"
                        >
                          {passage.titleArabic}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {passage.textArabic && (
                        <button
                          type="button"
                          onClick={() => toggleTranslation(idx)}
                          aria-label={t("story.toggleArabicTranslation")}
                          className={
                            "flex items-center gap-1 px-2.5 py-1 min-h-[44px] rounded-xl font-sans font-semibold text-xs border transition-colors cursor-pointer " +
                            (expandedTranslations[idx]
                              ? "bg-secondary text-primary border-primary/30"
                              : "bg-secondary text-muted-foreground border-border hover:text-foreground")
                          }
                        >
                          <Languages className="size-3.5" />
                          <span>
                            {expandedTranslations[idx]
                              ? t("story.hideArabic")
                              : t("story.showArabic")}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => speak(passage.title + ". " + passage.text)}
                        aria-label={t("story.listenToPassage", { title: passage.title })}
                        className="size-11 min-h-[44px] min-w-[44px] rounded-xl bg-secondary text-primary border border-primary/20 hover:bg-secondary flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      >
                        <Volume2 className="size-4" />
                      </button>
                    </div>
                  </div>

                  {/* Story Text with Interactive Highlighted Chips */}
                  <p className="font-sans text-foreground text-sm sm:text-base leading-relaxed">
                    {renderHighlightedText(passage.text)}
                  </p>

                  {/* Optional Collapsible Arabic Translation */}
                  {expandedTranslations[idx] && passage.textArabic && (
                    <div
                      className="bg-secondary/60 border border-border rounded-2xl p-3.5 mt-1 animate-fadeIn"
                      dir="rtl"
                    >
                      <p className="font-arabic text-sm text-foreground leading-relaxed">
                        {passage.textArabic}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>

            {usageData && <LessonTransferPractice usage={usageData} />}
          </div>
        )}

        {/* ── SECTION 5: STORY & VOCABULARY MCQ QUIZ (INTERACTIVE CARD STEPPER) ─ */}
        {activeSection === "story-quiz" && (
          <div className="flex flex-col gap-4">
            {/* Quiz Banner & Overall Progress */}
            <div className="bg-wp-card border border-border rounded-3xl p-5 sm:p-6 shadow-wp-xs flex flex-col gap-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="size-10 rounded-2xl bg-secondary text-primary flex items-center justify-center shrink-0">
                    <HelpCircle className="size-5" />
                  </span>
                  <div>
                    <h3 className="font-sans font-black text-foreground text-base sm:text-lg">
                      {t("story.quizTitle")}
                    </h3>
                    <p className="font-sans text-xs text-muted-foreground">
                      {t("story.quizSubtitle")}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 bg-secondary px-3.5 py-1.5 rounded-xl border border-border">
                  <Award className="size-4 text-wp-amber-foreground" />
                  <span className="font-sans font-bold text-xs text-foreground">
                    {t("story.quizScore", { score, total: storyBundle.quiz.length })}
                  </span>
                </div>
              </div>

              {/* Question Navigation Dots / Indicator */}
              <div className="flex items-center gap-2 pt-2 border-t border-border/60">
                {storyBundle.quiz.map((q, qIndex) => {
                  const isAnswered = quizAnswers[q.id] !== undefined;
                  const isCurrent = activeQuizIndex === qIndex;
                  const isCorrect = isAnswered && quizAnswers[q.id] === q.correctIndex;

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setActiveQuizIndex(qIndex)}
                      aria-label={t("exercise.questionOf", {
                        current: qIndex + 1,
                        total: storyBundle.quiz.length,
                      })}
                      className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 font-sans text-xs font-bold transition-all cursor-pointer ${
                        isCurrent
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : isAnswered
                            ? isCorrect
                              ? "border-feedback-success-border bg-feedback-success-surface text-feedback-success-foreground"
                              : "border-feedback-error-border bg-feedback-error-surface text-feedback-error-foreground"
                            : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span>Q{qIndex + 1}</span>
                      {isAnswered && <Check className="size-3 stroke-[3]" aria-hidden />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Question Interactive Card */}
            {(() => {
              const currentQ = storyBundle.quiz[activeQuizIndex] || storyBundle.quiz[0];
              const selected = quizAnswers[currentQ.id];
              const isAnswered = selected !== undefined;
              const isCorrect = isAnswered && selected === currentQ.correctIndex;
              const isVocabQuestion = activeQuizIndex < 2;

              return (
                <div className="bg-wp-card border border-border rounded-3xl p-5 sm:p-6 shadow-wp-xs flex flex-col gap-4">
                  {/* Question Header */}
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-sans font-bold text-primary bg-secondary px-3 py-1 rounded-full border border-primary/20">
                      {t("exercise.questionOf", {
                        current: activeQuizIndex + 1,
                        total: storyBundle.quiz.length,
                      })}
                    </span>

                    <span className="text-xs font-sans font-bold text-muted-foreground bg-secondary px-2.5 py-1 rounded-full border border-border flex items-center gap-1">
                      {isVocabQuestion ? (
                        <>
                          <Sparkles className="size-3 text-wp-amber-foreground" />
                          <span>{t("story.vocabFocus")}</span>
                        </>
                      ) : (
                        <>
                          <BookOpen className="size-3 text-primary" />
                          <span>{t("story.storyComprehension")}</span>
                        </>
                      )}
                    </span>
                  </div>

                  <h4 className="font-sans font-bold text-foreground text-base sm:text-lg leading-snug">
                    <ClozeText text={currentQ.question} />
                  </h4>

                  {/* 4 Multiple Choice Option Buttons */}
                  <div className="grid grid-cols-1 gap-2.5 pt-1">
                    {currentQ.options.map((opt, optIdx) => {
                      let btnStyle =
                        "bg-secondary/70 border-border text-foreground hover:bg-secondary hover:border-primary/50";
                      if (isAnswered) {
                        if (optIdx === currentQ.correctIndex) {
                          btnStyle =
                            "bg-feedback-success-surface border-feedback-success text-feedback-success-foreground font-bold shadow-sm ring-1 ring-feedback-success-border";
                        } else if (optIdx === selected) {
                          btnStyle =
                            "bg-feedback-error-surface border-feedback-error text-feedback-error-foreground font-bold ring-1 ring-feedback-error-border";
                        } else {
                          btnStyle = "bg-muted border-border text-muted-foreground";
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => handleSelectQuizAnswer(currentQ.id, optIdx)}
                          className={`w-full text-start p-4 min-h-[52px] rounded-2xl border text-sm font-sans flex items-center justify-between gap-3 transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 outline-none ${btnStyle}`}
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <span className="size-7 rounded-full bg-wp-card border border-border flex items-center justify-center font-mono text-xs font-bold shrink-0">
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span className="leading-snug break-words">{opt}</span>
                          </div>
                          {isAnswered && optIdx === currentQ.correctIndex && (
                            <CheckCircle2 className="size-5 text-feedback-success shrink-0" />
                          )}
                          {isAnswered &&
                            optIdx === selected &&
                            optIdx !== currentQ.correctIndex && (
                              <XCircle className="size-5 text-wp-rose shrink-0" />
                            )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Context Explanation Callout */}
                  {isAnswered && (
                    <div className="bg-secondary/60 border border-border rounded-2xl p-4 flex flex-col gap-1.5 animate-fadeIn">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-sans font-bold text-foreground">
                          <Info className="size-4 text-primary" />
                          <span>
                            {isCorrect ? t("story.wellDone") : t("story.contextExplanation")}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => speak(currentQ.explanation)}
                          aria-label={t("story.listenToExplanation")}
                          className="size-11 min-h-[44px] min-w-[44px] rounded-lg bg-wp-card border border-border flex items-center justify-center text-primary hover:bg-secondary cursor-pointer"
                        >
                          <Volume2 className="size-3.5" />
                        </button>
                      </div>
                      <p className="font-sans text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        {currentQ.explanation}
                      </p>
                      {currentQ.explanationArabic && (
                        <p
                          className="font-arabic text-xs sm:text-sm text-muted-foreground mt-1 pt-1.5 border-t border-border/40 leading-relaxed"
                          dir="rtl"
                        >
                          {currentQ.explanationArabic}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Stepper Navigation Buttons for Questions */}
                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/60">
                    <button
                      type="button"
                      disabled={activeQuizIndex === 0}
                      onClick={() => setActiveQuizIndex((prev) => Math.max(0, prev - 1))}
                      className="px-4 py-2 min-h-[44px] rounded-xl font-sans font-bold text-xs bg-secondary text-foreground border border-border hover:bg-secondary/80 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1.5"
                    >
                      <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden />
                      <span>{t("story.prevQuestion")}</span>
                    </button>

                    {activeQuizIndex < storyBundle.quiz.length - 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setActiveQuizIndex((prev) =>
                            Math.min(storyBundle.quiz.length - 1, prev + 1)
                          )
                        }
                        className="px-5 py-2 min-h-[44px] rounded-xl font-sans font-bold text-xs bg-primary text-primary-foreground transition-opacity cursor-pointer flex items-center gap-1.5"
                      >
                        <span>{t("story.nextQuestion")}</span>
                        <ChevronRight className="size-4 rtl:rotate-180" aria-hidden />
                      </button>
                    ) : (
                      isQuizComplete && (
                        <span className="text-xs font-sans font-bold text-feedback-success flex items-center gap-1">
                          <CheckCircle2 className="size-4" />
                          <span>{t("story.allQuestionsAnswered")}</span>
                        </span>
                      )
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Quiz Results Card */}
            {isQuizComplete && (
              <div className="bg-wp-card border border-border rounded-3xl p-5 sm:p-6 shadow-wp-xs flex flex-col gap-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="size-12 rounded-2xl bg-feedback-success-surface text-feedback-success-foreground flex items-center justify-center">
                      <Award className="size-6" />
                    </div>
                    <div>
                      <h4 className="font-sans font-black text-foreground text-base sm:text-lg">
                        {t("story.quizComplete")}
                      </h4>
                      <p className="font-sans text-xs text-muted-foreground">
                        {t("story.quizCompleteDesc", {
                          score,
                          total: storyBundle.quiz.length,
                          percent: Math.round((score / storyBundle.quiz.length) * 100),
                        })}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setQuizAnswers({});
                      setActiveQuizIndex(0);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-secondary text-foreground border border-border font-sans font-semibold text-xs hover:bg-secondary/80 cursor-pointer"
                  >
                    <RotateCcw className="size-3.5" />
                    <span>{t("story.retakeQuiz")}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <WordInspectorModal
        word={inspectedWord}
        isOpen={!!inspectedWord}
        onClose={() => setInspectedWord(null)}
      />
    </ExerciseShell>
  );
});
