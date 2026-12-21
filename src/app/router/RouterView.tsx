import { lazy, Suspense, useMemo, useCallback, useEffect, memo } from "react";
import { emitLearningEvent } from "../analytics/learningAnalytics";
import { motion } from "framer-motion";
import type { Screen, Action, TabId } from "../types";
import { resolveGroup, resolveUnitForLesson, DEFAULT_UNIT_ID } from "../data/courseCatalog";
import { getWords } from "../data/vocabulary";
import type { VocabularyItem } from "../data/lessons";
import { UnitVocabularyGate } from "./UnitVocabularyGate";
import { useI18n } from "../context/I18nContext";
import { useLearner } from "../context/LearnerContext";
import { LessonSessionContext } from "../shared/LessonSessionContext";
import { getLessonScaffolding } from "../lesson/lessonScaffolding";
import { AppShell } from "../shared/AppShell";
import { Button } from "../shared/Button";
import { FeedbackPanel } from "../shared/FeedbackPanel";
import { describeScreen, TABBED_IDS } from "../store/reducer";
import { NetworkStatusBanner } from "../shared/NetworkStatusBanner";
import { PersistenceStatus } from "../shared/PersistenceStatus";
import { unitWordMemory, reviewWordMemory } from "../learning/wordIdentity";

// Synchronous core onboarding screens
import { SplashWelcome } from "../onboarding/SplashWelcome";
import { PartnersWelcome } from "../onboarding/PartnersWelcome";
const LanguageSelect = lazy(() =>
  import("../onboarding/LanguageSelect").then((module) => ({ default: module.LanguageSelect }))
);
import { ReadyCelebration } from "../onboarding/ReadyCelebration";

// Synchronous core tab views (home is the default tab and stays eager)
import { HomeDashboard } from "../core/HomeDashboard";

// Non-default tabs are code-split so the initial bundle stays lean.
const LearningPath = lazy(() =>
  import("../core/LearningPath").then((m) => ({ default: m.LearningPath }))
);
const LibraryScreen = lazy(() =>
  import("../core/LibraryScreen").then((m) => ({ default: m.LibraryScreen }))
);
const ProfileStats = lazy(() =>
  import("../core/ProfileStats").then((m) => ({ default: m.ProfileStats }))
);
const ReleaseNotesPage = lazy(() =>
  import("../core/ReleaseNotesPage").then((m) => ({ default: m.ReleaseNotesPage }))
);
const SkillExerciseHub = lazy(() =>
  import("../core/SkillExerciseHub").then((m) => ({ default: m.SkillExerciseHub }))
);
const SettingsPage = lazy(() =>
  import("../core/SettingsPage").then((m) => ({ default: m.SettingsPage }))
);

// Lazy-loaded lesson and exercise screens
const ReviewMasteryReview = lazy(() =>
  import("../review/ReviewMasteryReview").then((m) => ({ default: m.ReviewMasteryReview }))
);
const LessonWorldEntry = lazy(() =>
  import("../lesson/LessonWorldEntry").then((m) => ({ default: m.LessonWorldEntry }))
);
const LearnWordsScreen = lazy(() =>
  import("../lesson/LearnWordsScreen").then((m) => ({ default: m.LearnWordsScreen }))
);
const LessonCompleteResults = lazy(() =>
  import("../lesson/LessonCompleteResults").then((m) => ({ default: m.LessonCompleteResults }))
);
const LearningMaterialsScreen = lazy(() =>
  import("../learning/LearningMaterialsScreen").then((m) => ({
    default: m.LearningMaterialsScreen,
  }))
);
const FigmaPronunciationLessonScreen = lazy(() =>
  import("../learning/foundations/FigmaPronunciationLessonScreen").then((m) => ({
    default: m.FigmaPronunciationLessonScreen,
  }))
);
const PronunciationCurriculumScreen = lazy(() =>
  import("../learning/foundations/PronunciationCurriculumScreen").then((m) => ({
    default: m.PronunciationCurriculumScreen,
  }))
);
const HadithLessonScreen = lazy(() =>
  import("../learning/hadith/HadithLessonScreen").then((m) => ({
    default: m.HadithLessonScreen,
  }))
);
const HadithCurriculumScreen = lazy(() =>
  import("../learning/hadith/HadithCurriculumScreen").then((m) => ({
    default: m.HadithCurriculumScreen,
  }))
);
const ConversationLessonScreen = lazy(() =>
  import("../learning/conversation/ConversationLessonScreen").then((m) => ({
    default: m.ConversationLessonScreen,
  }))
);
const ConversationCurriculumScreen = lazy(() =>
  import("../learning/conversation/ConversationCurriculumScreen").then((m) => ({
    default: m.ConversationCurriculumScreen,
  }))
);
const BusinessLessonScreen = lazy(() =>
  import("../learning/business/BusinessLessonScreen").then((m) => ({
    default: m.BusinessLessonScreen,
  }))
);
const BusinessCurriculumScreen = lazy(() =>
  import("../learning/business/BusinessCurriculumScreen").then((m) => ({
    default: m.BusinessCurriculumScreen,
  }))
);

