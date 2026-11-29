import { memo, useCallback, useMemo } from "react";
import { ArrowRight, RotateCcw, CheckCircle2, Library, BookOpen } from "lucide-react";
import { motion } from "framer-motion";
import type { Action } from "../types";
import { useProgress } from "../data/progress";
import { COURSE_UNITS, LEARNING_PATH_UNIT_IDS } from "../data/courseCatalog";
import { recommendPathUnit } from "../learning/recommendPathUnit";
import { getUnitCurriculumDesign } from "../learning/curriculumModel";
import { getLocalDateString } from "../../features/gamification/streak";

import { useI18n } from "../context/I18nContext";
import { useAccessibility, formatNumber } from "../shared/useAccessibilityPreferences";
import { useLearner } from "../context/LearnerContext";
import { PageContainer } from "../shared/PageContainer";
import { Section } from "../shared/Section";
import { Card } from "../shared/Card";
import { Badge } from "../shared/Badge";
import { ProgressBar } from "../shared/ProgressBar";
import { LearnerAvatar } from "../shared/LearnerAvatar";
import { staggerContainer, staggerItem } from "../shared/animations";

import { getReviewSchedule } from "../review/reviewSchedule";
import { useReviewDate } from "../shared/useReviewDate";
import { DEFAULT_REVIEW_SESSION_SIZE, reviewSessionAction } from "../review/startReview";
import { getWordMemory } from "../learning/wordIdentity";

interface Props {
  dispatch: React.Dispatch<Action>;
}

function getGreetingKey(hour: number): string {
  if (hour < 12) return "dashboard.greetingMorning";
  if (hour < 18) return "dashboard.greetingAfternoon";
  return "dashboard.greetingEvening";
}

