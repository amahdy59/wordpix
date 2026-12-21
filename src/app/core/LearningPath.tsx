import { businessCourseSummary } from "../learning/business/businessCourseSummary";
import { memo, useEffect, useMemo, useRef, useState } from "react";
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
import { ProgressBar, PageContainer } from "../shared";
import { LearningPathStep } from "../shared/LearningPathStep";
import { LearningMapConnector } from "../shared/LearningMapConnector";
import { useBrowsingArtworkMode } from "../shared/browsingArtworkPreference";
import { BrowsingArtwork } from "../shared/BrowsingArtwork";
import { resolveAssetUrl } from "../../utils/assetUrl";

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

type PathViewMode = "map" | "list";
interface PathPresentationState {
  viewMode: PathViewMode;
  expandedPhase: number;
  showAllUnits: boolean;
  scrollTop: number;
}

const PATH_PRESENTATION_KEY = "wordpix:learn-presentation:v1";

function readPathPresentation(): Partial<PathPresentationState> {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(PATH_PRESENTATION_KEY) ?? "null");
    if (!value || typeof value !== "object") return {};
    const state = value as Record<string, unknown>;
    return {
      ...(state.viewMode === "map" || state.viewMode === "list"
        ? { viewMode: state.viewMode }
        : {}),
      ...(typeof state.expandedPhase === "number" &&
      Number.isInteger(state.expandedPhase) &&
      state.expandedPhase >= -1 &&
      state.expandedPhase < CEFR_STAGES.length
        ? { expandedPhase: state.expandedPhase }
        : {}),
      ...(typeof state.showAllUnits === "boolean" ? { showAllUnits: state.showAllUnits } : {}),
      ...(typeof state.scrollTop === "number" && Number.isFinite(state.scrollTop)
        ? { scrollTop: Math.max(0, state.scrollTop) }
        : {}),
    };
  } catch {
    return {};
  }
}

function writePathPresentation(state: PathPresentationState) {
  try {
    sessionStorage.setItem(PATH_PRESENTATION_KEY, JSON.stringify(state));
  } catch {
    // View state stays usable for the current mount if session storage is unavailable.
  }
}

