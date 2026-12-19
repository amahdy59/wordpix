import { memo, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Library,
  Sparkles,
  Headphones,
  MessagesSquare,
  Briefcase,
  Flag,
} from "lucide-react";
import type { Action } from "../types";
import { COURSE_UNITS, LEARNING_PATH_UNIT_IDS, type CourseUnit } from "../data/courseCatalog";
import { CEFR_STAGES } from "../data/curriculumSequence";
import { getUnitCurriculumDesign } from "../learning/curriculumModel";
import { recommendPathUnit } from "../learning/recommendPathUnit";
import { getWordMemory } from "../learning/wordIdentity";
import { useProgress } from "../data/progress";
import { useLearner } from "../context/LearnerContext";
import { useI18n } from "../context/I18nContext";
import { ProgressBar, PageContainer, PageHeader, Button } from "../shared";
import { LearningPathStep } from "../shared/LearningPathStep";

interface Props {
  dispatch: React.Dispatch<Action>;
}

interface PathUnit {
  unit: CourseUnit;
  familiar: number;
  mastered: number;
  due: number;
  percent: number;
}

export const LearningPath = memo(function LearningPath({ dispatch }: Props) {
  const { t } = useI18n();
  const { progress } = useProgress();
  const { state: learnerState } = useLearner();

  const pathUnits = useMemo<PathUnit[]>(() => {
    const now = new Date().toISOString();
    return LEARNING_PATH_UNIT_IDS.map((unitId) => COURSE_UNITS[unitId])
      .filter((unit): unit is CourseUnit => Boolean(unit))
      .map((unit) => {
        const familiar = unit.wordIds.filter((wordId) =>
          ["familiar", "strong"].includes(
            getWordMemory(progress.wordMemory, wordId, unit.id)?.mastery ?? "new"
          )
        ).length;
        const mastered = unit.wordIds.filter(
          (wordId) => getWordMemory(progress.wordMemory, wordId, unit.id)?.mastery === "strong"
        ).length;
        const due = unit.wordIds.filter((wordId) => {
          const nextReviewAt = getWordMemory(progress.wordMemory, wordId, unit.id)?.nextReviewAt;
          return Boolean(nextReviewAt && nextReviewAt <= now);
        }).length;
        return {
          unit,
          familiar,
          mastered,
          due,
          percent: unit.wordIds.length ? Math.round((mastered / unit.wordIds.length) * 100) : 0,
        };
      });
  }, [progress.wordMemory]);

  const recommendedUnit = recommendPathUnit(
    pathUnits.map((item) => item.unit),
    learnerState.preferences.startingUnitId,
    progress.wordMemory
  );
  const totalWords = pathUnits.reduce((sum, item) => sum + item.unit.wordIds.length, 0);
  const masteredWords = pathUnits.reduce((sum, item) => sum + item.mastered, 0);
  const pathPercent = totalWords ? Math.round((masteredWords / totalWords) * 100) : 0;

  const recommendedIndex = pathUnits.findIndex((item) => item.unit.id === recommendedUnit?.id);
  const currentPhaseIndex = Math.max(
    0,
    CEFR_STAGES.findIndex(
      (stage) => recommendedIndex >= stage.start && recommendedIndex < stage.end
    )
  );
  const [expandedPhase, setExpandedPhase] = useState(currentPhaseIndex);
  const [showAllUnits, setShowAllUnits] = useState(false);
  const [showPictureWorldPath, setShowPictureWorldPath] = useState(true);

  const pronunciationMastered = useMemo(
    () =>
      Object.values(learnerState.pronunciationProgress).filter((item) => item.status === "mastered")
        .length,
    [learnerState.pronunciationProgress]
  );
  const hadithMastered = useMemo(
    () =>
      Object.values(learnerState.hadithProgress).filter((item) => item.status === "mastered")
        .length,
    [learnerState.hadithProgress]
  );
  const conversationMastered = useMemo(
    () =>
      Object.values(learnerState.conversationProgress ?? {}).filter(
        (item) => item.status === "mastered"
      ).length,
    [learnerState.conversationProgress]
  );
  const businessMastered = useMemo(
    () =>
      Object.values(learnerState.businessProgress ?? {}).filter(
        (item) => item.status === "mastered"
      ).length,
    [learnerState.businessProgress]
  );

  if (!recommendedUnit) {
    return (
      <PageContainer size="wide">
        <section
          aria-labelledby="learning-path-empty-heading"
          className="rounded-3xl border border-border bg-wp-card p-5 text-center sm:p-6"
        >
          <h1
            id="learning-path-empty-heading"
            className="font-sans text-xl font-bold text-foreground sm:text-2xl"
          >
            {t("learn.emptyRecommendedTitle")}
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-base font-medium leading-relaxed text-muted-foreground">
            {t("learn.emptyRecommendedDesc")}
          </p>
          <div className="mt-4 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => dispatch({ type: "GO", to: "library" })}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3 font-bold text-primary-foreground shadow-wp-md focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Library className="size-5" aria-hidden />
              <span>{t("learn.browseLibrary")}</span>
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "GO", to: "home" })}
              className="flex min-h-[48px] items-center justify-center rounded-2xl px-6 py-3 text-base font-bold text-primary underline underline-offset-4 hover:bg-secondary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {t("nav.home")}
            </button>
          </div>
        </section>
      </PageContainer>
    );
  }

  return (
    <PageContainer size="wide">
      <PageHeader
        variant="hero"
        title={t("roadmap.title")}
        actions={
          <Button
            variant="outline"
            size="md"
            iconLeft={<Library className="size-4" aria-hidden />}
            onClick={() => dispatch({ type: "GO", to: "library" })}
            className="hidden md:inline-flex"
          >
            {t("learn.pictureWorlds")}
          </Button>
        }
      />

      <section className="space-y-3 rounded-3xl border border-border bg-card p-4 sm:p-5">
        <p className="font-semibold text-primary">
          {t("roadmap.goal", { level: learnerState.preferences.englishLevel })}
        </p>
        <p className="text-foreground">{t("roadmap.intro")}</p>
        <p className="text-sm text-muted-foreground">{t("roadmap.placementExplanation")}</p>
        <ProgressBar
          progressPercent={pathPercent}
          label={t("learn.routeMastery")}
          ariaLabel={t("learn.routeMastery")}
          labelRight={t("roadmap.overview", {
            complete: pathUnits.filter((item) => item.percent === 100).length,
            total: pathUnits.length,
          })}
        />
        <details>
          <summary className="min-h-11 cursor-pointer rounded-lg py-3 font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary">
            {t("reviewUpdate.catalogProgress")}
          </summary>
          <p className="pb-3 text-muted-foreground">{t("roadmap.explanation")}</p>
        </details>
      </section>
      {/* Sticky CEFR Level Switcher */}
      <nav
        aria-label={t("learn.cefrLevels", { defaultValue: "CEFR Levels" })}
        className="wp-sticky-controls sticky top-0 z-20 -mx-[var(--wp-layout-gutter-inline)] px-[var(--wp-layout-gutter-inline)] py-2.5 bg-background/90 backdrop-blur-md border-b border-border transition-colors"
      >
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
          {CEFR_STAGES.map((stage, idx) => {
            const isActive = showPictureWorldPath && expandedPhase === idx;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => {
                  setShowPictureWorldPath(true);
                  setExpandedPhase(idx);
                  setShowAllUnits(false);
                  setTimeout(() => {
                    const el = document.getElementById(`path-phase-${idx}`);
                    el?.scrollIntoView({
                      behavior:
                        learnerState.accessibility.reduceMotion ||
                        window.matchMedia("(prefers-reduced-motion: reduce)").matches
                          ? "instant"
                          : "smooth",
                      block: "nearest",
                    });
                  }, 50);
                }}
                className={`min-h-[44px] min-w-[44px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-wp-xs"
                    : "bg-card text-muted-foreground hover:text-foreground hover:bg-secondary border border-border"
                }`}
                aria-current={isActive ? "true" : undefined}
              >
                {stage.cefr}
              </button>
            );
          })}
        </div>
      </nav>

      <section
        aria-labelledby="recommended-heading"
        className="grid gap-4 rounded-2xl border border-primary/35 bg-card p-4 sm:p-5 lg:grid-cols-[1fr_auto] lg:items-center"
      >
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-bold text-primary">
            <Sparkles className="size-4" aria-hidden />
            <span>{t("learn.recommendedWorld")}</span>
          </div>
          <h2
            lang="en"
            dir="ltr"
            id="recommended-heading"
            className="text-xl font-bold text-foreground sm:text-2xl"
          >
            {recommendedUnit.name}
          </h2>
          <p
            lang="en"
            dir="ltr"
            className="mt-1 text-sm sm:text-base text-muted-foreground font-medium"
          >
            {getUnitCurriculumDesign(recommendedUnit).outcome}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            dispatch({
              type: "GO",
              to: "lesson-entry",
              unitId: recommendedUnit.id,
              returnTo: "learn",
            })
          }
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-primary hover:bg-primary/90 px-6 py-3 font-bold text-primary-foreground shadow-wp-md motion-safe:active:scale-[0.98] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transform-none lg:w-auto transition-all cursor-pointer"
        >
          <BookOpen className="size-5" aria-hidden />
          <span>{t("learn.continueUnit")}</span>
          <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
        </button>
      </section>

      <button
        type="button"
        onClick={() =>
          document.getElementById("special-curricula-section")?.scrollIntoView({
            block: "start",
            behavior:
              learnerState.accessibility.reduceMotion ||
              window.matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
          })
        }
        className="min-h-11 self-start rounded-xl px-3 py-2 text-sm font-semibold text-primary underline underline-offset-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {t("ux.browseCourses")}
      </button>

      <button
        type="button"
        onClick={() => setShowPictureWorldPath((value) => !value)}
        aria-expanded={showPictureWorldPath}
        aria-controls="picture-world-path"
        className="flex min-h-[52px] w-full items-center justify-between gap-4 rounded-2xl border border-border bg-wp-card hover:bg-secondary/50 hover:border-primary/40 p-4 text-start focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-5 transition-colors cursor-pointer"
      >
        <span>
          <span className="block text-sm font-bold text-primary">{t("learn.routeBadge")}</span>
          <span className="mt-1 block text-lg font-bold text-foreground">
            {t("learn.routeToggle")}
          </span>
        </span>
        <ChevronDown
          className={`size-5 shrink-0 text-muted-foreground motion-safe:transition-transform ${showPictureWorldPath ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {showPictureWorldPath && (
        <div id="picture-world-path" className="contents">
          <div className="flex flex-col gap-4">
            {CEFR_STAGES.map((stage, phaseIndex) => {
              const units = pathUnits.slice(stage.start, stage.end);
              const isExpanded = expandedPhase === phaseIndex;
              const currentIndex = units.findIndex((item) => item.unit.id === recommendedUnit.id);
              const windowStart = showAllUnits ? 0 : Math.max(0, currentIndex - 1);
              const shownUnits = showAllUnits ? units : units.slice(windowStart, windowStart + 5);
              const completedCount = units.filter((item) => item.percent === 100).length;
              return (
                <section
                  key={stage.id}
                  aria-labelledby={`path-phase-${phaseIndex}`}
                  className="border-t border-border py-4 sm:py-5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedPhase(isExpanded ? -1 : phaseIndex);
                      setShowAllUnits(false);
                    }}
                    aria-expanded={isExpanded}
                    aria-controls={`path-phase-content-${phaseIndex}`}
                    className="flex min-h-[52px] w-full items-center justify-between gap-4 rounded-xl px-2 text-start hover:bg-secondary/60 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span>
                      <span
                        id={`path-phase-${phaseIndex}`}
                        className="block font-sans text-lg font-bold text-foreground sm:text-xl"
                      >
                        {stage.label}
                      </span>
                      <span className="mt-0.5 block text-sm font-semibold text-muted-foreground">
                        {t("learn.phaseSummary", {
                          complete: completedCount,
                          total: units.length,
                          start: stage.start + 1,
                          end: stage.end,
                        })}
                      </span>
                    </span>
                    <ChevronDown
                      className={`size-5 shrink-0 text-muted-foreground motion-safe:transition-transform ${isExpanded ? "rotate-180" : ""}`}
                      aria-hidden
                    />
                  </button>

                  {isExpanded && (
                    <ol
                      id={`path-phase-content-${phaseIndex}`}
                      className="relative mx-auto mt-5 flex max-w-3xl flex-col"
                    >
                      {shownUnits.map(({ unit, familiar, mastered, due }, index) => {
                        const step = stage.start + windowStart + index + 1;

                        const isCurrent = unit.id === recommendedUnit.id;

                        return (
                          <LearningPathStep
                            key={unit.id}
                            unit={unit}
                            step={step}
                            familiar={familiar}
                            mastered={mastered}
                            due={due}
                            isCurrent={isCurrent}
                            priority={index < 2}
                            dispatch={dispatch}
                          />
                        );
                      })}
                      {units.length > 5 && (
                        <li className="pb-5 ps-16 sm:ps-20">
                          <button
                            type="button"
                            className="min-h-11 w-full rounded-xl border border-border bg-card px-4 py-3 text-start font-semibold text-primary hover:bg-secondary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
                            onClick={() => setShowAllUnits((value) => !value)}
                          >
                            {t(showAllUnits ? "roadmap.showNext" : "roadmap.showAll", {
                              count: units.length,
                            })}
                          </button>
                          <p className="mt-2 text-sm text-muted-foreground">
                            {t("roadmap.visibleRange", {
                              start: windowStart + 1,
                              end: windowStart + shownUnits.length,
                              total: units.length,
                            })}
                          </p>
                        </li>
                      )}
                      <li className="relative ps-16 sm:ps-20">
                        <Flag aria-hidden className="absolute start-3 top-5 size-6 text-primary" />
                        <div className="rounded-2xl border-2 border-dashed border-primary bg-secondary p-4">
                          <p className="text-sm font-semibold text-primary">
                            {t(
                              completedCount === units.length
                                ? "roadmap.stageComplete"
                                : "roadmap.nextMilestone"
                            )}
                          </p>
                          <h3 className="mt-1 text-lg font-bold text-foreground">
                            {t("roadmap.milestone")}
                          </h3>
                          <p className="mt-2 text-foreground">{t("roadmap.milestoneDesc")}</p>
                          <p className="mt-2 font-semibold text-primary">
                            {t("roadmap.stage", { complete: completedCount, total: units.length })}
                          </p>
                        </div>
                      </li>
                    </ol>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}
      <section
        id="special-curricula-section"
        className="flex flex-col gap-4 mt-2"
        aria-label={t("learn.specialCurricula")}
      >
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" aria-hidden="true" />
            <h2 className="font-sans text-xl font-bold text-foreground">
              {t("learn.specialCurricula")}
            </h2>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {learnerState.accessibility?.includePronunciation !== false && (
            <button
              type="button"
              onClick={() => dispatch({ type: "GO", to: "pronunciation-curriculum" })}
              className="group min-h-[132px] rounded-2xl border border-border bg-wp-card p-4 text-start shadow-wp-xs hover:border-primary/60 hover:bg-secondary motion-safe:active:scale-[0.995] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Headphones className="size-7 text-primary" aria-hidden />
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-sm font-bold text-primary border border-primary/20">
                    {t("learn.pronunciationScope")}
                  </span>
                </div>

                <h3 className="mt-2 text-lg font-bold text-foreground">
                  {t("pronunciation.curriculumTitle")}
                </h3>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">
                  {t("help.completed", {
                    completed: pronunciationMastered,
                    total: 68,
                  })}
                </p>
                <div className="mt-2.5">
                  <ProgressBar
                    progressPercent={Math.round((pronunciationMastered / 68) * 100)}
                    ariaLabel={t("pronunciation.curriculumTitle")}
                    size="sm"
                  />
                </div>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary">
                {t("pronunciation.viewCurriculum")}
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => dispatch({ type: "GO", to: "hadith-curriculum" })}
            className="group min-h-[132px] rounded-2xl border border-border bg-wp-card p-4 text-start shadow-wp-xs hover:border-primary/60 hover:bg-secondary motion-safe:active:scale-[0.995] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <BookOpen className="size-7 text-primary" aria-hidden />
                <span className="rounded-full bg-secondary px-2 py-0.5 text-sm font-bold text-primary border border-primary/20">
                  {t("learn.hadithScope")}
                </span>
              </div>

              <h3 className="mt-2 text-lg font-bold text-foreground">
                {t("hadith.curriculumTitle")}
              </h3>
              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                {t("help.completed", {
                  completed: hadithMastered,
                  total: 42,
                })}
              </p>
              <div className="mt-2.5">
                <ProgressBar
                  progressPercent={Math.round((hadithMastered / 42) * 100)}
                  ariaLabel={t("hadith.curriculumTitle")}
                  size="sm"
                />
              </div>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary">
              {t("hadith.viewCurriculum")}
              <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
            </span>
          </button>

          <button
            type="button"
            onClick={() => dispatch({ type: "GO", to: "conversation-curriculum" })}
            className="group min-h-[132px] rounded-2xl border border-border bg-wp-card p-4 text-start shadow-wp-xs hover:border-primary/60 hover:bg-secondary motion-safe:active:scale-[0.995] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <MessagesSquare className="size-7 text-primary" aria-hidden />
                <span className="rounded-full bg-secondary px-2 py-0.5 text-sm font-bold text-primary border border-primary/20">
                  {t("learn.conversationScope")}
                </span>
              </div>

              <h3 className="mt-2 text-lg font-bold text-foreground">{t("conversation.title")}</h3>
              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                {t("conversation.completedUnits", {
                  completed: conversationMastered,
                  total: 40,
                })}
              </p>
              <div className="mt-2.5">
                <ProgressBar
                  progressPercent={Math.round((conversationMastered / 40) * 100)}
                  ariaLabel={t("conversation.title")}
                  size="sm"
                />
              </div>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary">
              {t("conversation.exploreUnits")}
              <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
            </span>
          </button>

          <button
            type="button"
            onClick={() => dispatch({ type: "GO", to: "business-curriculum" })}
            className="group min-h-[132px] rounded-2xl border border-border bg-wp-card p-4 text-start shadow-wp-xs hover:border-primary/60 hover:bg-secondary motion-safe:active:scale-[0.995] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <Briefcase className="size-7 text-primary" aria-hidden />
                <span className="rounded-full bg-secondary px-2 py-0.5 text-sm font-bold text-primary border border-primary/20">
                  {t("learn.businessScope")}
                </span>
              </div>

              <h3 className="mt-2 text-lg font-bold text-foreground">{t("business.title")}</h3>
              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                {t("business.completedUnits", {
                  completed: businessMastered,
                  total: 40,
                })}
              </p>
              <div className="mt-2.5">
                <ProgressBar
                  progressPercent={Math.round((businessMastered / 40) * 100)}
                  ariaLabel={t("business.title")}
                  size="sm"
                />
              </div>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary">
              {t("business.exploreUnits")}
              <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
            </span>
          </button>
        </div>
      </section>
    </PageContainer>
  );
});
