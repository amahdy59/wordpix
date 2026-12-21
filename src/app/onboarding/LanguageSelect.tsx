import { useEffect, useState } from "react";
import type { Action } from "../types";
import { StatusBar } from "../shared/StatusBar";
import { HomeIndicator } from "../shared/HomeIndicator";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  BookOpen,
  Target,
  Sparkles,
  Layers,
  HelpCircle,
} from "lucide-react";
import { useProgress } from "../data/progress";
import { PlacementQuizModal } from "./PlacementQuizModal";
import type { EnglishLevel, LearnerGoal } from "../context/LearnerContext";
import { useI18n } from "../context/I18nContext";
import { getStartingUnitForLevel, type PlacementRecommendation } from "./placementRecommendation";
import { COURSE_UNITS } from "../data/courseCatalog";
import { emitLearningEvent } from "../analytics/learningAnalytics";

interface Props {
  dispatch: React.Dispatch<Action>;
}

const LEVELS = [
  {
    id: "a1",
    titleKey: "onboarding.levelA1Title",
    subtitleKey: "onboarding.levelA1Subtitle",
    tag: "A1",
  },
  {
    id: "a2",
    titleKey: "onboarding.levelA2Title",
    subtitleKey: "onboarding.levelA2Subtitle",
    tag: "A2",
  },
  {
    id: "b1",
    titleKey: "onboarding.levelB1Title",
    subtitleKey: "onboarding.levelB1Subtitle",
    tag: "B1",
  },
  {
    id: "b2",
    titleKey: "reviewUpdate.levelB2",
    subtitleKey: "reviewUpdate.levelB2Hint",
    tag: "B2",
  },
  {
    id: "c1",
    titleKey: "reviewUpdate.levelC1",
    subtitleKey: "reviewUpdate.levelC1Hint",
    tag: "C1",
  },
] as const;

const DAILY_GOAL_OPTIONS = [5, 10, 20] as const;

const GOAL_OPTIONS: Array<{ id: LearnerGoal; labelKey: string }> = [
  { id: "everyday", labelKey: "onboarding.goalEveryday" },
  { id: "travel", labelKey: "onboarding.goalTravel" },
  { id: "work", labelKey: "onboarding.goalWork" },
  { id: "school", labelKey: "onboarding.goalSchool" },
  { id: "conversation", labelKey: "onboarding.goalConversation" },
];

// Keep the draft while the learner moves between the two onboarding steps.
let onboardingDraft: {
  level: EnglishLevel;
  goalMinutes: number;
  goal: LearnerGoal;
  placement: PlacementRecommendation | null;
} = { level: "A1", goalMinutes: 10, goal: "everyday", placement: null };

