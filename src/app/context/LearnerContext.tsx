import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import type { AnswerAttempt } from "../types";
import { updateStreak, getLocalDateString } from "../../features/gamification/streak";
import {
  calculateSM2State,
  createInitialWordState,
  getBalancedMasteryCategory,
  normalizeWordLearningState,
  recordMasteryEvidence,
  type MasteryDimension,
  type WordLearningState,
} from "../../features/gamification/sm2";
import { calculateXPBreakdown, type XPBreakdown } from "../../features/gamification/xp";
import { getLearnerState, saveLearnerState, type LearnerMutation } from "../../lib/persistence/db";
import {
  enqueueLearnerWrite,
  flushLearnerWrites,
  resetLearnerWritesForTests,
} from "../../lib/persistence/learnerWrites";
import { specialistMutationSchema } from "../../lib/persistence/specialistProgress";
import { accessibilitySchema } from "../shared/accessibilitySchema";
import { recoveryCopy } from "../../i18n/recovery";
import { migrateWordMemory, wordMemoryKey, type ReviewWord } from "../learning/wordIdentity";
import {
  checkpointPronunciationLesson,
  completePronunciationLesson,
  migrateLegacyPronunciationProgress,
  type PronunciationProgress,
  type PronunciationSession,
} from "../learning/foundations/pronunciationProgress";
import {
  checkpointHadithLesson,
  completeHadithLesson,
  normalizeHadithProgress,
  type HadithConfidence,
  type HadithProgress,
} from "../learning/hadith/hadithProgress";
import type { HadithStageId } from "../learning/hadith/hadithCurriculumStages";
import {
  checkpointConversationUnit,
  completeConversationUnit,
  normalizeConversationProgress,
  saveConversationChallengeResponse,
  saveConversationChallengeTasks,
  saveConversationNotes,
  saveConversationQuizAttempt,
  recordConversationQuizResult,
  type ConversationProgress,
  type QuizAttempt as ConversationQuizAttempt,
} from "../learning/conversation/conversationProgress";
import type { ConversationStageId } from "../learning/conversation/conversationTypes";
import {
  checkpointBusinessUnit,
  canCompleteBusinessUnit,
  completeBusinessUnit,
  normalizeBusinessProgress,
  saveBusinessChecklist as applyBusinessChecklist,
  saveBusinessConfidence as applyBusinessConfidence,
  saveBusinessReflection as applyBusinessReflection,
  saveBusinessQuizAttempt,
  recordBusinessQuizResult,
  type BusinessProgress,
  type QuizAttempt as BusinessQuizAttempt,
} from "../learning/business/businessProgress";
import type { BusinessStageId } from "../learning/business/businessTypes";

export type MasteryLevel = 0 | 1 | 2 | 3;
export type LearnerGoal = "everyday" | "travel" | "work" | "school" | "conversation" | "kids";

export type ThemePreference = "system" | "light" | "dark";
export type LearnerExpression = "child" | "adult";

export type EnglishLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export interface LearnerPreferences {
  englishLevel: EnglishLevel;
  startingUnitId: string;
  dailyGoalMinutes: number;
  goal: LearnerGoal;
  theme: ThemePreference;
  expression: LearnerExpression;
}

export type TextSize = "standard" | "large" | "xlarge";
export type NumeralSystem = "western" | "arabic";

/**
 * Accessibility settings.
 *
 * Every one of these was previously a `useState` local to SettingsModal that
 * nothing read: the controls looked functional, moved when clicked, and did
 * absolutely nothing — and were discarded the moment the modal closed. They now
 * live in persisted state and are applied by real consumers.
 */
export type AccessibilityPreferences = import("zod").infer<typeof accessibilitySchema>;

export const DEFAULT_ACCESSIBILITY: AccessibilityPreferences = {
  textSize: "standard",
  highContrast: false,
  speechRate: 0.75,
  numeralSystem: "western",
  includeSpeaking: true,
  includeListening: true,
  includePronunciation: true,
  timedExercises: true,
  autoAdvance: false,
  spokenFeedback: true,
  reduceMotion: false,
  autoPlayAudio: true,
};

/** Root font-size multiplier per text-size step. */
export const TEXT_SIZE_SCALE: Record<TextSize, number> = {
  standard: 1,
  large: 1.25,
  xlarge: 1.5,
};

export interface LearnerProgressStats {
  xp: number;
  streak: number;
  lastStudiedDate: string | null;
  daysActive: number;
  sessionsCompleted: number;
  completedSessionIds: string[];
  streakFreezeAvailable?: number;
}

export interface SessionRecord {
  sessionId: string;
  completedAt: string;
  score: number;
  totalWords: number;
  /** Itemised XP actually credited for this session. */
  xp: XPBreakdown;
}