export const LearningPath = memo(function LearningPath({ dispatch }: Props) {
  const { t } = useI18n();
  const { progress } = useProgress();
  const { state: learnerState } = useLearner();
  const artworkMode = useBrowsingArtworkMode();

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
  const [expandedPhase, setExpandedPhase] = useState(
    () => readPathPresentation().expandedPhase ?? currentPhaseIndex
  );
  const [showAllUnits, setShowAllUnits] = useState(
    () => readPathPresentation().showAllUnits ?? false
  );
  const [viewMode, setViewMode] = useState<PathViewMode>(
    () => readPathPresentation().viewMode ?? "map"
  );
  const mapListRef = useRef<HTMLOListElement>(null);

  const choosePhase = (idx: number) => {
    setExpandedPhase(idx);
    setShowAllUnits(false);
    window.setTimeout(() => {
      document.getElementById(`path-phase-${idx}`)?.scrollIntoView({
        behavior:
          learnerState.accessibility.reduceMotion ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        block: "nearest",
      });
    }, 50);
  };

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

  useEffect(() => {
    const saved = readPathPresentation();
    const main = document.getElementById("main-content");
    let restored = false;
    const frame = window.requestAnimationFrame(() => {
      if (main && !restored && typeof saved.scrollTop === "number") {
        main.scrollTop = saved.scrollTop;
        restored = true;
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const main = document.getElementById("main-content");
    const scrollTop = readPathPresentation().scrollTop ?? 0;
    const save = () => writePathPresentation({ viewMode, expandedPhase, showAllUnits, scrollTop });
    save();
    return () => {
      writePathPresentation({
        viewMode,
        expandedPhase,
        showAllUnits,
        scrollTop: main?.scrollTop ?? scrollTop,
      });
    };
  }, [expandedPhase, showAllUnits, viewMode]);

  if (!recommendedUnit) {
    return (
      <PageContainer size="wide">
        <section
          aria-labelledby="learning-path-empty-heading"
          className="rounded-3xl border border-border bg-wp-card p-5 text-center sm:p-6"
        >
          <h2
            id="learning-path-empty-heading"
            className="font-sans text-xl font-bold text-foreground sm:text-2xl"
          >
            {t("learn.emptyRecommendedTitle")}
          </h2>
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
      <div className="wp-sticky-controls sticky top-0 z-20 -mx-[var(--wp-layout-gutter-inline)] flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background/90 px-[var(--wp-layout-gutter-inline)] py-2.5 backdrop-blur-md sm:gap-3">
        <nav
          aria-label={t("learn.cefrLevels", { defaultValue: "CEFR Levels" })}
          className="min-w-0 flex-[1_0_7em] sm:flex-1"
        >
          <select
            aria-label={t("learn.cefrLevels", { defaultValue: "CEFR Levels" })}
            value={expandedPhase}
            onChange={(event) => choosePhase(Number(event.target.value))}
            className="min-h-11 w-full rounded-xl border border-border bg-card px-3 text-sm font-bold text-foreground focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary sm:hidden"
          >
            {expandedPhase === -1 && (
              <option value={-1} disabled>
                {t("learn.cefrLevels", { defaultValue: "CEFR Levels" })}
              </option>
            )}
            {CEFR_STAGES.map((stage, idx) => (
              <option key={stage.id} value={idx}>
                {stage.cefr}
              </option>
            ))}
          </select>
          <div className="hidden flex-wrap gap-2 sm:flex">
            {CEFR_STAGES.map((stage, idx) => {
              const isActive = expandedPhase === idx;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => choosePhase(idx)}
                  className={`min-h-11 min-w-11 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary sm:text-sm ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-wp-xs"
                      : "border border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                  aria-current={isActive ? "true" : undefined}
                >
                  {stage.cefr}
                </button>
              );
            })}
          </div>
        </nav>
        <div role="group" aria-label={t("learn.viewOptions")} className="flex shrink-0 gap-1">
          {(["map", "list"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={viewMode === mode}
              onClick={() => setViewMode(mode)}
              className={`min-h-11 min-w-14 rounded-xl border px-3 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary sm:min-w-20 sm:text-base ${
                viewMode === mode
                  ? "border-primary bg-secondary text-primary"
                  : "border-border bg-card text-foreground hover:bg-muted/40"
              }`}
            >
              {t(`learn.${mode}View`)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:items-start">
        <aside className="@container order-1 flex min-w-0 flex-col gap-4 lg:order-2 lg:col-start-2 lg:row-start-1">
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
            className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-primary/35 bg-gradient-to-r from-secondary to-card px-3 py-2 text-start shadow-wp-xs focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary lg:hidden"
          >
            <BrowsingArtwork
              unitId={recommendedUnit.id}
              imageSrc={
                recommendedUnit.heroImage ? resolveAssetUrl(recommendedUnit.heroImage) : undefined
              }
              mode={artworkMode}
              eager
              className="size-14 border border-border @min-[21rem]:h-20 @min-[21rem]:w-24"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-bold text-primary">
                {t("learn.recommendedWorld")}
              </span>
              <span
                lang="en"
                dir="ltr"
                className="block break-words text-sm font-bold text-foreground"
              >
                {recommendedUnit.name}
              </span>
            </span>
            <ArrowRight className="size-5 shrink-0 text-primary rtl:rotate-180" aria-hidden />
          </button>
          <section
            aria-labelledby="recommended-heading"
            className="hidden grid-cols-1 gap-3 rounded-2xl border border-primary/35 bg-card p-3 shadow-wp-xs sm:p-5 lg:flex lg:flex-col lg:gap-4"
          >
            <BrowsingArtwork
              unitId={recommendedUnit.id}
              imageSrc={
                recommendedUnit.heroImage ? resolveAssetUrl(recommendedUnit.heroImage) : undefined
              }
              mode={artworkMode}
              eager
              className="hidden h-24 w-full border border-border @min-[20rem]:col-start-2 @min-[20rem]:row-start-1 @min-[20rem]:flex sm:h-28 lg:flex lg:h-36"
            />
            <div className="col-start-1 row-start-1 min-w-0 self-center">
              <div className="mb-2 flex items-center gap-2 text-sm font-bold text-primary">
                <Sparkles className="size-4" aria-hidden />
                <span>{t("learn.recommendedWorld")}</span>
              </div>
              <h2
                lang="en"
                dir="ltr"
                id="recommended-heading"
                className="break-words text-xl font-bold text-foreground sm:text-2xl"
              >
                {recommendedUnit.name}
              </h2>
              <p
                lang="en"
                dir="ltr"
                className="mt-1 hidden text-sm font-medium text-muted-foreground sm:block sm:text-base"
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
              className="@min-[20rem]:col-span-2 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3 font-bold text-primary-foreground shadow-wp-md hover:bg-primary/90 motion-safe:active:scale-[0.98] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transform-none"
            >
              <BookOpen className="size-5" aria-hidden />
              <span>{t("learn.continueUnit")}</span>
              <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
            </button>
          </section>
        </aside>

        <details className="order-5 rounded-2xl border border-border bg-card px-4 lg:col-start-1 lg:row-start-3">
          <summary className="min-h-12 cursor-pointer py-3 font-semibold text-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary">
            {t("reviewUpdate.catalogProgress")}
          </summary>
          <div className="space-y-3 pb-4">
            <p className="text-foreground">
              {t("roadmap.goal", { level: learnerState.preferences.englishLevel })}
            </p>
            <p className="text-sm text-muted-foreground">{t("roadmap.intro")}</p>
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
            <p className="text-sm text-muted-foreground">{t("roadmap.explanation")}</p>
          </div>
        </details>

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
          className="order-2 min-h-11 self-start rounded-xl px-3 py-2 text-sm font-semibold text-primary underline underline-offset-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary lg:hidden"
        >
          {t("ux.browseCourses")}
        </button>
        <div className="order-3 min-w-0 lg:order-1 lg:col-start-1 lg:row-span-2 lg:row-start-1">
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
                    <div className="relative mx-auto mt-5">
                      <ol
                        ref={viewMode === "map" ? mapListRef : undefined}
                        id={`path-phase-content-${phaseIndex}`}
                        className={`@container relative mx-auto flex flex-col ${viewMode === "list" ? "max-w-3xl" : ""}`}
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
                              artworkMode={artworkMode}
                              viewMode={viewMode}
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
                          <Flag
                            aria-hidden
                            className="absolute start-3 top-5 size-6 text-primary"
                          />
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
                              {t("roadmap.stage", {
                                complete: completedCount,
                                total: units.length,
                              })}
                            </p>
                          </div>
                        </li>
                      </ol>
                      {viewMode === "map" && (
                        <LearningMapConnector
                          listRef={mapListRef}
                          unitKeys={shownUnits.map((item) => item.unit.id).join("|")}
                        />
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
        <section
          id="special-curricula-section"
          className="order-4 flex flex-col gap-4 lg:order-3 lg:col-start-2 lg:row-start-2"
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

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {learnerState.accessibility?.includePronunciation !== false && (
              <button
                type="button"
                onClick={() => dispatch({ type: "GO", to: "pronunciation-curriculum" })}
                className="group flex min-h-[132px] flex-col justify-between rounded-2xl border border-border bg-wp-card p-4 text-start shadow-wp-xs hover:border-primary/60 hover:bg-secondary motion-safe:active:scale-[0.995] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-5 lg:min-h-[88px] lg:p-3"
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
                  <div className="mt-2.5 lg:hidden">
                    <ProgressBar
                      progressPercent={Math.round((pronunciationMastered / 68) * 100)}
                      ariaLabel={t("pronunciation.curriculumTitle")}
                      size="sm"
                    />
                  </div>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary lg:hidden">
                  {t("pronunciation.viewCurriculum")}
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => dispatch({ type: "GO", to: "hadith-curriculum" })}
              className="group flex min-h-[132px] flex-col justify-between rounded-2xl border border-border bg-wp-card p-4 text-start shadow-wp-xs hover:border-primary/60 hover:bg-secondary motion-safe:active:scale-[0.995] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-5 lg:min-h-[88px] lg:p-3"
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
                <div className="mt-2.5 lg:hidden">
                  <ProgressBar
                    progressPercent={Math.round((hadithMastered / 42) * 100)}
                    ariaLabel={t("hadith.curriculumTitle")}
                    size="sm"
                  />
                </div>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary lg:hidden">
                {t("hadith.viewCurriculum")}
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
              </span>
            </button>

            <button
              type="button"
              onClick={() => dispatch({ type: "GO", to: "conversation-curriculum" })}
              className="group flex min-h-[132px] flex-col justify-between rounded-2xl border border-border bg-wp-card p-4 text-start shadow-wp-xs hover:border-primary/60 hover:bg-secondary motion-safe:active:scale-[0.995] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-5 lg:min-h-[88px] lg:p-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <MessagesSquare className="size-7 text-primary" aria-hidden />
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-sm font-bold text-primary border border-primary/20">
                    {t("learn.conversationScope")}
                  </span>
                </div>

                <h3 className="mt-2 text-lg font-bold text-foreground">
                  {t("conversation.title")}
                </h3>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">
                  {t("conversation.completedUnits", {
                    completed: conversationMastered,
                    total: 40,
                  })}
                </p>
                <div className="mt-2.5 lg:hidden">
                  <ProgressBar
                    progressPercent={Math.round((conversationMastered / 40) * 100)}
                    ariaLabel={t("conversation.title")}
                    size="sm"
                  />
                </div>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary lg:hidden">
                {t("conversation.exploreUnits")}
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
              </span>
            </button>

            <button
              type="button"
              onClick={() => dispatch({ type: "GO", to: "business-curriculum" })}
              className="group flex min-h-[132px] flex-col justify-between rounded-2xl border border-border bg-wp-card p-4 text-start shadow-wp-xs hover:border-primary/60 hover:bg-secondary motion-safe:active:scale-[0.995] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-5 lg:min-h-[88px] lg:p-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Briefcase className="size-7 text-primary" aria-hidden />
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-sm font-bold text-primary border border-primary/20">
                    {t("learn.businessScope", businessCourseSummary)}
                  </span>
                </div>

                <h3 className="mt-2 text-lg font-bold text-foreground">{t("business.title")}</h3>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">
                  {t("business.completedUnits", {
                    completed: businessMastered,
                    total: businessCourseSummary.count,
                  })}
                </p>
                <div className="mt-2.5 lg:hidden">
                  <ProgressBar
                    progressPercent={Math.round(
                      (businessMastered / businessCourseSummary.count) * 100
                    )}
                    ariaLabel={t("business.title")}
                    size="sm"
                  />
                </div>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary lg:hidden">
                {t("business.exploreUnits")}
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
              </span>
            </button>
          </div>
        </section>
      </div>
    </PageContainer>
  );
});
