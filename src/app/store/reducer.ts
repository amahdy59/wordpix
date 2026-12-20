import { readLessonResume } from "../lesson/lessonResume";
import type { Screen, Action, OnboardStep } from "../types";
import {
  COURSE_UNITS,
  DEFAULT_UNIT_ID,
  resolveGroup,
  resolveUnitForLesson,
} from "../data/courseCatalog";
import { CANONICAL_STAGE_COUNT, MAX_LESSON_STAGE_COUNT } from "../lesson/lessonSequence";

export const ONBOARD_STEPS: OnboardStep[] = ["splash", "language"];
export const TABBED_IDS: ReadonlySet<string> = new Set([
  "home",
  "learn",
  "explore",
  "library",
  "practice",
  "review",
  "skill-hub",
  "profile",
  "settings",
]);

export const STORAGE_KEY = "wordpix:learner-state:v4";

export function reducer(state: Screen, action: Action): Screen {
  if (action.type === "RESUME_LESSON") return readLessonResume(action.unitId) ?? state;
  if (action.type === "ONBOARD_NEXT") {
    if (state.id !== "onboarding") return state;
    if (state.step === "partners") return { id: "onboarding", step: "language" };
    if (state.step === "ready") return { id: "home" };
    const i = ONBOARD_STEPS.indexOf(state.step);
    return i < ONBOARD_STEPS.length - 1
      ? { id: "onboarding", step: ONBOARD_STEPS[i + 1] }
      : { id: "home" };
  }
  if (action.type === "ONBOARD_BACK") {
    if (state.id !== "onboarding") return state;
    if (state.step === "partners") return { id: "onboarding", step: "splash" };
    if (state.step === "ready") return { id: "onboarding", step: "language" };
    const i = ONBOARD_STEPS.indexOf(state.step);
    return i > 0 ? { id: "onboarding", step: ONBOARD_STEPS[i - 1] } : state;
  }
  if (action.type === "ONBOARD_GOTO") {
    return { id: "onboarding", step: action.step };
  }
  if (action.type === "GO") {
    if (action.to === "lesson-entry")
      return { id: "lesson-entry", unitId: action.unitId, returnTo: action.returnTo };
    if (action.to === "learning-materials")
      return {
        id: "learning-materials",
        unitId: action.unitId,
        area: action.area,
        nodeId: action.nodeId,
        returnTo: action.returnTo,
      };
    if (action.to === "skill-hub") return { id: "skill-hub" };
    if (action.to === "onboarding") return { id: "onboarding", step: "splash" };
    if (action.to === "lesson-complete") {
      if (state.id === "lesson") {
        return {
          id: "lesson-complete",
          mode: state.mode,
          sessionId: state.sessionId,
          lessonId: state.lessonId,
          unitId: state.unitId,
          wordQueue: state.wordQueue,
          attempts: state.attempts,
          reviewItems: state.reviewItems,
        };
      }
      return state;
    }
    // Normalise legacy "explore" dispatches to the canonical "learn" id.
    if (action.to === "explore") return { id: "learn" };
    return { id: action.to };
  }
  if (action.type === "OPEN_SKILL_EXERCISE") {
    return { id: "skill-exercise", exerciseId: action.exerciseId };
  }
  if (action.type === "GO_LEARN_WORDS") {
    return { id: "learn-words", lessonId: action.lessonId };
  }
  if (action.type === "OPEN_FIGMA_PRONUNCIATION") {
    return { id: "figma-pronunciation-lesson", lessonNumber: action.lessonNumber };
  }
  if (action.type === "OPEN_HADITH_LESSON") {
    return { id: "hadith-lesson", lessonId: action.lessonId };
  }
  if (action.type === "OPEN_CONVERSATION_LESSON") {
    return { id: "conversation-lesson", unitId: action.unitId, stage: action.stage };
  }
  if (action.type === "OPEN_BUSINESS_LESSON") {
    return { id: "business-lesson", unitId: action.unitId, stage: action.stage };
  }
  if (action.type === "START_LESSON") {
    let queue =
      action.wordQueue && action.wordQueue.length > 0
        ? action.wordQueue
        : resolveGroup(action.lessonId).wordIds;

    const mode = action.mode || "NEW_LESSON";

    if (mode === "PRE_LESSON_ASSESSMENT") {
      // Generate a 20-word queue by duplicating and shuffling the base queue
      const shuffled = [];
      while (shuffled.length < 20) {
        const pool = [...queue].sort(() => Math.random() - 0.5);
        shuffled.push(...pool);
      }
      queue = shuffled.slice(0, 20);
    }

    const sessionId = "sess_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
    const initialStep =
      action.initialStep !== undefined
        ? Math.max(0, Math.min(MAX_LESSON_STAGE_COUNT - 1, action.initialStep))
        : 0;

    return {
      id: "lesson",
      mode,
      sessionId,
      lessonId: action.lessonId,
      unitId: action.unitId,
      wordQueue: queue,
      step: initialStep,
      totalSteps: action.totalSteps,
      attempts: [],
      startedAt: new Date().toISOString(),
      reviewItems: action.reviewItems,
    };
  }
  if (action.type === "LESSON_SET_ITEM") {
    if (
      state.id !== "lesson" ||
      !state.wordQueue.includes(action.wordId) ||
      state.activeItemId === action.wordId
    )
      return state;
    return { ...state, activeItemId: action.wordId };
  }
  if (action.type === "LESSON_ATTEMPT") {
    if (state.id !== "lesson") return state;
    const wordId = action.wordId || state.wordQueue[0] || "bed";
    return {
      ...state,
      attempts: [
        ...state.attempts,
        {
          exerciseStep: state.step,
          wordId,
          correct: action.correct,
          answeredAt: new Date().toISOString(),
          dimension: action.dimension,
        },
      ],
    };
  }
  if (action.type === "LESSON_NEXT") {
    if (state.id !== "lesson") return state;
    const maxSteps = state.totalSteps ?? CANONICAL_STAGE_COUNT;
    if (state.step >= maxSteps - 1) {
      return {
        id: "lesson-complete",
        mode: state.mode,
        sessionId: state.sessionId,
        lessonId: state.lessonId,
        unitId: state.unitId,
        wordQueue: state.wordQueue,
        attempts: state.attempts,
        reviewItems: state.reviewItems,
      };
    }
    return { ...state, step: state.step + 1, activeItemId: undefined };
  }
  if (action.type === "LESSON_PREVIOUS") {
    if (state.id !== "lesson") return state;
    if (state.step === 0) {
      if (state.mode === "SMART_REVIEW" || state.mode === "SKILL_PRACTICE") {
        return { id: "practice" };
      }
      const unitId = state.unitId || resolveUnitForLesson(state.lessonId).id;
      return { id: "lesson-entry", unitId };
    }
    return { ...state, step: state.step - 1, activeItemId: undefined };
  }
  if (action.type === "LESSON_GOTO_STEP") {
    if (state.id !== "lesson") return state;
    const maxSteps = state.totalSteps ?? CANONICAL_STAGE_COUNT;
    if (action.step < 0 || action.step >= maxSteps) return state;
    if (action.step === state.step) return state;
    return { ...state, step: action.step, activeItemId: undefined };
  }
  return state;
}