export interface LearnerStateSchema {
  version: number;
  preferences: LearnerPreferences;
  accessibility: AccessibilityPreferences;
  learnerProgress: LearnerProgressStats;
  wordMemory: Record<string, WordLearningState>;
  legacyWordMemory?: Record<string, WordLearningState>;
  sessionHistory: SessionRecord[];
  pronunciationProgress: PronunciationProgress;
  hadithProgress: HadithProgress;
  conversationProgress: ConversationProgress;
  businessProgress: BusinessProgress;
}

const STORAGE_KEY = "wordpix:learner:v2";

export const INITIAL_LEARNER_STATE: LearnerStateSchema = {
  version: 4,
  preferences: {
    englishLevel: "A1",
    startingUnitId: "numbers-counting",
    dailyGoalMinutes: 10,
    goal: "everyday",
    theme: "system",
    expression: "adult",
  },
  accessibility: DEFAULT_ACCESSIBILITY,
  learnerProgress: {
    xp: 0,
    streak: 0,
    lastStudiedDate: null,
    daysActive: 0,
    sessionsCompleted: 0,
    completedSessionIds: [],
    streakFreezeAvailable: 1,
  },
  wordMemory: {},
  sessionHistory: [],
  pronunciationProgress: {},
  hadithProgress: {},
  conversationProgress: {},
  businessProgress: {},
};

/** Shape of whatever came out of localStorage: unknown until validated. */
type PersistedShape = Partial<Record<keyof LearnerStateSchema | "foundationProgress", unknown>>;

export function migrateState(savedData: unknown): LearnerStateSchema {
  if (!savedData || typeof savedData !== "object") return INITIAL_LEARNER_STATE;

  const saved = savedData as PersistedShape;
  const rawMemory: Record<string, unknown> =
    saved.wordMemory && typeof saved.wordMemory === "object"
      ? (saved.wordMemory as Record<string, unknown>)
      : {};
  const normalizedMemory: Record<string, WordLearningState> = {};

  Object.keys(rawMemory).forEach((wordId) => {
    const val = rawMemory[wordId];
    if (val && typeof val === "object" && "wordId" in val) {
      normalizedMemory[wordId] = normalizeWordLearningState(
        typeof val.wordId === "string" ? val.wordId : wordId,
        val as Partial<WordLearningState>
      );
    } else if (typeof val === "number") {
      // Migrate legacy numeric mastery levels (1, 2, 3) to SM-2 WordLearningState
      const base = createInitialWordState(wordId);
      base.intervalDays = val === 3 ? 14 : val === 2 ? 6 : 1;
      base.mastery = val === 3 ? "strong" : val === 2 ? "familiar" : "learning";
      normalizedMemory[wordId] = base;
    }
  });

  const migratedMemory = migrateWordMemory(normalizedMemory);
  const savedAccessibility = accessibilitySchema.safeParse({
    ...DEFAULT_ACCESSIBILITY,
    ...((saved.accessibility as object) ?? {}),
  });
  return {
    version: 4,
    preferences: {
      englishLevel: (saved.preferences as Partial<LearnerPreferences>)?.englishLevel ?? "A1",
      startingUnitId:
        (saved.preferences as Partial<LearnerPreferences>)?.startingUnitId ?? "numbers-counting",
      dailyGoalMinutes: (saved.preferences as Partial<LearnerPreferences>)?.dailyGoalMinutes ?? 10,
      goal: (saved.preferences as Partial<LearnerPreferences>)?.goal ?? "everyday",
      theme: (saved.preferences as Partial<LearnerPreferences>)?.theme ?? "system",
      expression: (saved.preferences as Partial<LearnerPreferences>)?.expression ?? "adult",
    },
    accessibility: savedAccessibility.success ? savedAccessibility.data : DEFAULT_ACCESSIBILITY,
    learnerProgress: {
      ...INITIAL_LEARNER_STATE.learnerProgress,
      ...(saved.learnerProgress as Partial<LearnerProgressStats> | undefined),
    },
    wordMemory: migratedMemory.current,
    legacyWordMemory: {
      ...((saved.legacyWordMemory as Record<string, WordLearningState>) ?? {}),
      ...migratedMemory.legacy,
    },
    sessionHistory: Array.isArray(saved.sessionHistory)
      ? (saved.sessionHistory as SessionRecord[])
      : [],
    pronunciationProgress: migrateLegacyPronunciationProgress(
      saved.foundationProgress,
      saved.pronunciationProgress
    ),
    hadithProgress: normalizeHadithProgress(saved.hadithProgress),
    conversationProgress: normalizeConversationProgress(saved.conversationProgress),
    businessProgress: normalizeBusinessProgress(saved.businessProgress),
  };
}

const LEGACY_FOUNDATION_COMPLETION_KEY = "wordpix:foundation:completed";
const LEGACY_FOUNDATION_LAST_OPENED_KEY = "wordpix:foundation:last-opened";