export function LanguageSelect({ dispatch }: Props) {
  const { t } = useI18n();
  const [level, setLevel] = useState<EnglishLevel>(() => onboardingDraft.level);
  const [goalMinutes, setGoalMinutes] = useState<number>(() => onboardingDraft.goalMinutes);
  const [selectedGoal, setSelectedGoal] = useState<LearnerGoal>(() => onboardingDraft.goal);
  const [isPlacementOpen, setIsPlacementOpen] = useState(false);
  const [placement, setPlacement] = useState<PlacementRecommendation | null>(
    () => onboardingDraft.placement
  );
  const { setPreferences } = useProgress();

  useEffect(() => {
    onboardingDraft = { level, goalMinutes, goal: selectedGoal, placement };
  }, [level, goalMinutes, selectedGoal, placement]);

  const handleStart = () => {
    setPreferences({
      englishLevel: level,
      startingUnitId: placement?.startingUnitId ?? getStartingUnitForLevel(level),
      dailyGoalMinutes: goalMinutes,
      goal: selectedGoal,
    });
    dispatch({
      type: "GO",
      to: "lesson-entry",
      unitId: placement?.startingUnitId ?? getStartingUnitForLevel(level),
      returnTo: "home",
    });
  };

  const handlePlacementComplete = (recommendation: PlacementRecommendation) => {
    setPlacement(recommendation);
    setLevel(recommendation.level);
    emitLearningEvent({
      name: "recommendation_viewed",
      properties: {
        recommendedLevel: recommendation.level,
        startingUnitId: recommendation.startingUnitId,
      },
    });
  };

  return (
    <div className="bg-background flex flex-col md:flex-row min-h-dvh md:h-dvh md:min-h-[560px] relative overflow-hidden">
      <StatusBar />
      <PlacementQuizModal
        isOpen={isPlacementOpen}
        onClose={() => setIsPlacementOpen(false)}
        onComplete={handlePlacementComplete}
      />

      {/* ── Desktop Left Hero Column ────────────────────────────────────────── */}
      <div className="hidden md:flex md:w-1/2 bg-wp-panel text-wp-text-on-panel relative overflow-hidden flex-col justify-between p-8 xl:p-12">
        <div className="relative z-10 flex items-center gap-3">
          <div className="size-10 rounded-2xl bg-primary flex items-center justify-center shadow-md">
            <BookOpen className="size-5 text-primary-foreground" />
          </div>
          <span className="font-sans font-black text-white text-xl tracking-tight">
            {t("app.title")}
          </span>
        </div>

        <div className="relative z-10 flex flex-col gap-6 my-auto">
          <div className="size-16 rounded-2xl bg-secondary text-primary border border-primary/30 flex items-center justify-center">
            <Target className="size-8 text-wp-amber-foreground" />
          </div>
          <div>
            <h2 className="font-sans font-black text-3xl xl:text-4xl text-white leading-tight">
              {t("onboarding.paceTitle")}
            </h2>
            <p className="font-sans text-wp-text-on-panel-muted text-base mt-2 leading-relaxed">
              {t("onboarding.paceSubtitle")}
            </p>
          </div>
          <div className="bg-white/10 rounded-2xl p-4 border border-white/15 backdrop-blur-md flex items-center gap-3">
            <Sparkles className="size-6 text-wp-amber-foreground shrink-0" />
            <div className="text-xs font-sans text-white/90">
              <span className="font-bold">{t("onboarding.dailyGoalLabel")}</span>{" "}
              {t("onboarding.dailyGoalFresh", { minutes: goalMinutes })}
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-wp-text-on-panel-muted text-xs font-sans font-semibold">
          <Layers className="size-4" />
          <span>{t("onboarding.step3Config")}</span>
        </div>
      </div>

      {/* ── Right Column / Mobile Layout ────────────────────────────────────── */}
      <div className="flex-1 flex flex-col justify-between p-6 pb-28 md:h-full md:p-8 xl:p-12 min-h-dvh md:min-h-0 overflow-y-auto">
        <header className="w-full flex items-center justify-between z-10 shrink-0 mb-4">
          <span className="font-sans font-black text-foreground text-lg tracking-tight">
            {t("onboarding.yourGoal")}
          </span>
          <span className="text-xs font-sans font-semibold text-muted-foreground bg-muted px-3 py-1 rounded-full border border-border">
            {t("onboarding.step3")}
          </span>
        </header>

        {/* Main Content */}
        <div className="flex-1 flex flex-col items-start w-full max-w-md mx-auto md:mx-0 gap-4 z-10">
          <div>
            <h1 className="font-sans font-black text-foreground text-2xl md:text-3xl leading-tight">
              {t("onboarding.chooseLevel")}
            </h1>
            <p className="font-sans text-muted-foreground text-sm mt-1">
              {t("onboarding.chooseLevelDesc")}
            </p>
          </div>

          {/* Level Cards */}
          <div
            role="radiogroup"
            aria-label={t("onboarding.selectProficiency")}
            className="w-full flex flex-col gap-2"
          >
            {LEVELS.map((item) => {
              const isSelected = level === item.tag;
              return (
                <label
                  key={item.id}
                  className={`relative w-full cursor-pointer text-start p-2.5 rounded-xl border motion-safe:transition-colors flex items-center justify-between gap-2 min-h-14 ${
                    isSelected
                      ? "bg-secondary border-primary border-[2px] shadow-wp-xs"
                      : "bg-wp-card border-border hover:border-primary/40"
                  } has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary`}
                >
                  <input
                    className="sr-only"
                    type="radio"
                    name="starting-level"
                    value={item.tag}
                    checked={isSelected}
                    onChange={() => {
                      setLevel(item.tag);
                      setPlacement(null);
                    }}
                  />
                  <span className="flex items-center gap-3">
                    <span
                      className={`size-8 rounded-lg flex items-center justify-center font-sans font-black text-xs shrink-0 ${
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground border border-border"
                      }`}
                    >
                      {item.tag}
                    </span>
                    <span>
                      <span className="block font-sans font-bold text-foreground text-sm leading-tight">
                        {t(item.titleKey)}
                      </span>
                      <span className="block font-sans text-muted-foreground text-xs mt-0.5">
                        {t(item.subtitleKey)}
                      </span>
                    </span>
                  </span>

                  {isSelected && (
                    <span
                      className="size-5 rounded-full bg-primary flex items-center justify-center shrink-0"
                      aria-hidden
                    >
                      <Check className="size-3 text-primary-foreground" />
                    </span>
                  )}
                </label>
              );
            })}

            <button
              type="button"
              onClick={() => setIsPlacementOpen(true)}
              className="w-full py-2.5 px-4 rounded-xl border border-primary/30 bg-secondary hover:bg-secondary/80 hover:border-primary/50 text-primary font-sans font-bold text-xs flex items-center justify-center gap-2 transition-colors min-h-[44px] cursor-pointer shadow-wp-xs focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <HelpCircle className="size-4" />
              <span>{t("onboarding.testMyLevel")}</span>
            </button>
            {placement && (
              <div
                role="status"
                className="rounded-2xl border border-primary/30 bg-secondary p-4 text-start"
              >
                <p className="font-sans text-sm font-bold text-foreground">
                  {t("onboarding.placementRecommendation", {
                    level: placement.level,
                    unit: COURSE_UNITS[placement.startingUnitId]?.name ?? placement.startingUnitId,
                  })}
                </p>
                <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
                  {placement.listeningAssessed === false && (
                    <span className="block">{t("reviewUpdate.readingBasis")}</span>
                  )}
                  {t("onboarding.placementReason", {
                    correct: placement.correctCount,
                    total: placement.totalQuestions,
                  })}
                </p>
                <p className="mt-2 font-sans text-xs font-semibold text-primary">
                  {t("onboarding.placementOverride")}
                </p>
              </div>
            )}
          </div>

          {/* Learning Goal Selector */}
          {/*
            Daily goal selector. dailyGoalMinutes was already persisted and
            already shown on the dashboard ("Goal: 10 min/day"), but nothing
            could ever change it — setGoalMinutes was declared and never called,
            so the value was permanently the initial 10.
          */}
          <div
            className="w-full flex flex-col gap-2"
            role="group"
            aria-labelledby="daily-goal-heading"
          >
            <h2 id="daily-goal-heading" className="font-sans font-bold text-foreground text-sm">
              {t("onboarding.howLongHeading")}
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {DAILY_GOAL_OPTIONS.map((minutes) => {
                const isSelected = goalMinutes === minutes;
                return (
                  <button
                    key={minutes}
                    type="button"
                    onClick={() => setGoalMinutes(minutes)}
                    aria-pressed={isSelected}
                    className={`min-h-[52px] rounded-2xl border font-sans font-bold text-sm transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary ${
                      isSelected
                        ? "bg-secondary border-primary border-[2px] text-primary"
                        : "bg-wp-card border-border text-foreground hover:border-primary/50"
                    }`}
                  >
                    {`${minutes} ${t("onboarding.min")}`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* A <label> with no control is meaningless to assistive tech. This
              is a group of buttons, so it needs a group name, not a label. */}
          <div
            className="w-full flex flex-col gap-2"
            role="group"
            aria-labelledby="goal-group-heading"
          >
            <h2 id="goal-group-heading" className="font-sans font-bold text-foreground text-sm">
              {t("onboarding.whyLearningHeading")}
            </h2>
            <select
              aria-labelledby="goal-group-heading"
              value={selectedGoal}
              onChange={(event) => {
                const option = GOAL_OPTIONS.find((goal) => goal.id === event.target.value);
                if (option) setSelectedGoal(option.id);
              }}
              className="min-h-12 w-full rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {GOAL_OPTIONS.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {t(goal.labelKey)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Footer CTA */}
        <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-6 py-3 shadow-wp-lg backdrop-blur-md md:sticky md:bottom-1 md:w-full md:max-w-md md:mx-0 md:border-0 md:bg-background md:px-0 md:pt-4 md:pb-0 md:shadow-none md:backdrop-blur-none">
          <div className="mx-auto flex max-w-md flex-row items-center gap-2.5 md:mx-0">
            <button
              type="button"
              onClick={() => dispatch({ type: "ONBOARD_BACK" })}
              aria-label={t("onboarding.backStep")}
              className="shrink-0 px-4 py-4 bg-card border border-border text-foreground rounded-xl font-sans font-bold text-sm min-h-[52px]
                hover:border-primary/40 hover:bg-muted transition-colors flex items-center justify-center gap-2
                focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
              <span>{t("onboarding.backStep")}</span>
            </button>

            <button
              type="button"
              onClick={handleStart}
              className="min-w-0 flex-1 bg-primary rounded-xl px-3 py-4 font-sans font-bold text-primary-foreground text-base min-h-[52px]
                focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary
                shadow-sm transition-all flex items-center justify-center gap-2"
            >
              <span>{t("onboarding.startLearning")}</span>
              <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
            </button>
          </div>
        </footer>

        <div className="md:hidden shrink-0">
          <HomeIndicator />
        </div>
      </div>
    </div>
  );
}
