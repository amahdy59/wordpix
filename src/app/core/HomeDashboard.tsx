import { memo, useCallback, useMemo } from "react";
import {
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  Library,
  BookOpen,
  Headphones,
  MessagesSquare,
  BriefcaseBusiness,
  Map,
} from "lucide-react";
import { motion } from "framer-motion";
import type { Action } from "../types";
import { useProgress } from "../data/progress";
import { COURSE_UNITS, LEARNING_PATH_UNIT_IDS } from "../data/courseCatalog";
import { recommendPathUnit } from "../learning/recommendPathUnit";
import { getLocalDateString } from "../../features/gamification/streak";

import { useI18n } from "../context/I18nContext";
import { useAccessibility, formatNumber } from "../shared/useAccessibilityPreferences";
import { useLearner } from "../context/LearnerContext";
import { PageContainer } from "../shared/PageContainer";
import { Card } from "../shared/Card";
import { Badge } from "../shared/Badge";
import { ProgressBar } from "../shared/ProgressBar";
import { staggerContainer, staggerItem } from "../shared/animations";

import { getReviewSchedule } from "../review/reviewSchedule";
import { useReviewDate } from "../shared/useReviewDate";
import { DEFAULT_REVIEW_SESSION_SIZE, reviewSessionAction } from "../review/startReview";
import { getWordMemory, unitWordMemory } from "../learning/wordIdentity";
import { readLessonResume } from "../lesson/lessonResume";
import { selectPracticeWordQueue } from "../lesson/lessonSequence";
import { BrowsingArtwork } from "../shared/BrowsingArtwork";
import { useBrowsingArtworkMode } from "../shared/browsingArtworkPreference";
import { resolveAssetUrl } from "../../utils/assetUrl";

interface Props {
  dispatch: React.Dispatch<Action>;
}