let announceTimeout: ReturnType<typeof setTimeout> | null = null;

export function ariaLiveAnnounce(msg: string) {
  if (typeof document === "undefined") return;
  const el = document.getElementById("a11y-live-region");
  if (!el) return;

  if (announceTimeout !== null) {
    clearTimeout(announceTimeout);
  }

  // Clear identical announcements first so assistive technology registers a DOM mutation
  if (el.textContent === msg) {
    el.textContent = "";
  }

  announceTimeout = setTimeout(() => {
    el.textContent = msg;
    announceTimeout = null;
  }, 50);
}

export function describeScreen(
  screen: Screen,
  t: (key: string, options?: Record<string, string | number>) => string,
  lessonStageCount = CANONICAL_STAGE_COUNT
): string {
  switch (screen.id) {
    case "onboarding":
      return screen.step === "partners"
        ? `${t("app.title")}: ${t("onboarding.clientPortfolio")}`
        : `${t("app.title")}: ${screen.step}`;
    case "home":
      return t("nav.home");
    case "learn":
    case "explore": // @deprecated — normalised to "learn" by the reducer on next dispatch
      return t("nav.learn");
    case "library":
      return t("nav.library");
    case "practice":
      return t("nav.practice");
    case "review":
      return t("dashboard.review");
    case "profile":
      return t("nav.profile");
    case "settings":
      return t("settings.title");
    case "release-notes":
      return t("releaseNotes.pageTitle");
    case "lesson":
      return t("lesson.stageProgress", {
        current: screen.step + 1,
        total: screen.totalSteps ?? lessonStageCount,
      });
    case "lesson-complete":
      return t("lesson.sessionComplete");
    case "lesson-entry":
    case "learning-materials": {
      const unit = COURSE_UNITS[screen.unitId ?? DEFAULT_UNIT_ID] ?? COURSE_UNITS[DEFAULT_UNIT_ID];
      return unit.name;
    }
    case "learn-words":
      return t("nav.learn");
    case "skill-hub":
      return t("nav.practice");
    case "skill-exercise":
      return screen.exerciseId;
    case "pronunciation-curriculum":
      return t("pronunciation.curriculumTitle");
    case "figma-pronunciation-lesson":
      return t("pronunciation.badge", { current: screen.lessonNumber, total: 68 });
    case "hadith-curriculum":
      return t("hadith.curriculumTitle");
    case "hadith-lesson":
      return t("hadith.lessonProgress", {
        current: Number(screen.lessonId.match(/\d+$/)?.[0] ?? 1),
        total: 42,
      });
    case "conversation-curriculum":
      return "Conversation & Debate (B1–C2)";
    case "conversation-lesson":
      return `Conversation & Debate — ${screen.unitId}`;
    case "business-curriculum":
      return "Beyond Business English (B1–C2)";
    case "business-lesson":
      return `Business English — ${screen.unitId}`;
    default:
      return "";
  }
}