const ExerciseListenRepeat = lazy(() =>
  import("../exercises/ExerciseListenRepeat").then((m) => ({ default: m.ExerciseListenRepeat }))
);
const ExerciseRecallMatch = lazy(() =>
  import("../exercises/ExerciseRecallMatch").then((m) => ({ default: m.ExerciseRecallMatch }))
);
const ExerciseContextGapFill = lazy(() =>
  import("../exercises/ExerciseContextGapFill").then((m) => ({ default: m.ExerciseContextGapFill }))
);
const ExerciseSentenceBuilder = lazy(() =>
  import("../exercises/ExerciseSentenceBuilder").then((m) => ({
    default: m.ExerciseSentenceBuilder,
  }))
);
const ExerciseQuickQuiz = lazy(() =>
  import("../exercises/ExerciseQuickQuiz").then((m) => ({ default: m.ExerciseQuickQuiz }))
);
const ExerciseStory = lazy(() =>
  import("../exercises/ExerciseStory").then((m) => ({ default: m.ExerciseStory }))
);
const ExerciseReadingContext = lazy(() =>
  import("../exercises/ExerciseReadingContext").then((m) => ({ default: m.ExerciseReadingContext }))
);

import { SKILL_EXERCISES } from "../exercises/registry";
import {
  buildInterleavedLessonPlan,
  type ExerciseStep,
  type InterleavedStep,
} from "../lesson/lessonSequence";
import { getAuthoredLessonContent } from "../exercises/content/authoredLessonContent";