export const HomeDashboard = memo(function HomeDashboard({ dispatch }: Props) {
  const { progress } = useProgress();
  const { state: learnerState } = useLearner();

  const { t } = useI18n();
  const { accessibility } = useAccessibility();
  const num = useCallback(
    (v: number) => formatNumber(v, accessibility.numeralSystem),
    [accessibility.numeralSystem]
  );
  const greeting = t(getGreetingKey(new Date().getHours()));

  const activeUnit =
    recommendPathUnit(
      LEARNING_PATH_UNIT_IDS.map((id) => COURSE_UNITS[id]),
      learnerState.preferences.startingUnitId,
      progress.wordMemory
    ) ?? COURSE_UNITS[LEARNING_PATH_UNIT_IDS[0]];
  const activeLesson =
    activeUnit.groups.find((group) =>
      group.wordIds.some(
        (id) => getWordMemory(progress.wordMemory, id, activeUnit.id)?.mastery !== "strong"
      )
    ) ?? activeUnit.groups[0];
  const lessonWordsSeen = useMemo(
    () =>
      activeLesson.wordIds.filter((wordId) =>
        Boolean(getWordMemory(progress.wordMemory, wordId, activeUnit.id))
      ).length,
    [activeLesson.wordIds, activeUnit.id, progress.wordMemory]
  );
  const remainingWords = useMemo(
    () =>
      activeLesson.wordIds.filter(
        (wordId) =>
          (getWordMemory(progress.wordMemory, wordId, activeUnit.id)?.mastery ?? "new") !== "strong"
      ).length,
    [activeLesson.wordIds, activeUnit.id, progress.wordMemory]
  );
  const estimatedMinutes = Math.max(2, Math.ceil(Math.max(1, Math.min(5, remainingWords)) * 0.75));
  const reviewDate = useReviewDate();
  const { due: dueWords, overdue: overdueWords } = useMemo(
    () => getReviewSchedule(progress.wordMemory, reviewDate),
    [progress.wordMemory, reviewDate]
  );
  const hasLearningHistory =
    learnerState.learnerProgress.sessionsCompleted > 0 ||
    Object.keys(progress.wordMemory).length > 0;
  const todayStr = getLocalDateString(reviewDate);

  const todayReviewedCount = useMemo(() => {
    let count = 0;
    Object.values(progress.wordMemory).forEach((w) => {
      if (w.lastReviewedAt) {
        const lastStr = getLocalDateString(new Date(w.lastReviewedAt));
        if (lastStr === todayStr) count++;
      }
    });
    return count;
  }, [progress.wordMemory, todayStr]);

  // A transparent suggestion derived from the chosen time budget, not a second fixed goal.
  const dailyWordTarget = Math.max(3, Math.round(progress.dailyGoalMinutes / 0.75));
  const dailyTargetPct = Math.min(100, Math.round((todayReviewedCount / dailyWordTarget) * 100));
  const isDailyTargetMet = todayReviewedCount >= dailyWordTarget;

  const activeSpecialistTrack = useMemo(() => {
    type Candidate = {
      route:
        | "pronunciation-curriculum"
        | "hadith-curriculum"
        | "conversation-curriculum"
        | "business-curriculum";
      title: string;
      progressText: string;
      actionLabel: string;
      progressPercent: number;
      latestUpdatedAt: number;
    };
    const candidates: Candidate[] = [];
    const inspectTrack = (
      records: Record<string, { status?: string; updatedAt?: string }> | undefined,
      total: number,
      route: Candidate["route"],
      title: string,
      progressText: (completed: number) => string,
      actionLabel: string
    ) => {
      if (!records) return;
      const entries = Object.values(records);
      if (entries.length === 0) return;
      let latestUpdatedAt = 0;
      let completed = 0;
      for (const entry of entries) {
        if (entry.status === "mastered") completed += 1;
        const parsed = entry.updatedAt ? Date.parse(entry.updatedAt) : 0;
        if (Number.isFinite(parsed) && parsed > latestUpdatedAt) latestUpdatedAt = parsed;
      }
      candidates.push({
        route,
        title,
        progressText: progressText(completed),
        actionLabel,
        progressPercent: Math.round((completed / total) * 100),
        latestUpdatedAt,
      });
    };

    if (accessibility.includePronunciation !== false) {
      inspectTrack(
        learnerState.pronunciationProgress,
        68,
        "pronunciation-curriculum",
        t("pronunciation.curriculumTitle"),
        (completed) => t("help.completed", { completed: num(completed), total: num(68) }),
        t("pronunciation.viewCurriculum")
      );
    }
    inspectTrack(
      learnerState.hadithProgress,
      42,
      "hadith-curriculum",
      t("hadith.curriculumTitle"),
      (completed) => t("help.completed", { completed: num(completed), total: num(42) }),
      t("hadith.viewCurriculum")
    );
    inspectTrack(
      learnerState.conversationProgress,
      40,
      "conversation-curriculum",
      t("conversation.title"),
      (completed) =>
        t("conversation.completedUnits", { completed: num(completed), total: num(40) }),
      t("conversation.exploreUnits")
    );
    inspectTrack(
      learnerState.businessProgress,
      40,
      "business-curriculum",
      t("business.title"),
      (completed) => t("business.completedUnits", { completed: num(completed), total: num(40) }),
      t("business.exploreUnits")
    );

    candidates.sort((a, b) => b.latestUpdatedAt - a.latestUpdatedAt);
    return candidates[0] ?? null;
  }, [
    accessibility.includePronunciation,
    learnerState.businessProgress,
    learnerState.conversationProgress,
    learnerState.hadithProgress,
    learnerState.pronunciationProgress,
    num,
    t,
  ]);

  return (
    <PageContainer size="content">
      {/* Top Learner Greeting & Header Actions */}
      <header className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="relative size-12 lg:size-14 shrink-0 rounded-full overflow-hidden border-2 border-primary/20 shadow-wp-xs">
            <LearnerAvatar />
          </div>
          <div className="min-w-0">
            <h1 className="font-sans font-bold text-foreground text-xl lg:text-2xl leading-tight">
              {t("dashboard.welcomeLearner", { greeting })}
            </h1>
            <p className="font-sans font-medium text-muted-foreground text-sm lg:text-base mt-0.5">
              {t("dashboard.levelGoal", {
                level: progress.englishLevel,
                goal: num(progress.dailyGoalMinutes),
              })}
            </p>
          </div>
        </div>
      </header>

      {/* Main Content: one column beside the compact desktop shell, then split once space allows. */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid w-full grid-cols-1 gap-4 mt-2 sm:gap-5 xl:grid-cols-12"
      >
        {/* LEFT COLUMN: Main Learning Loop */}
        <div className="flex flex-col gap-4 xl:col-span-7">
          {/* SECTION 1: TODAY'S LESSON */}
          <motion.div variants={staggerItem}>
            <Section id="section-today" title={t("dashboard.today")}>
              <Card variant="primary">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-sans font-semibold text-sm text-primary bg-secondary border border-primary/20 px-3 py-1 rounded-full">
                    {t("dashboard.unitEstimate", {
                      unit: activeUnit.name,
                      min: num(estimatedMinutes),
                    })}
                  </span>
                  <span className="font-sans text-sm font-bold text-muted-foreground">
                    {lessonWordsSeen > 0
                      ? t("dashboard.wordsOfTotal", {
                          current: num(lessonWordsSeen),
                          total: num(activeLesson.wordIds.length),
                        })
                      : t("learn.recommended")}
                  </span>
                </div>

                <div>
                  <h2 className="font-sans font-bold text-foreground text-2xl lg:text-3xl mt-4">
                    {activeUnit.name}
                  </h2>
                  <p
                    lang="en"
                    dir="ltr"
                    className="mt-2 text-base text-muted-foreground leading-relaxed"
                  >
                    {getUnitCurriculumDesign(activeUnit).outcome}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3 mt-4">
                  <motion.button
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: "GO",
                        to: "lesson-entry",
                        unitId: activeUnit.id,
                        returnTo: "home",
                      })
                    }
                    className="flex-1 w-full bg-primary rounded-2xl py-3 sm:py-3.5 font-sans font-bold text-primary-foreground text-sm sm:text-base min-h-[48px] sm:min-h-[52px] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary shadow-wp-xs transition-colors flex items-center justify-center gap-2"
                  >
                    <BookOpen className="size-5 shrink-0" />
                    <span>
                      {lessonWordsSeen > 0
                        ? t("dashboard.todayContinue", {
                            title: activeUnit.name,
                          })
                        : t("dashboard.todayStart", {
                            title: activeUnit.name,
                          })}
                    </span>
                    <ArrowRight className="size-5 shrink-0 rtl:rotate-180" />
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: "GO",
                        to: "learning-materials",
                        unitId: activeUnit.id,
                        area: "reference",
                        returnTo: "home",
                      })
                    }
                    title={t("dashboard.studyGuideAria", { unit: activeUnit.name })}
                    aria-label={t("dashboard.studyGuideAria", { unit: activeUnit.name })}
                    className="w-full sm:w-auto px-4 py-2 border border-border bg-card text-foreground hover:bg-secondary hover:border-primary/40 rounded-2xl font-sans font-semibold text-sm sm:text-base min-h-[44px] sm:min-h-[52px] flex items-center justify-center gap-2 transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Library className="size-4 shrink-0" />
                    <span>{t("dashboard.studyGuide")}</span>
                  </motion.button>
                </div>
              </Card>
            </Section>
          </motion.div>

          {activeSpecialistTrack && (
            <motion.div variants={staggerItem}>
              <Card>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="font-sans font-bold text-foreground text-lg">
                      {activeSpecialistTrack.title}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {activeSpecialistTrack.progressText}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: "GO", to: activeSpecialistTrack.route })}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-primary/20 bg-secondary hover:bg-secondary/80 text-primary font-sans font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary shrink-0 cursor-pointer"
                  >
                    <span>{activeSpecialistTrack.actionLabel}</span>
                    <ArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden />
                  </button>
                </div>
              </Card>
            </motion.div>
          )}
        </div>

        {/* RIGHT COLUMN: Review Queue & Spaced Repetition */}
        <div className="flex flex-col gap-4 xl:col-span-5">
          {/* SECTION 2: REVIEW */}
          <motion.div variants={staggerItem}>
            <Section id="section-review" title={t("dashboard.review")}>
              {dueWords.length > 0 ? (
                <div className="flex flex-col gap-3 border-t border-border py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-foreground font-sans font-bold text-base">
                      <RotateCcw className="size-4 text-primary" />
                      <span>{t("dashboard.srsReview")}</span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {overdueWords.length > 0 && (
                        <Badge variant="rose" size="sm">
                          {t("dashboard.overdueBadge", { count: num(overdueWords.length) })}
                        </Badge>
                      )}
                      <Badge variant="amber" size="sm">
                        {t("dashboard.dueToday", { count: num(dueWords.length) })}
                      </Badge>
                    </div>
                  </div>
                  <p className="font-sans text-muted-foreground text-sm leading-relaxed mt-2">
                    {t("dashboard.retentionPractice", { count: num(dueWords.length) })}
                  </p>
                  <motion.button
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={() => {
                      const action = reviewSessionAction(dueWords, DEFAULT_REVIEW_SESSION_SIZE);
                      if (action) dispatch(action);
                    }}
                    className="w-full bg-secondary hover:bg-secondary/80 text-primary border border-primary/20 hover:border-primary/40 rounded-xl py-3 font-sans font-bold text-base min-h-[44px] transition-colors flex items-center justify-center gap-2 mt-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer shadow-wp-xs"
                  >
                    <span>
                      {t("dashboard.reviewNowWords", {
                        count: num(Math.min(DEFAULT_REVIEW_SESSION_SIZE, dueWords.length)),
                      })}
                    </span>
                    <ArrowRight className="size-4 rtl:rotate-180" />
                  </motion.button>
                </div>
              ) : hasLearningHistory ? (
                <div
                  role="status"
                  className="flex items-start gap-3 border-s-2 border-wp-green ps-4 py-3"
                >
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-wp-green" aria-hidden />
                  <div className="min-w-0">
                    <Badge variant="green" size="sm">
                      <span>{t("dashboard.allCaughtUp")}</span>
                    </Badge>
                    <p className="mt-1 font-sans text-sm leading-relaxed text-muted-foreground">
                      {t("dashboard.excellentRetention")}
                    </p>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: "GO", to: "practice" })}
                      className="mt-2 min-h-11 rounded-xl border border-wp-green/30 bg-background hover:bg-secondary px-4 py-2 text-base font-bold text-foreground focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer transition-colors shadow-wp-xs"
                    >
                      {t("dashboard.practiseSkill")}
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  role="status"
                  className="flex items-start gap-3 border-s-2 border-primary ps-4 py-3"
                >
                  <BookOpen className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <div className="min-w-0">
                    <Badge variant="muted" size="sm">
                      <span>{t("dashboard.reviewReadyTitle")}</span>
                    </Badge>
                    <p className="mt-1 font-sans text-sm leading-relaxed text-muted-foreground">
                      {t("dashboard.reviewReadyDesc")}
                    </p>
                  </div>
                </div>
              )}
            </Section>
          </motion.div>
        </div>
      </motion.div>
      <section
        aria-label={t("reviewUpdate.dailyPlan", { minutes: num(progress.dailyGoalMinutes) })}
        className="w-full"
      >
        <p className="mb-2 text-sm leading-relaxed text-muted-foreground">
          {t("reviewUpdate.dailyPlan", { minutes: num(progress.dailyGoalMinutes) })}
        </p>
        <ProgressBar
          progressPercent={dailyTargetPct}
          label={t("dashboard.dailyTarget")}
          labelRight={
            isDailyTargetMet
              ? t("dashboard.targetMet")
              : t("dashboard.wordsProgress", {
                  current: num(todayReviewedCount),
                  total: num(dailyWordTarget),
                })
          }
          ariaLabel={t("dashboard.dailyTargetAria", {
            current: todayReviewedCount,
            total: dailyWordTarget,
          })}
        />
      </section>
    </PageContainer>
  );
});
