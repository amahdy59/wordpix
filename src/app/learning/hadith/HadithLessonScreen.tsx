import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal, Sparkles } from "lucide-react";
import type { Action } from "../../types";
import { useI18n } from "../../../i18n";
import { useAudio } from "../../shared/useAudio";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "../../shared/DropdownMenu";
import { useLearner } from "../../context/LearnerContext";
import { HADITH_STAGE_IDS, HADITH_LESSONS, getHadithLesson } from "./hadithCurriculum";
import { FIGMA_HADITH_LESSONS } from "./figmaHadithCatalog";
import { getHadithAudioAssets, getHadithRecordedSource } from "./hadithAudioManifest";
import { HadithPractice } from "./HadithPractice";
import { getHadithExerciseSet } from "./hadithExerciseCatalog";
import type { HadithConfidence } from "./hadithProgress";
import { getParsedHadithStages } from "./hadithLessonContent";
import { HadithStageStepper } from "./HadithStageStepper";
import { HadithReadListenStage } from "./stages/HadithReadListenStage";
import { HadithVocabularyStage } from "./stages/HadithVocabularyStage";
import { HadithReviewStage } from "./stages/HadithReviewStage";
import { HadithWarmupStage } from "./stages/HadithWarmupStage";
import { HadithOverviewSummary } from "./stages/HadithOverviewStage";
import { useLessonProgress } from "../../shared/useLessonProgress";

interface Props {
  dispatch: React.Dispatch<Action>;
  lessonId: string;
}

const focusRing =
  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary";