const LoadingFallback = () => {
  const { t } = useI18n();
  useEffect(() => {
    const start = performance.now();
    return () => {
      emitLearningEvent({
        name: "route_timing",
        properties: { milliseconds: Math.round(performance.now() - start) },
      });
    };
  }, []);
  return (
    <div
      className="flex-1 w-full max-w-full flex flex-col gap-4 py-2"
      aria-live="polite"
      aria-label={t("app.loading")}
    >
      <span className="sr-only">{t("app.loading")}</span>

      {/* Skeleton Header */}
      <div className="flex flex-col gap-2 pb-3 border-b border-border/40">
        <div
          className="h-4 w-28 rounded-full bg-muted/70 motion-safe:animate-pulse"
          aria-hidden="true"
        />
        <div
          className="h-8 w-56 rounded-xl bg-muted motion-safe:animate-pulse"
          aria-hidden="true"
        />
      </div>

      {/* Skeleton Primary Card */}
      <div
        className="rounded-2xl border border-border/50 bg-card p-5 flex flex-col gap-3 motion-safe:animate-pulse"
        aria-hidden="true"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="h-5 w-32 rounded-full bg-muted" />
          <div className="h-5 w-20 rounded-full bg-muted" />
        </div>
        <div className="h-7 w-3/4 rounded-xl bg-muted mt-2" />
        <div className="h-4 w-full rounded-md bg-muted/60" />
        <div className="h-4 w-2/3 rounded-md bg-muted/60" />
        <div className="h-12 w-full rounded-2xl bg-muted mt-2" />
      </div>

      {/* Skeleton Secondary Row Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1" aria-hidden="true">
        <div className="h-28 rounded-2xl border border-border/40 bg-card/60 p-4 motion-safe:animate-pulse" />
        <div className="h-28 rounded-2xl border border-border/40 bg-card/60 p-4 motion-safe:animate-pulse" />
      </div>
    </div>
  );
};

export const SkipLink = () => {
  const { t } = useI18n();
  return (
    // Wrapped in a nav landmark: a skip link is navigation, and leaving it
    // bare left the one piece of page content that no landmark contained.
    <nav aria-label={t("app.skipToContent")}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:inline-flex focus:min-h-[44px] focus:min-w-[44px] focus:items-center focus:outline focus:outline-[3px] focus:outline-offset-2 focus:outline-primary bg-primary text-primary-foreground px-4 py-2 rounded-lg font-sans font-semibold text-sm z-50 motion-safe:transition-none"
      >
        {t("app.skipToContent")}
      </a>
    </nav>
  );
};

/**
 * In-context error panel with recovery actions. Replaces the old silent
 * redirect to the library: the learner is told what went wrong and can get
 * back to the learning path or home without losing their place.
 */
function RouteErrorPanel({
  title,
  description,
  dispatch,
}: {
  title: string;
  description: string;
  dispatch: React.Dispatch<Action>;
}) {
  const { t } = useI18n();
  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <FeedbackPanel
        tone="error"
        titleAs="h1"
        title={title}
        description={description}
        className="max-w-md"
        action={
          <>
            <Button
              size="lg"
              className="flex-1"
              onClick={() => dispatch({ type: "GO", to: "explore" })}
            >
              {t("router.backToPath")}
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="flex-1"
              onClick={() => dispatch({ type: "GO", to: "home" })}
            >
              {t("router.backToHome")}
            </Button>
          </>
        }
      />
    </div>
  );
}

type LessonScreen = Extract<Screen, { id: "lesson" }>;

function LessonRouteError({ dispatch }: { dispatch: React.Dispatch<Action> }) {
  const { t } = useI18n();
  return (
    <RouteErrorPanel
      title={t("router.lessonWordsMissingTitle")}
      description={t("router.lessonWordsMissingDesc")}
      dispatch={dispatch}
    />
  );
}

function UnknownSkillExerciseError({ dispatch }: { dispatch: React.Dispatch<Action> }) {
  const { t } = useI18n();
  return (
    <RouteErrorPanel
      title={t("router.exerciseMissingTitle")}
      description={t("router.exerciseMissingDesc")}
      dispatch={dispatch}
    />
  );
}

/** An empty list that keeps its identity, so a miss does not remount a drill. */
const NO_WORDS: VocabularyItem[] = [];

/**
 * One step of a lesson, and the words it drills.
 *
 * This is a component rather than a branch of `renderContent` because of one
 * line: the `useMemo` below. `getWords` builds a fresh array every call, and
 * calling it inline meant `words` arrived at each drill with a new identity on
 * every render of `RouterView` — which happens on every learner-state change,
 * including the XP and SRS writes that answering a question triggers.
 *
 * Downstream, every drill shuffles its options in a `useMemo` keyed on that
 * array. A new identity re-ran the shuffle, so the four picture cards
 * reordered underneath the learner at the moment they answered: the tick
 * landed on a card in a different place from the one they had touched, and the
 * next question's options had already moved before it was asked. Holding the
 * array still fixes that, and lets the memoised drills skip the re-render
 * entirely.
 *
 * Rendered inside `UnitVocabularyGate`, so the unit's words are in memory by
 * the time this runs and the lookup can stay synchronous.
 */
function LessonRoute({
  state,
  dispatch,
}: {
  state: LessonScreen;
  dispatch: React.Dispatch<Action>;
}) {
  const { state: learnerState } = useLearner();
  const isAssessment = state.mode === "UNIT_ASSESSMENT" || state.mode === "PRE_LESSON_ASSESSMENT";

  const { lessonId, wordQueue } = state;
  // Joined, not the array itself: `wordQueue` is rebuilt by the reducer on
  // every attempt, so depending on its identity would defeat the memo.
  const wordQueueKey = wordQueue.join("|");
  const activeGroupWords = useMemo(() => {
    // Resolve within the lesson's own unit. Word ids repeat across the
    // course — "mirror" belongs to fifteen units — so an unscoped lookup
    // can hand this drill another unit's photograph of the same thing.
    const lessonUnitId = state.unitId ?? resolveUnitForLesson(lessonId).id;
    const ids = wordQueueKey ? wordQueueKey.split("|") : [];
    const groupWords = state.reviewItems
      ? state.reviewItems.flatMap((item) => getWords([item.wordId], item.unitId))
      : getWords(ids, lessonUnitId);
    if (groupWords.length === ids.length && ids.length > 0) return groupWords;
    if (ids.length > 0) return NO_WORDS;
    const fallback = getWords(resolveGroup(lessonId).wordIds, lessonUnitId);
    return fallback.length > 0 ? fallback : NO_WORDS;
  }, [lessonId, wordQueueKey, state.unitId, state.reviewItems]);

  const interleavedPlan = useMemo(() => {
    if (isAssessment) {
      const assessmentStep: InterleavedStep = {
        stepIndex: 0,
        exercise: "quiz",
        wordIds: activeGroupWords.map((w) => w.id),
        chunkIndex: 0,
        totalChunks: 1,
        isSynthesis: true,
      };
      return [assessmentStep];
    }
    const ids = activeGroupWords.map((w) => w.id);
    return buildInterleavedLessonPlan(
      ids,
      learnerState.preferences.englishLevel,
      learnerState.accessibility.includeListening
    );
  }, [
    isAssessment,
    activeGroupWords,
    learnerState.preferences.englishLevel,
    learnerState.accessibility.includeListening,
  ]);

  const handleLessonNext = useCallback(() => {
    if (state.step >= interleavedPlan.length - 1) {
      dispatch({ type: "GO", to: "lesson-complete" });
    } else {
      dispatch({ type: "LESSON_NEXT" });
    }
  }, [state.step, interleavedPlan.length, dispatch]);

  const wrappedDispatch = useCallback(
    (action: Action) => {
      if (action.type === "LESSON_NEXT") {
        handleLessonNext();
      } else {
        dispatch(action);
      }
    },
    [handleLessonNext, dispatch]
  );

  const currentPlanStep = interleavedPlan[state.step];
  const stepWords = useMemo(() => {
    if (!currentPlanStep) return NO_WORDS;
    if (currentPlanStep.isSynthesis) return activeGroupWords;
    const wordIdSet = new Set(currentPlanStep.wordIds);
    const chunkWords = activeGroupWords.filter((w) => wordIdSet.has(w.id));
    return chunkWords.length > 0 ? chunkWords : activeGroupWords;
  }, [currentPlanStep, activeGroupWords]);

  const sessionContextValue = useMemo(
    () => ({
      sessionId: state.sessionId,
      unitId:
        state.reviewItems?.find((item) => item.wordId === (state.activeItemId ?? stepWords[0]?.id))
          ?.unitId ??
        state.unitId ??
        resolveUnitForLesson(state.lessonId).id,
      attempts: state.attempts,
      activeItemId: state.activeItemId,
      onActiveItem: (wordId: string) => dispatch({ type: "LESSON_SET_ITEM", wordId }),
      scaffolding: getLessonScaffolding(
        learnerState.preferences.englishLevel,
        stepWords.map((word) => word.id),
        state.reviewItems
          ? reviewWordMemory(learnerState.wordMemory, state.reviewItems)
          : unitWordMemory(
              learnerState.wordMemory,
              state.unitId ?? resolveUnitForLesson(state.lessonId).id
            )
      ),
      current: state.step + 1,
      total: interleavedPlan.length,
      nextExercise: interleavedPlan[state.step + 1]?.exercise ?? "complete",
      onExit: () =>
        state.mode === "SMART_REVIEW" || state.mode === "SKILL_PRACTICE"
          ? dispatch({ type: "GO", to: "practice" })
          : dispatch({
              type: "GO",
              to: "lesson-entry",
              unitId: state.unitId ?? resolveUnitForLesson(state.lessonId).id,
            }),
    }),
    [
      state.sessionId,
      state.reviewItems,
      state.activeItemId,
      state.unitId,
      state.lessonId,
      state.attempts,
      state.step,
      state.mode,
      stepWords,
      dispatch,
      learnerState.preferences.englishLevel,
      learnerState.wordMemory,
      interleavedPlan,
    ]
  );

  if (activeGroupWords.length === 0) {
    return <LessonRouteError dispatch={dispatch} />;
  }

  if (state.step >= interleavedPlan.length) {
    return (
      <LessonCompleteResults
        sessionId={state.sessionId}
        lessonId={state.lessonId}
        unitId={state.unitId}
        mode={state.mode}
        attempts={state.attempts}
        reviewItems={state.reviewItems}
        wordQueue={state.wordQueue}
        dispatch={dispatch}
      />
    );
  }

  const ex: ExerciseStep = currentPlanStep.exercise;
  const drillProps = {
    words: stepWords,
    step: state.step,
    lessonId: state.lessonId,
    dispatch: wrappedDispatch,
  };

  const renderExercise = () => {
    if (ex === "listen") return <ExerciseListenRepeat {...drillProps} />;
    if (ex === "recall") return <ExerciseRecallMatch {...drillProps} />;
    if (ex === "fill") {
      return <ExerciseContextGapFill {...drillProps} />;
    }
    if (ex === "builder") return <ExerciseSentenceBuilder {...drillProps} />;
    if (ex === "quiz") return <ExerciseQuickQuiz {...drillProps} />;
    if (ex === "story") {
      return getAuthoredLessonContent(lessonId) ? (
        <ExerciseReadingContext {...drillProps} />
      ) : (
        <ExerciseStory {...drillProps} />
      );
    }
    return null;
  };

  return (
    <LessonSessionContext.Provider value={sessionContextValue}>
      {renderExercise()}
    </LessonSessionContext.Provider>
  );
}

export interface RouterViewProps {
  state: Screen;
  dispatch: React.Dispatch<Action>;
}

export const RouterView = memo(function RouterView({ state, dispatch }: RouterViewProps) {
  const { t } = useI18n();
  // The learner state that used to be read here moved into `LessonRoute`,
  // which is the only branch that wanted it. Reading it at this level meant
  // every XP or streak write re-rendered the whole route tree.
  function renderContent() {
    if (state.id === "onboarding") {
      if (state.step === "splash") return <SplashWelcome dispatch={dispatch} />;
      if (state.step === "partners") return <PartnersWelcome dispatch={dispatch} />;
      if (state.step === "language") return <LanguageSelect dispatch={dispatch} />;
      if (state.step === "ready") return <ReadyCelebration dispatch={dispatch} />;
    }
    if (state.id === "home") return <HomeDashboard dispatch={dispatch} />;
    if (state.id === "learn" || state.id === "explore") return <LearningPath dispatch={dispatch} />;
    if (state.id === "library") return <LibraryScreen dispatch={dispatch} />;
    if (state.id === "practice") return <SkillExerciseHub dispatch={dispatch} />;
    if (state.id === "review") return <ReviewMasteryReview dispatch={dispatch} />;
    if (state.id === "profile") return <ProfileStats dispatch={dispatch} />;
    if (state.id === "settings") return <SettingsPage dispatch={dispatch} />;
    if (state.id === "release-notes") return <ReleaseNotesPage dispatch={dispatch} />;
    if (state.id === "lesson-entry")
      return (
        <LessonWorldEntry
          unitId={state.unitId ?? DEFAULT_UNIT_ID}
          dispatch={dispatch}
          returnTo={state.returnTo}
        />
      );
    if (state.id === "learn-words")
      return <LearnWordsScreen lessonId={state.lessonId} dispatch={dispatch} />;
    if (state.id === "learning-materials")
      return (
        <LearningMaterialsScreen
          key={state.unitId ?? DEFAULT_UNIT_ID}
          unitId={state.unitId ?? DEFAULT_UNIT_ID}
          area={state.area}
          nodeId={state.nodeId}
          returnTo={state.returnTo}
          dispatch={dispatch}
        />
      );
    if (state.id === "skill-hub") return <SkillExerciseHub dispatch={dispatch} />;
    if (state.id === "pronunciation-curriculum")
      return <PronunciationCurriculumScreen dispatch={dispatch} />;
    if (state.id === "figma-pronunciation-lesson")
      return (
        <FigmaPronunciationLessonScreen
          key={`lesson-${String(state.lessonNumber).padStart(2, "0")}`}
          lessonNumber={state.lessonNumber}
          dispatch={dispatch}
        />
      );
    if (state.id === "hadith-lesson")
      return (
        <HadithLessonScreen key={state.lessonId} lessonId={state.lessonId} dispatch={dispatch} />
      );
    if (state.id === "hadith-curriculum") return <HadithCurriculumScreen dispatch={dispatch} />;
    if (state.id === "conversation-lesson")
      return (
        <ConversationLessonScreen
          unitId={state.unitId}
          initialStage={state.stage}
          dispatch={dispatch}
        />
      );
    if (state.id === "conversation-curriculum")
      return <ConversationCurriculumScreen dispatch={dispatch} />;
    if (state.id === "business-lesson")
      return (
        <BusinessLessonScreen
          unitId={state.unitId}
          initialStage={state.stage}
          dispatch={dispatch}
        />
      );
    if (state.id === "business-curriculum") return <BusinessCurriculumScreen dispatch={dispatch} />;

    if (state.id === "skill-exercise") {
      const SkillExercise = SKILL_EXERCISES[state.exerciseId];
      if (!SkillExercise) return <UnknownSkillExerciseError dispatch={dispatch} />;
      return <SkillExercise dispatch={dispatch} />;
    }

    if (state.id === "lesson") return <LessonRoute state={state} dispatch={dispatch} />;
    if (state.id === "lesson-complete") {
      return (
        <LessonCompleteResults
          sessionId={state.sessionId}
          lessonId={state.lessonId}
          unitId={state.unitId}
          mode={state.mode}
          attempts={state.attempts}
          wordQueue={state.wordQueue}
          reviewItems={state.reviewItems}
          dispatch={dispatch}
        />
      );
    }
    return null;
  }

  const stateKey =
    state.id === "hadith-lesson"
      ? `${state.id}-${state.lessonId}`
      : state.id === "conversation-lesson"
        ? `${state.id}-${state.unitId}-${state.stage ?? "resume"}`
        : state.id === "business-lesson"
          ? `${state.id}-${state.unitId}-${state.stage ?? "resume"}`
          : state.id === "skill-exercise"
            ? `${state.id}-${state.exerciseId}`
            : state.id === "lesson-entry" || state.id === "learning-materials"
              ? `${state.id}-${state.unitId ?? DEFAULT_UNIT_ID}`
              : state.id + ("step" in state ? `-${state.step}` : "");
  // Route transitions render immediately with a short enter motion only: the
  // previous AnimatePresence mode="wait" held every navigation for a full exit
  // animation first, which read as latency on every tab switch.
  const animatedContent = (
    <motion.div
      key={stateKey}
      initial={{ y: 10 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
      className={
        TABBED_IDS.has(state.id) || state.id === "onboarding"
          ? "flex-1 flex flex-col w-full min-h-full"
          : "flex-1 flex flex-col w-full h-full min-h-0 overflow-hidden"
      }
    >
      <PersistenceStatus />
      <Suspense fallback={<LoadingFallback />}>
        <UnitVocabularyGate
          screen={state}
          fallback={<LoadingFallback />}
          onBackToPath={() => dispatch({ type: "GO", to: "learn" })}
        >
          {renderContent}
        </UnitVocabularyGate>
      </Suspense>
    </motion.div>
  );

  return (
    <>
      {state.id === "onboarding" && (
        <div className="min-h-dvh bg-secondary flex items-center justify-center p-0 md:p-8">
          <SkipLink />
          <main
            id="main-content"
            tabIndex={-1}
            className="wp-container-content min-h-dvh md:min-h-0 md:rounded-3xl md:overflow-hidden md:shadow-wp-md md:border md:border-border outline-none flex flex-col"
          >
            <div className="w-full px-4 pt-4 md:px-8">
              <NetworkStatusBanner />
            </div>
            {animatedContent}
          </main>
        </div>
      )}

      {TABBED_IDS.has(state.id) && (
        <>
          <SkipLink />
          <AppShell
            activeTab={
              (state.id === "review" || state.id === "skill-hub"
                ? "practice"
                : state.id === "explore"
                  ? "learn"
                  : state.id === "settings"
                    ? "profile"
                    : state.id) as TabId
            }
            dispatch={dispatch}
            pageTitle={
              state.id === "learn" || state.id === "explore"
                ? t("roadmap.title")
                : describeScreen(state, t)
            }
          >
            {animatedContent}
          </AppShell>
        </>
      )}

      {state.id === "learn-words" && (
        <div className="h-dvh max-h-dvh overflow-hidden bg-background flex flex-col">
          <SkipLink />
          <main
            id="main-content"
            tabIndex={-1}
            className="w-full flex-1 flex flex-col outline-none overflow-hidden"
          >
            <div className="w-full px-4 pt-4 lg:px-8">
              <NetworkStatusBanner />
            </div>
            {animatedContent}
          </main>
        </div>
      )}

      {state.id !== "onboarding" && !TABBED_IDS.has(state.id) && state.id !== "learn-words" && (
        <div className="h-dvh max-h-dvh overflow-hidden bg-background flex flex-col">
          <SkipLink />
          <main
            id="main-content"
            tabIndex={-1}
            className="w-full flex-1 flex flex-col outline-none overflow-hidden"
          >
            {animatedContent}
          </main>
        </div>
      )}
    </>
  );
});