interface LearnerContextType {
  state: LearnerStateSchema;
  addXP: (amount: number) => void;
  recordSessionCompletion: (
    sessionId: string,
    attempts: AnswerAttempt[],
    wordQueue: string[],
    unitId?: string,
    reviewItems?: ReviewWord[]
  ) => void;
  recordUnitAssessmentCompletion: (passed: boolean, unitWordIds: string[], unitId?: string) => void;
  recordPronunciationCompletion: (
    lessonId: string,
    scorePercent: number,
    currentStage: number
  ) => void;
  recordPronunciationCheckpoint: (
    lessonId: string,
    currentStage: number,
    session?: PronunciationSession
  ) => void;
  recordHadithCheckpoint: (
    lessonId: string,
    currentStage: number,
    completedStage?: HadithStageId,
    scorePercent?: number
  ) => void;
  recordHadithCompletion: (
    lessonId: string,
    scorePercent: number,
    confidence: HadithConfidence
  ) => void;
  checkpointConversation: (
    unitId: string,
    currentStage: number,
    completedStage?: ConversationStageId,
    quizScore?: number,
    voteOption?: string
  ) => void;
  recordConversationCompletion: (unitId: string) => void;
  saveConversationReflection: (unitId: string, notes: string) => void;
  saveConversationChallenge: (unitId: string, response: string) => void;
  saveConversationChallengeTasks: (unitId: string, tasks: string[]) => void;
  saveConversationQuizAttempt: (unitId: string, attempt: ConversationQuizAttempt) => void;
  recordConversationQuizResult: (
    unitId: string,
    score: number,
    total: number,
    attemptId: string,
    revision?: string
  ) => void;
  checkpointBusiness: (
    unitId: string,
    currentStage: number,
    completedStage?: BusinessStageId,
    quizScore?: number
  ) => void;
  recordBusinessCompletion: (unitId: string) => void;
  saveBusinessReflection: (unitId: string, promptId: string, text: string) => void;
  saveBusinessChecklist: (unitId: string, checklist: string[]) => void;
  saveBusinessConfidence: (unitId: string, rating: "not-yet" | "almost" | "ready") => void;
  saveBusinessQuizAttempt: (unitId: string, attempt: BusinessQuizAttempt) => void;
  recordBusinessQuizResult: (
    unitId: string,
    score: number,
    total: number,
    attemptId: string,
    revision?: string
  ) => void;
  setPreferences: (patch: Partial<LearnerPreferences>) => void;
  setAccessibility: (patch: Partial<AccessibilityPreferences>) => void;
  resetToZero: () => void;
}

const LearnerContext = createContext<LearnerContextType | undefined>(undefined);

type MutationType =
  | "update_preferences"
  | "update_accessibility"
  | "session_completed"
  | "assessment_completed"
  | "add_xp"
  | "reset";

let testStateCache: LearnerStateSchema | null = null;

export function __clearTestStateCache() {
  testStateCache = null;
  resetLearnerWritesForTests();
}

export async function persistLearnerStateBeforeCleanup(
  state: LearnerStateSchema,
  cleanupLegacyState: () => void,
  persist: (state: LearnerStateSchema) => Promise<boolean> = saveLearnerState
): Promise<boolean> {
  const saved = await persist(state);
  if (saved) cleanupLegacyState();
  return saved;
}