export function HadithLessonScreen({ dispatch, lessonId }: Props) {
  const { t } = useI18n();
  const { state, recordHadithCheckpoint, recordHadithCompletion } = useLearner();

  // Normalize route IDs ("lesson-1" -> "hadith-01")
  const canonicalLessonId = /^lesson-(\d+)$/.test(lessonId)
    ? `hadith-${lessonId.slice("lesson-".length).padStart(2, "0")}`
    : lessonId;

  const lesson = getHadithLesson(canonicalLessonId) ?? FIGMA_HADITH_LESSONS[0];
  const savedProgress = state.hadithProgress[lesson.id];
  const { initialIndex } = useLessonProgress({
    stageIds: HADITH_STAGE_IDS,
    currentStage: savedProgress?.currentStage,
  });

  const [stageIndex, setStageIndex] = useState(initialIndex);
  const [confidence, setConfidence] = useState<HadithConfidence | null>(
    savedProgress?.confidence ?? null
  );
  const [confidenceError, setConfidenceError] = useState(false);
  const [practiceScore, setPracticeScore] = useState(savedProgress?.bestScorePercent ?? 0);

  const stage = HADITH_STAGE_IDS[stageIndex];
  const liveAnnouncement = `${t("hadith.stepOfTotal", { current: stageIndex + 1, total: HADITH_STAGE_IDS.length })}: ${t(
    `hadith.stageLabels.${stage}`
  )}`;
  const parsedStages = useMemo(() => getParsedHadithStages(lesson), [lesson]);
  const audioAssets = useMemo(() => getHadithAudioAssets(lesson.id), [lesson.id]);
  const exerciseSet = useMemo(() => getHadithExerciseSet(lesson.id), [lesson.id]);

  const [playbackRate, setPlaybackRate] = useState(0.85);
  const normalAudio = useAudio({
    lang: "en-US",
    rate: playbackRate,
    preferLocal: true,
  });
  const [activeTrack, setActiveTrack] = useState<"ar" | "en" | null>(null);
  const [isWarmupOpen, setIsWarmupOpen] = useState(false);
  const [assessmentAvailable, setAssessmentAvailable] = useState(false);

  const stageContainerRef = useRef<HTMLDivElement>(null);

  // Focus management: when stageIndex changes, shift focus to stage heading
  useEffect(() => {
    const heading = stageContainerRef.current?.querySelector<HTMLElement>("h2");
    if (heading) {
      heading.focus();
    }
  }, [stageIndex, stage, t]);

  const openLesson = (number: number) => {
    normalAudio.stop();
    dispatch({
      type: "OPEN_HADITH_LESSON",
      lessonId: `hadith-${String(number).padStart(2, "0")}`,
    });
  };

  const handleStageSelect = (index: number) => {
    normalAudio.stop();
    setActiveTrack(null);
    setConfidenceError(false);
    setStageIndex(index);
    recordHadithCheckpoint(lesson.id, index);
  };

  const goBack = () => {
    if (stageIndex > 0) {
      const prev = stageIndex - 1;
      normalAudio.stop();
      setActiveTrack(null);
      setConfidenceError(false);
      setStageIndex(prev);
      recordHadithCheckpoint(lesson.id, prev);
      return;
    }
    if (lesson.number > 1) {
      openLesson(lesson.number - 1);
    } else {
      dispatch({ type: "GO", to: "hadith-curriculum" });
    }
  };

  const goNext = () => {
    if (stageIndex < HADITH_STAGE_IDS.length - 1) {
      const nextStage = stageIndex + 1;
      normalAudio.stop();
      setActiveTrack(null);
      setConfidenceError(false);
      setStageIndex(nextStage);
      recordHadithCheckpoint(
        lesson.id,
        nextStage,
        stage === "practice" && !assessmentAvailable ? undefined : stage,
        stage === "practice" && exerciseSet && assessmentAvailable ? practiceScore : undefined
      );
      return;
    }

    // On final stage ("review"), confidence is required
    if (!confidence) {
      setConfidenceError(true);
      const section = document.getElementById("confidence-section");
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      section?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      section?.focus();
      return;
    }

    if (assessmentAvailable) {
      recordHadithCompletion(lesson.id, practiceScore, confidence);
    } else {
      // Unavailable media is neither an independent pass nor an incorrect attempt.
      recordHadithCheckpoint(lesson.id, stageIndex);
    }
    if (lesson.number < HADITH_LESSONS.length) {
      openLesson(lesson.number + 1);
    } else {
      dispatch({ type: "GO", to: "hadith-curriculum" });
    }
  };

  const reset = () => {
    normalAudio.stop();
    setActiveTrack(null);
    setStageIndex(0);
    setConfidence(null);
    setConfidenceError(false);
    setPracticeScore(0);
  };

  const playTrack = (track: "ar" | "en") => {
    if (!state.accessibility.includeListening || !normalAudio.isSupported) return;
    normalAudio.stop();
    setActiveTrack(track);
    const recorded = getHadithRecordedSource(lesson.id);
    const text = track === "ar" ? lesson.source.arabic : lesson.source.translation;
    const matches = track === "ar" ? recorded?.arabic === text : recorded?.translation === text;
    normalAudio.speak(
      text,
      track === "ar" ? "ar-SA" : "en-US",
      matches
        ? track === "ar"
          ? audioAssets?.arabic.objectKey
          : audioAssets?.translation.objectKey
        : undefined
    );
  };

  const scrollToHadithText = () => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const section = document.getElementById("hadith-read-listen-section");
    const heading = document.getElementById("stage-readlisten-heading");
    section?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    heading?.focus();
  };

  return (
    <div
      className="wp-lesson-session min-h-dvh w-full overflow-y-auto bg-background"
      aria-labelledby="hadith-title"
    >
      <div className="wp-container-shell wp-layout-gutter py-3 sm:py-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:gap-8">
          {/* Side-Rail Workspace on Desktop (lg+) / Compact Header on Mobile */}
          <aside className="wp-course-sidebar w-full lg:w-80 lg:shrink-0 lg:sticky lg:top-6 flex flex-col gap-4">
            {/* Top Action Bar */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => dispatch({ type: "GO", to: "hadith-curriculum" })}
                className={`inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-border bg-card px-3.5 font-bold text-foreground shadow-wp-xs transition-colors hover:bg-muted motion-safe:active:scale-[0.98] ${focusRing}`}
              >
                <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
                <span>{t("ux.backToCourse") || "Back to curriculum"}</span>
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger
                  ariaLabel={t("hadith.lessonDetails")}
                  title={t("hadith.lessonDetails")}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-bold text-foreground transition-colors hover:bg-muted ${focusRing}`}
                  icon={<SlidersHorizontal className="size-4" aria-hidden="true" />}
                >
                  <span className="sm:hidden">{t("hadith.lessonDetailsShort")}</span>
                  <span className="hidden sm:inline">{t("hadith.lessonDetails")}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-[calc(100vw-2rem)] max-w-sm sm:w-80 p-3"
                >
                  <div className="border-b border-border/60 pb-2 mb-2">
                    <p className="text-sm font-bold text-foreground">{t("hadith.lessonDetails")}</p>
                  </div>
                  <HadithOverviewSummary overview={parsedStages.overview} />
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    icon={<RotateCcw className="size-4" aria-hidden="true" />}
                    onClick={reset}
                  >
                    {t("hadith.resetLesson")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Lesson Context Card */}
            <div className="wp-course-context rounded-2xl border border-border bg-card p-4 shadow-wp-xs space-y-3">
              <header>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-semibold text-primary">
                    {t("hadith.badge", { number: lesson.number }) || `Hadith ${lesson.number} · B1`}
                  </p>
                  <p className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-bold text-muted-foreground">
                    {t("hadith.lessonProgress", {
                      current: lesson.number,
                      total: HADITH_LESSONS.length,
                    }) || `Lesson ${lesson.number} of ${HADITH_LESSONS.length}`}
                  </p>
                </div>
                {savedProgress && (
                  <p
                    className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-primary"
                    role="status"
                  >
                    <Check className="size-3" aria-hidden />
                    <span>{t("hadith.progressRestored") || "Saved progress restored"}</span>
                  </p>
                )}
                <h1
                  id="hadith-title"
                  lang="en"
                  dir="ltr"
                  className="mt-1 break-words text-lg sm:text-xl font-bold leading-tight text-foreground"
                >
                  {lesson.title}
                </h1>
              </header>

              <div className="wp-course-sticky pt-2 border-t border-border">
                {/* Accessible responsive lesson stepper */}
                <HadithStageStepper
                  currentStageIndex={stageIndex}
                  completedStages={savedProgress?.completedStages}
                  onSelectStage={handleStageSelect}
                />
              </div>
            </div>
          </aside>

          {/* Main Focus Stage: dedicated exclusively to reading/listening, vocabulary, context and practice */}
          <div
            ref={stageContainerRef}
            id="hadith-stage-panel"
            role="region"
            aria-label={t(`hadith.stageLabels.${stage}`)}
            className="flex-1 min-w-0 flex flex-col gap-6"
          >
            {stage === "read-listen" && (
              <div className="space-y-6">
                <section
                  className="rounded-3xl border border-border bg-card shadow-wp-xs overflow-hidden"
                  aria-label={t("ux.beforeReading") || "Before reading (optional)"}
                >
                  <button
                    type="button"
                    onClick={() => setIsWarmupOpen((open) => !open)}
                    aria-expanded={isWarmupOpen}
                    aria-controls="hadith-warmup-content"
                    className={`flex w-full min-h-[52px] items-center justify-between p-4 sm:p-5 text-start hover:bg-muted/30 transition-colors ${focusRing}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-9 items-center justify-center rounded-xl bg-secondary text-primary shrink-0">
                        <Sparkles className="size-4" aria-hidden />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-foreground">
                          {t("ux.beforeReading") || "Before reading (optional)"}
                        </h2>
                        <p className="text-xs sm:text-sm text-muted-foreground font-medium">
                          {t("hadith.pilot.warmup.eyebrow") || "Notice Before Reading · Key expressions"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-muted-foreground hidden sm:inline">
                        {isWarmupOpen ? t("action.collapse") || "Hide" : t("action.expand") || "Show"}
                      </span>
                      {isWarmupOpen ? (
                        <ChevronUp className="size-5 text-muted-foreground shrink-0" aria-hidden />
                      ) : (
                        <ChevronDown className="size-5 text-muted-foreground shrink-0" aria-hidden />
                      )}
                    </div>
                  </button>

                  {isWarmupOpen && (
                    <div id="hadith-warmup-content" className="border-t border-border p-4 sm:p-6">
                      <HadithWarmupStage
                        warmup={parsedStages.warmup}
                        onProceedToText={scrollToHadithText}
                      />
                    </div>
                  )}
                </section>
                <HadithReadListenStage
                  source={lesson.source}
                  onPlayAudio={playTrack}
                  audio={normalAudio}
                  playbackRate={playbackRate}
                  onRateChange={setPlaybackRate}
                  vocabularyLines={lesson.stages.vocabulary.text}
                  lessonNumber={lesson.number}
                  activeTrack={activeTrack}
                />
              </div>
            )}

            {stage === "vocabulary" && (
              <HadithVocabularyStage
                lines={lesson.stages.vocabulary.text}
                lessonNumber={lesson.number}
              />
            )}

            {stage === "practice" && exerciseSet && (
              <HadithPractice exerciseSet={exerciseSet} onScoreChange={setPracticeScore} onAssessmentAvailability={setAssessmentAvailable} />
            )}

            {stage === "review" && (
              <HadithReviewStage
                reviewItems={parsedStages.review}
                speakTask={parsedStages.speak}
                lessonTitle={lesson.title}
                translation={lesson.source.translation}
                confidence={confidence}
                practiceScore={assessmentAvailable ? practiceScore : undefined}
                lessonId={lesson.id}
                onSelectConfidence={(c) => {
                  setConfidence(c);
                  setConfidenceError(false);
                }}
                confidenceError={confidenceError}
              />
            )}

            {/* Keep bottom navigation in flow so it cannot obscure review controls.
              The compact course rail remains available at the top while scrolling. */}
            <div className="mt-3 border-t border-border bg-background py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              <div className="w-full grid grid-cols-1 min-[360px]:grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] items-stretch gap-2 sm:flex sm:items-center sm:justify-between">
                <div className="flex">
                  <button
                    type="button"
                    onClick={goBack}
                    className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-base font-bold text-foreground hover:bg-muted motion-safe:active:scale-[0.98] ${focusRing}`}
                  >
                    <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
                    <span>{t("hadith.previous") || "Previous"}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={goNext}
                  className={`inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2 text-base font-bold text-primary-foreground shadow-sm transition-all hover:bg-primary motion-safe:active:scale-[0.98] ${focusRing}`}
                >
                  <span>
                    {stageIndex === HADITH_STAGE_IDS.length - 1
                      ? lesson.number < HADITH_LESSONS.length
                        ? t("hadith.nextLesson") || "Next Hadith lesson"
                        : t("hadith.finishLesson") || "Finish lesson"
                      : t("hadith.continue") || "Continue"}
                  </span>
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
                </button>
              </div>
            </div>

            {/* Live Region for Screen Reader Stage Announcements */}
            <div className="sr-only" role="status" aria-live="polite">
              {liveAnnouncement}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