export const HomeDashboard = memo(function HomeDashboard({ dispatch }: Props) {
  const { progress } = useProgress();
  const { state: learnerState } = useLearner();

  const { t } = useI18n();
  const artworkMode = useBrowsingArtworkMode();
  const { accessibility } = useAccessibility();
  const num = useCallback(
    (v: number) => formatNumber(v, accessibility.numeralSystem),
    [accessibility.numeralSystem]
  );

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
  const resume = readLessonResume(activeUnit.id);
  const sessionWordCount =
    resume?.wordQueue.length ??
    selectPracticeWordQueue(
      activeLesson.wordIds,
      unitWordMemory(progress.wordMemory, activeUnit.id)
    ).length;
  const estimatedMinutes = Math.max(2, Math.ceil(sessionWordCount * 0.75));
  const reviewDate = useReviewDate();
  const {
    due: dueWords,
    overdue: overdueWords,
    today: todayWords,
  } = useMemo(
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
      {/* Main Content: one column beside the compact desktop shell, then split once space allows. */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid w-full grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(18rem,0.85fr)] xl:items-start"
      >
        {/* LEFT COLUMN: Main Learning Loop */}
        <div className="flex flex-col gap-4 ">
          {/* SECTION 1: TODAY'S LESSON */}
          <motion.div variants={staggerItem}>
            <section
              id="section-today"
              className="@container"
              aria-label={t("dashboard.nextLesson")}
            >
              <Card
                variant="primary"
                className="bg-gradient-to-br from-card via-card to-secondary/50 shadow-wp-xs"
              >
                <div className="flex min-w-0 flex-col items-stretch gap-3 @min-[28rem]:flex-row @min-[28rem]:items-center">
                  <BrowsingArtwork
                    unitId={activeUnit.id}
                    imageSrc={
                      activeUnit.heroImage ? resolveAssetUrl(activeUnit.heroImage) : undefined
                    }
                    mode={artworkMode}
                    eager
                    className="h-28 w-full border border-border @min-[28rem]:h-36 @min-[28rem]:w-44"
                  />
                  <div className="min-w-0">
                    <p className="mb-1 text-sm font-semibold text-primary">
                      {t("dashboard.nextLesson")}
                    </p>
                    <h2
                      lang="en"
                      dir="ltr"
                      className="break-words font-sans font-bold text-foreground text-xl sm:text-2xl lg:text-3xl"
                    >
                      {activeUnit.name}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground leading-snug">
                      {t(
                        sessionWordCount === 1
                          ? "dashboard.sessionSummaryOne"
                          : sessionWordCount === 2
                            ? "dashboard.sessionSummaryTwo"
                            : "dashboard.sessionSummary",
                        {
                          count: num(sessionWordCount),
                          minutes: num(estimatedMinutes),
                        }
                      )}
                    </p>
                    {lessonWordsSeen > 0 && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {t("dashboard.wordsOfTotal", {
                          current: num(lessonWordsSeen),
                          total: num(activeLesson.wordIds.length),
                        })}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-stretch gap-2 lg:flex-row">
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
                    className="min-w-0 w-full lg:w-auto lg:flex-1 bg-primary rounded-xl px-3 py-3 font-sans font-bold text-primary-foreground text-sm sm:text-base min-h-12 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary shadow-wp-xs transition-colors flex items-center justify-center gap-2"
                  >
                    <span>
                      {resume || lessonWordsSeen > 0
                        ? t("dashboard.todayContinue", {
                            title: activeUnit.name,
                          })
                        : t("dashboard.todayStart", {
                            title: activeUnit.name,
                          })}
                    </span>
                    <ArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden />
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
                    className="min-w-0 w-full lg:w-auto lg:flex-1 scroll-mb-[calc(var(--wp-bottom-nav-height,96px)+1rem)] px-2 py-2 text-primary hover:bg-secondary rounded-xl font-sans font-semibold text-sm min-h-11 flex items-center justify-center gap-1.5 transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Library className="size-4 shrink-0" aria-hidden />
                    <span>{t("dashboard.studyGuide")}</span>
                  </motion.button>
                </div>
              </Card>
            </section>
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
        <div className="flex flex-col gap-4 ">
          {/* SECTION 2: REVIEW */}
          <motion.div variants={staggerItem}>
            <section id="section-review" aria-label={t("dashboard.review")}>
              {dueWords.length > 0 ? (
                <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 shadow-wp-xs">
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
                      {todayWords.length > 0 && (
                        <Badge variant="amber" size="sm">
                          {t("dashboard.dueToday", { count: num(todayWords.length) })}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <p className="font-sans text-muted-foreground text-sm leading-relaxed">
                    {t(
                      dueWords.length === 1
                        ? "dashboard.retentionPracticeOne"
                        : "dashboard.retentionPractice",
                      { count: num(dueWords.length) }
                    )}
                  </p>
                  <motion.button
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={() => {
                      const action = reviewSessionAction(dueWords, DEFAULT_REVIEW_SESSION_SIZE);
                      if (action) dispatch(action);
                    }}
                    className="w-full bg-secondary hover:bg-secondary/80 text-primary border border-primary/20 hover:border-primary/40 rounded-xl py-3 font-sans font-bold text-base min-h-[44px] transition-colors flex items-center justify-center gap-2 mt-1 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer shadow-wp-xs"
                  >
                    <span>
                      {t(
                        dueWords.length === 1
                          ? "dashboard.reviewNowOne"
                          : "dashboard.reviewNowWords",
                        {
                          count: num(Math.min(DEFAULT_REVIEW_SESSION_SIZE, dueWords.length)),
                        }
                      )}
                    </span>
                    <ArrowRight className="size-4 rtl:rotate-180" />
                  </motion.button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => dispatch({ type: "GO", to: "practice" })}
                  className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-start hover:bg-secondary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {hasLearningHistory ? (
                    <CheckCircle2 className="size-5 shrink-0 text-wp-green" aria-hidden />
                  ) : (
                    <RotateCcw className="size-5 shrink-0 text-primary" aria-hidden />
                  )}
                  <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-3">
                    <span className="text-sm font-bold text-foreground">
                      {t("dashboard.review")}
                    </span>
                    <span className="min-w-0 text-sm text-muted-foreground">
                      {t(
                        hasLearningHistory ? "dashboard.allCaughtUp" : "dashboard.reviewReadyTitle"
                      )}
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-primary rtl:rotate-180" aria-hidden />
                </button>
              )}
            </section>
          </motion.div>
        </div>
      </motion.div>
      <button
        type="button"
        onClick={() => dispatch({ type: "GO", to: "learn" })}
        className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-primary/20 bg-secondary px-4 py-3 text-start font-bold text-primary shadow-wp-xs hover:bg-secondary/80 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <Map className="size-5 shrink-0" aria-hidden="true" />
        <span className="flex-1">{t("dashboard.viewLearningMap")}</span>
        <ArrowRight className="size-5 shrink-0 rtl:rotate-180" aria-hidden="true" />
      </button>
      <details
        aria-label={t("reviewUpdate.dailyPlan", { minutes: num(progress.dailyGoalMinutes) })}
        className="w-full rounded-2xl border border-border bg-card px-4 py-2"
      >
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-foreground focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary">
          {t("reviewUpdate.dailyPlan", { minutes: num(progress.dailyGoalMinutes) })}
        </summary>
        <div className="border-t border-border py-3">
          <ProgressBar
            progressPercent={dailyTargetPct}
            label={t("dashboard.suggestedDailyTarget")}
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
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {t("dashboard.dailyTargetBasis", { minutes: num(progress.dailyGoalMinutes) })}
          </p>
        </div>
      </details>
      <section aria-labelledby="home-courses-heading" className="w-full">
        <h2 id="home-courses-heading" className="mb-3 text-lg font-bold text-foreground lg:text-xl">
          {t("dashboard.yourCourses")}
        </h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-2 lg:gap-3">
          {[
            {
              route: "pronunciation-curriculum" as const,
              title: t("pronunciation.curriculumTitle"),
              icon: Headphones,
              available: accessibility.includePronunciation !== false,
            },
            {
              route: "hadith-curriculum" as const,
              title: t("hadith.curriculumTitle"),
              icon: BookOpen,
              available: true,
            },
            {
              route: "conversation-curriculum" as const,
              title: t("conversation.title"),
              icon: MessagesSquare,
              available: true,
            },
            {
              route: "business-curriculum" as const,
              title: t("business.title"),
              icon: BriefcaseBusiness,
              available: true,
            },
          ]
            .filter((course) => course.available)
            .map(({ route, title, icon: Icon }) => (
              <button
                key={route}
                type="button"
                onClick={() => dispatch({ type: "GO", to: route })}
                className="group flex min-h-16 flex-row items-center justify-start gap-2 rounded-xl border border-border bg-card p-2.5 text-start shadow-wp-xs hover:border-primary hover:bg-secondary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary lg:min-h-28 lg:flex-col lg:justify-center lg:gap-2 lg:rounded-2xl lg:p-3 lg:text-center"
              >
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary lg:size-12 lg:rounded-2xl"
                  aria-hidden="true"
                >
                  <Icon className="size-5 lg:size-7" />
                </span>
                <span className="min-w-0 break-words text-sm font-bold leading-tight text-foreground group-hover:text-primary">
                  {title}
                </span>
              </button>
            ))}
        </div>
      </section>
    </PageContainer>
  );
});