export function LearnerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LearnerStateSchema | null>(() => {
    if (typeof process !== "undefined" && process.env.NODE_ENV === "test") {
      return testStateCache || INITIAL_LEARNER_STATE;
    }
    if (typeof import.meta !== "undefined" && import.meta.env?.MODE === "test") {
      return testStateCache || INITIAL_LEARNER_STATE;
    }
    return null;
  });

  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  useEffect(() => {
    let mounted = true;
    async function load() {
      if (typeof process !== "undefined" && process.env.NODE_ENV === "test") return;
      if (typeof import.meta !== "undefined" && import.meta.env?.MODE === "test") return;

      try {
        let dbState = await getLearnerState();
        let loadedLegacyState = false;
        if (!dbState) {
          try {
            const ls = localStorage.getItem(STORAGE_KEY);
            if (ls) {
              dbState = migrateState(JSON.parse(ls));
              loadedLegacyState = true;
            }
          } catch (e) {
            console.warn("Legacy localStorage read failed", e);
          }
          if (!dbState) {
            dbState = INITIAL_LEARNER_STATE;
          }
        }

        dbState = migrateState(dbState);
        const persisted = await persistLearnerStateBeforeCleanup(dbState, () => {
          if (loadedLegacyState) localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(LEGACY_FOUNDATION_COMPLETION_KEY);
          localStorage.removeItem(LEGACY_FOUNDATION_LAST_OPENED_KEY);
        });
        if (!persisted) enqueueLearnerWrite(dbState, [], crypto.randomUUID());

        if (mounted) setState(dbState);
      } catch (err) {
        console.error("Failed to load state", err);
        if (mounted) setLoadFailed(true);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [loadAttempt]);

  useEffect(() => {
    const flush = () => {
      void flushLearnerWrites();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", flush);
      flush();
    };
  }, []);

  const updateStateAndPersist = useCallback(
    (
      updater: (prev: LearnerStateSchema) => {
        nextState: LearnerStateSchema;
        mutationType?: MutationType;
        mutationPayload?: unknown;
      }
    ) => {
      const changeId = crypto.randomUUID();
      setState((prev) => {
        if (!prev) return prev;
        const { nextState, mutationType, mutationPayload } = updater(prev);

        if (typeof process !== "undefined" && process.env.NODE_ENV === "test") {
          testStateCache = nextState;
        }
        if (typeof import.meta !== "undefined" && import.meta.env?.MODE === "test") {
          testStateCache = nextState;
        }

        if (nextState === prev) return prev;
        const mutations: LearnerMutation[] = [];
        if (mutationType && mutationPayload)
          mutations.push({ type: mutationType, payload: mutationPayload } as LearnerMutation);
        const tracks = ["pronunciation", "hadith", "conversation", "business"] as const;
        for (const track of tracks) {
          const field = `${track}Progress` as const;
          if (nextState[field] === prev[field]) continue;
          for (const [lessonId, record] of Object.entries(nextState[field])) {
            if (record === prev[field][lessonId]) continue;
            const previous = prev[field][lessonId];
            const payload = specialistMutationSchema.parse({
              track,
              lessonId,
              state: record,
              previousSessions: previous && "sessions" in previous ? previous.sessions : 0,
            });
            mutations.push({ type: "specialist_progress", payload });
          }
        }
        enqueueLearnerWrite(nextState, mutations, changeId);

        return nextState;
      });
    },
    []
  );

  const addXP = useCallback(
    (amount: number) => {
      if (amount <= 0) return;
      updateStateAndPersist((prev) => {
        const nextXp = prev.learnerProgress.xp + amount;
        return {
          nextState: {
            ...prev,
            learnerProgress: {
              ...prev.learnerProgress,
              xp: nextXp,
            },
          },
          mutationType: "add_xp",
          mutationPayload: { xp: nextXp },
        };
      });
    },
    [updateStateAndPersist]
  );

  const recordSessionCompletion = useCallback(
    (
      sessionId: string,
      attempts: AnswerAttempt[],
      wordQueue: string[],
      unitId?: string,
      reviewItems?: ReviewWord[]
    ) => {
      if (
        wordQueue.length === 0 ||
        attempts.length === 0 ||
        wordQueue.some((id) => !attempts.some((attempt) => attempt.wordId === id))
      )
        return;
      updateStateAndPersist((prev) => {
        if (prev.learnerProgress.completedSessionIds.includes(sessionId)) {
          return { nextState: prev };
        }

        const todayStr = getLocalDateString(new Date());

        const streakRes = updateStreak(
          {
            currentStreak: prev.learnerProgress.streak,
            lastActiveDate: prev.learnerProgress.lastStudiedDate,
            freezeAvailable: prev.learnerProgress.streakFreezeAvailable ?? 1,
          },
          new Date()
        );

        const isFirstSessionToday = prev.learnerProgress.lastStudiedDate !== todayStr;
        const correctAttempts = attempts.filter((a) => a.correct);
        const xpBreakdown = calculateXPBreakdown(
          correctAttempts.length,
          attempts.length,
          isFirstSessionToday ? streakRes.currentStreak : 0
        );
        const xpEarned = xpBreakdown.total;

        const wordAttempts: Record<
          string,
          {
            correct: number;
            total: number;
            dimensions: Partial<Record<MasteryDimension, { correct: number; total: number }>>;
          }
        > = {};
        attempts.forEach((a) => {
          if (!wordAttempts[a.wordId]) {
            wordAttempts[a.wordId] = { correct: 0, total: 0, dimensions: {} };
          }
          wordAttempts[a.wordId].total += 1;
          if (a.correct) wordAttempts[a.wordId].correct += 1;
          if (a.dimension) {
            const current = wordAttempts[a.wordId].dimensions[a.dimension] ?? {
              correct: 0,
              total: 0,
            };
            wordAttempts[a.wordId].dimensions[a.dimension] = {
              correct: current.correct + (a.correct ? 1 : 0),
              total: current.total + 1,
            };
          }
        });

        const updatedMemory = { ...prev.wordMemory };

        wordQueue.forEach((wordId) => {
          const perf = wordAttempts[wordId];
          const owner = reviewItems?.find((item) => item.wordId === wordId)?.unitId ?? unitId;
          const key = owner ? wordMemoryKey(owner, wordId) : wordId;
          const existingState = updatedMemory[key] || {
            ...createInitialWordState(wordId),
            ...(owner ? { unitId: owner } : {}),
          };

          if (!perf || perf.total === 0) {
            updatedMemory[key] = {
              ...existingState,
              exposures: existingState.exposures + 1,
              lastSeenAt: new Date().toISOString(),
            };
          } else {
            const accuracy = perf.correct / perf.total;
            const quality = accuracy >= 0.9 ? 5 : accuracy >= 0.7 ? 4 : accuracy >= 0.5 ? 3 : 1;
            let nextState = calculateSM2State(existingState, quality);
            Object.entries(perf.dimensions).forEach(([dimension, evidence]) => {
              if (!evidence) return;
              nextState = recordMasteryEvidence(
                nextState,
                dimension as MasteryDimension,
                evidence.correct,
                evidence.total
              );
            });
            updatedMemory[key] = {
              ...nextState,
              mastery: getBalancedMasteryCategory(nextState),
            };
          }
        });

        const newSessionRecord: SessionRecord = {
          sessionId,
          completedAt: new Date().toISOString(),
          score: correctAttempts.length,
          totalWords: wordQueue.length,
          xp: xpBreakdown,
        };

        const nextLearnerProgress = {
          ...prev.learnerProgress,
          xp: prev.learnerProgress.xp + xpEarned,
          sessionsCompleted: prev.learnerProgress.sessionsCompleted + 1,
          streak: streakRes.currentStreak,
          streakFreezeAvailable:
            streakRes.freezeAvailable ?? prev.learnerProgress.streakFreezeAvailable ?? 1,
          daysActive: isFirstSessionToday
            ? prev.learnerProgress.daysActive + 1
            : prev.learnerProgress.daysActive,
          lastStudiedDate: todayStr,
          completedSessionIds: [...prev.learnerProgress.completedSessionIds, sessionId],
        };

        const payload = {
          sessionId,
          completedAt: newSessionRecord.completedAt,
          score: newSessionRecord.score,
          totalWords: newSessionRecord.totalWords,
          xp: newSessionRecord.xp,
          learnerProgress: nextLearnerProgress,
          wordMemory: updatedMemory,
        };

        return {
          nextState: {
            ...prev,
            learnerProgress: nextLearnerProgress,
            wordMemory: updatedMemory,
            sessionHistory: [newSessionRecord, ...prev.sessionHistory].slice(0, 50),
          },
          mutationType: "session_completed",
          mutationPayload: payload,
        };
      });
    },
    [updateStateAndPersist]
  );

  const recordUnitAssessmentCompletion = useCallback(
    (passed: boolean, assessedWordIds: string[], unitId?: string) => {
      if (!passed) return;
      updateStateAndPersist((prev) => {
        const updatedMemory = { ...prev.wordMemory };
        const now = new Date();
        const reviewDate = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString();

        // A sampled checkpoint is evidence for the sampled objectives only.
        // Passing makes those items provisionally familiar; spaced retrieval,
        // not a one-off test, is what can promote them to strong.
        assessedWordIds.forEach((wordId) => {
          const key = unitId ? wordMemoryKey(unitId, wordId) : wordId;
          const existingState = updatedMemory[key] || {
            ...createInitialWordState(wordId),
            ...(unitId ? { unitId } : {}),
          };
          if (existingState.mastery === "strong") return;
          updatedMemory[key] = {
            ...existingState,
            exposures: existingState.exposures + 1,
            correctRecalls: existingState.correctRecalls + 1,
            currentStreak: existingState.currentStreak + 1,
            lastSeenAt: now.toISOString(),
            lastReviewedAt: now.toISOString(),
            nextReviewAt: reviewDate,
            mastery: "familiar",
            intervalDays: Math.max(3, existingState.intervalDays),
          };
        });

        const bonusXp = 25;
        const nextXp = prev.learnerProgress.xp + bonusXp;

        return {
          nextState: {
            ...prev,
            learnerProgress: {
              ...prev.learnerProgress,
              xp: nextXp,
            },
            wordMemory: updatedMemory,
          },
          mutationType: "assessment_completed",
          mutationPayload: { wordMemory: updatedMemory, xp: nextXp },
        };
      });
    },
    [updateStateAndPersist]
  );

  const recordPronunciationCompletion = useCallback(
    (lessonId: string, scorePercent: number, currentStage: number) => {
      updateStateAndPersist((prev) => {
        const bonus = scorePercent >= 80 ? 20 : 8;
        const nextXp = prev.learnerProgress.xp + bonus;
        return {
          nextState: {
            ...prev,
            pronunciationProgress: completePronunciationLesson(
              prev.pronunciationProgress,
              lessonId,
              scorePercent,
              currentStage
            ),
            learnerProgress: { ...prev.learnerProgress, xp: nextXp },
          },
          mutationType: "add_xp",
          mutationPayload: { xp: nextXp },
        };
      });
    },
    [updateStateAndPersist]
  );

  const recordPronunciationCheckpoint = useCallback(
    (lessonId: string, currentStage: number, session?: PronunciationSession) => {
      updateStateAndPersist((prev) => ({
        nextState: {
          ...prev,
          pronunciationProgress: checkpointPronunciationLesson(
            prev.pronunciationProgress,
            lessonId,
            currentStage,
            new Date(),
            session
          ),
        },
      }));
    },
    [updateStateAndPersist]
  );

  const recordHadithCheckpoint = useCallback(
    (
      lessonId: string,
      currentStage: number,
      completedStage?: HadithStageId,
      scorePercent?: number
    ) => {
      updateStateAndPersist((prev) => ({
        nextState: {
          ...prev,
          hadithProgress: checkpointHadithLesson(
            prev.hadithProgress,
            lessonId,
            currentStage,
            completedStage,
            scorePercent
          ),
        },
      }));
    },
    [updateStateAndPersist]
  );

  const recordHadithCompletion = useCallback(
    (lessonId: string, scorePercent: number, confidence: HadithConfidence) => {
      updateStateAndPersist((prev) => {
        const bonus = scorePercent >= 80 ? 20 : 8;
        const nextXp = prev.learnerProgress.xp + bonus;
        return {
          nextState: {
            ...prev,
            hadithProgress: completeHadithLesson(
              prev.hadithProgress,
              lessonId,
              scorePercent,
              confidence
            ),
            learnerProgress: { ...prev.learnerProgress, xp: nextXp },
          },
          mutationType: "add_xp",
          mutationPayload: { xp: nextXp },
        };
      });
    },
    [updateStateAndPersist]
  );

  const checkpointConversation = useCallback(
    (
      unitId: string,
      currentStage: number,
      completedStage?: ConversationStageId,
      quizScore?: number,
      voteOption?: string
    ) => {
      updateStateAndPersist((prev) => ({
        nextState: {
          ...prev,
          conversationProgress: checkpointConversationUnit(
            prev.conversationProgress,
            unitId,
            currentStage,
            completedStage,
            quizScore,
            voteOption
          ),
        },
      }));
    },
    [updateStateAndPersist]
  );

  const recordConversationCompletion = useCallback(
    (unitId: string) => {
      updateStateAndPersist((prev) => {
        if (prev.conversationProgress[unitId]?.status === "mastered") {
          return { nextState: prev };
        }
        const nextConversationProgress = completeConversationUnit(
          prev.conversationProgress,
          unitId
        );
        if (nextConversationProgress === prev.conversationProgress) {
          return { nextState: prev };
        }
        const bonus = 25;
        const nextXp = prev.learnerProgress.xp + bonus;
        return {
          nextState: {
            ...prev,
            conversationProgress: nextConversationProgress,
            learnerProgress: { ...prev.learnerProgress, xp: nextXp },
          },
          mutationType: "add_xp",
          mutationPayload: { xp: nextXp },
        };
      });
    },
    [updateStateAndPersist]
  );

  const saveConversationReflection = useCallback(
    (unitId: string, notes: string) => {
      updateStateAndPersist((prev) => ({
        nextState: {
          ...prev,
          conversationProgress: saveConversationNotes(prev.conversationProgress, unitId, notes),
        },
      }));
    },
    [updateStateAndPersist]
  );

  const saveConversationChallenge = useCallback(
    (unitId: string, response: string) => {
      updateStateAndPersist((prev) => ({
        nextState: {
          ...prev,
          conversationProgress: saveConversationChallengeResponse(
            prev.conversationProgress,
            unitId,
            response
          ),
        },
      }));
    },
    [updateStateAndPersist]
  );

  const saveConversationChallengeTasksCallback = useCallback(
    (unitId: string, tasks: string[]) => {
      updateStateAndPersist((prev) => ({
        nextState: {
          ...prev,
          conversationProgress: saveConversationChallengeTasks(
            prev.conversationProgress,
            unitId,
            tasks
          ),
        },
      }));
    },
    [updateStateAndPersist]
  );

  const saveConversationQuizAttemptCallback = useCallback(
    (unitId: string, attempt: ConversationQuizAttempt) => {
      updateStateAndPersist((prev) => ({
        nextState: {
          ...prev,
          conversationProgress: saveConversationQuizAttempt(
            prev.conversationProgress,
            unitId,
            attempt
          ),
        },
      }));
    },
    [updateStateAndPersist]
  );

  const recordConversationQuizResultCallback = useCallback(
    (
      unitId: string,
      score: number,
      total: number,
      attemptId: string,
      revision?: string
    ) => {
      updateStateAndPersist((prev) => ({
        nextState: {
          ...prev,
          conversationProgress: recordConversationQuizResult(
            prev.conversationProgress,
            unitId,
            score,
            total,
            attemptId,
            revision
          ),
        },
      }));
    },
    [updateStateAndPersist]
  );

  const checkpointBusiness = useCallback(
    (
      unitId: string,
      currentStage: number,
      completedStage?: BusinessStageId,
      quizScore?: number
    ) => {
      updateStateAndPersist((prev) => ({
        nextState: {
          ...prev,
          businessProgress: checkpointBusinessUnit(
            prev.businessProgress,
            unitId,
            currentStage,
            completedStage,
            quizScore
          ),
        },
      }));
    },
    [updateStateAndPersist]
  );

  const recordBusinessCompletion = useCallback(
    (unitId: string) => {
      updateStateAndPersist((prev) => {
        if (
          prev.businessProgress[unitId]?.status === "mastered" ||
          !canCompleteBusinessUnit(prev.businessProgress, unitId)
        ) {
          return { nextState: prev };
        }
        const nextBusinessProgress = completeBusinessUnit(prev.businessProgress, unitId);
        const bonus = 25;
        const nextXp = prev.learnerProgress.xp + bonus;
        return {
          nextState: {
            ...prev,
            businessProgress: nextBusinessProgress,
            learnerProgress: { ...prev.learnerProgress, xp: nextXp },
          },
          mutationType: "add_xp",
          mutationPayload: { xp: nextXp },
        };
      });
    },
    [updateStateAndPersist]
  );

  const saveBusinessReflection = useCallback(
    (unitId: string, promptId: string, text: string) => {
      updateStateAndPersist((prev) => ({
        nextState: {
          ...prev,
          businessProgress: applyBusinessReflection(prev.businessProgress, unitId, promptId, text),
        },
      }));
    },
    [updateStateAndPersist]
  );

  const saveBusinessChecklist = useCallback(
    (unitId: string, checklist: string[]) => {
      updateStateAndPersist((prev) => ({
        nextState: {
          ...prev,
          businessProgress: applyBusinessChecklist(prev.businessProgress, unitId, checklist),
        },
      }));
    },
    [updateStateAndPersist]
  );

  const saveBusinessConfidence = useCallback(
    (unitId: string, rating: "not-yet" | "almost" | "ready") => {
      updateStateAndPersist((prev) => ({
        nextState: {
          ...prev,
          businessProgress: applyBusinessConfidence(prev.businessProgress, unitId, rating),
        },
      }));
    },
    [updateStateAndPersist]
  );

  const saveBusinessQuizAttemptCallback = useCallback(
    (unitId: string, attempt: BusinessQuizAttempt) => {
      updateStateAndPersist((prev) => ({
        nextState: {
          ...prev,
          businessProgress: saveBusinessQuizAttempt(
            prev.businessProgress,
            unitId,
            attempt
          ),
        },
      }));
    },
    [updateStateAndPersist]
  );

  const recordBusinessQuizResultCallback = useCallback(
    (
      unitId: string,
      score: number,
      total: number,
      attemptId: string,
      revision?: string
    ) => {
      updateStateAndPersist((prev) => ({
        nextState: {
          ...prev,
          businessProgress: recordBusinessQuizResult(
            prev.businessProgress,
            unitId,
            score,
            total,
            attemptId,
            revision
          ),
        },
      }));
    },
    [updateStateAndPersist]
  );

  const setPreferences = useCallback(
    (patch: Partial<LearnerPreferences>) => {
      updateStateAndPersist((prev) => {
        const prefs = { ...prev.preferences, ...patch };
        return {
          nextState: { ...prev, preferences: prefs },
          mutationType: "update_preferences",
          mutationPayload: prefs,
        };
      });
    },
    [updateStateAndPersist]
  );

  const setAccessibility = useCallback(
    (patch: Partial<AccessibilityPreferences>) => {
      updateStateAndPersist((prev) => {
        const nextAcc = { ...prev.accessibility, ...patch };
        return {
          nextState: { ...prev, accessibility: nextAcc },
          mutationType: "update_accessibility",
          mutationPayload: nextAcc,
        };
      });
    },
    [updateStateAndPersist]
  );

  const resetToZero = useCallback(() => {
    updateStateAndPersist((prev) => {
      return {
        nextState: { ...INITIAL_LEARNER_STATE, accessibility: prev.accessibility },
        mutationType: "reset",
        mutationPayload: {},
      };
    });
  }, [updateStateAndPersist]);

  const value = useMemo<LearnerContextType>(() => {
    if (!state) {
      return {
        state: INITIAL_LEARNER_STATE,
        addXP,
        recordSessionCompletion,
        recordUnitAssessmentCompletion,
        recordPronunciationCompletion,
        recordPronunciationCheckpoint,
        recordHadithCheckpoint,
        recordHadithCompletion,
        checkpointConversation,
        recordConversationCompletion,
        saveConversationReflection,
        saveConversationChallenge,
        saveConversationChallengeTasks: saveConversationChallengeTasksCallback,
        saveConversationQuizAttempt: saveConversationQuizAttemptCallback,
        recordConversationQuizResult: recordConversationQuizResultCallback,
        checkpointBusiness,
        recordBusinessCompletion,
        saveBusinessReflection,
        saveBusinessChecklist,
        saveBusinessConfidence,
        saveBusinessQuizAttempt: saveBusinessQuizAttemptCallback,
        recordBusinessQuizResult: recordBusinessQuizResultCallback,
        setPreferences,
        setAccessibility,
        resetToZero,
      };
    }
    return {
      state,
      addXP,
      recordSessionCompletion,
      recordUnitAssessmentCompletion,
      recordPronunciationCompletion,
      recordPronunciationCheckpoint,
      recordHadithCheckpoint,
      recordHadithCompletion,
      checkpointConversation,
      recordConversationCompletion,
      saveConversationReflection,
      saveConversationChallenge,
      saveConversationChallengeTasks: saveConversationChallengeTasksCallback,
      saveConversationQuizAttempt: saveConversationQuizAttemptCallback,
      recordConversationQuizResult: recordConversationQuizResultCallback,
      checkpointBusiness,
      recordBusinessCompletion,
      saveBusinessReflection,
      saveBusinessChecklist,
      saveBusinessConfidence,
      saveBusinessQuizAttempt: saveBusinessQuizAttemptCallback,
      recordBusinessQuizResult: recordBusinessQuizResultCallback,
      setPreferences,
      setAccessibility,
      resetToZero,
    };
  }, [
    state,
    addXP,
    recordSessionCompletion,
    recordUnitAssessmentCompletion,
    recordPronunciationCompletion,
    recordPronunciationCheckpoint,
    recordHadithCheckpoint,
    recordHadithCompletion,
    checkpointConversation,
    recordConversationCompletion,
    saveConversationReflection,
    saveConversationChallenge,
    saveConversationChallengeTasksCallback,
    saveConversationQuizAttemptCallback,
    recordConversationQuizResultCallback,
    checkpointBusiness,
    recordBusinessCompletion,
    saveBusinessReflection,
    saveBusinessChecklist,
    saveBusinessConfidence,
    saveBusinessQuizAttemptCallback,
    recordBusinessQuizResultCallback,
    setPreferences,
    setAccessibility,
    resetToZero,
  ]);

  if (!state && loadFailed)
    return (
      <div
        role="alert"
        className="min-h-dvh flex flex-col items-center justify-center gap-4 bg-background p-6 text-foreground"
      >
        <p>{recoveryCopy.loadFailedEn}</p>
        <p lang="ar" dir="rtl">
          {recoveryCopy.loadFailedAr}
        </p>
        <button
          type="button"
          onClick={() => {
            setLoadFailed(false);
            setLoadAttempt((attempt) => attempt + 1);
          }}
          className="min-h-11 rounded-xl border border-primary px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {recoveryCopy.retry}
        </button>
      </div>
    );
  if (!state) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background text-muted-foreground">
        {recoveryCopy.loading}
      </div>
    );
  }

  return <LearnerContext.Provider value={value}>{children}</LearnerContext.Provider>;
}

const DEFAULT_FALLBACK_CONTEXT: LearnerContextType = {
  state: INITIAL_LEARNER_STATE,
  addXP: () => {},
  recordSessionCompletion: () => {},
  recordUnitAssessmentCompletion: () => {},
  recordPronunciationCompletion: () => {},
  recordPronunciationCheckpoint: () => {},
  recordHadithCheckpoint: () => {},
  recordHadithCompletion: () => {},
  checkpointConversation: () => {},
  recordConversationCompletion: () => {},
  saveConversationReflection: () => {},
  saveConversationChallenge: () => {},
  saveConversationChallengeTasks: () => {},
  saveConversationQuizAttempt: () => {},
  recordConversationQuizResult: () => {},
  checkpointBusiness: () => {},
  recordBusinessCompletion: () => {},
  saveBusinessReflection: () => {},
  saveBusinessChecklist: () => {},
  saveBusinessConfidence: () => {},
  saveBusinessQuizAttempt: () => {},
  recordBusinessQuizResult: () => {},
  setPreferences: () => {},
  setAccessibility: () => {},
  resetToZero: () => {},
};

export function useLearner() {
  const context = useContext(LearnerContext);
  return context ?? DEFAULT_FALLBACK_CONTEXT;
}
