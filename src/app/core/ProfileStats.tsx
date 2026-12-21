import { RecentLearningSummary } from "./RecentLearningSummary";
import { memo, useMemo, useState } from "react";
import { HelpDisclosure } from "../shared/HelpDisclosure";
import {
  Flame,
  Sparkles,
  BookOpen,
  ShieldCheck,
  Target,
  Brain,
  User as UserIcon,
  LogOut,
  Eye,
  Ear,
  MessageSquareText,
  PenLine,
  Mic,
  Route,
  Download,
} from "lucide-react";
import { motion } from "framer-motion";
import type { Action } from "../types";
import { useProgress } from "../data/progress";
import { useAuth } from "../context/AuthContext";
import { usePwaInstall } from "../shared/usePwaInstall";
import { AuthModal } from "../../features/auth/AuthModal";
import { staggerContainer, staggerItem } from "../shared/animations";
import { LearnerAvatar } from "../shared/LearnerAvatar";
import { useI18n } from "../context/I18nContext";
import { Button, PageContainer, Surface, ProgressBar } from "../shared";
import { summarizeSkillMastery, type MasteryDimension } from "../../features/gamification/sm2";

import { getReviewSchedule } from "../review/reviewSchedule";
import { useReviewDate } from "../shared/useReviewDate";
import { LegacyProgressNotice } from "../shared/LegacyProgressNotice";

interface Props {
  dispatch: React.Dispatch<Action>;
}

export const ProfileStats = memo(function ProfileStats({ dispatch }: Props) {
  const { t } = useI18n();
  const { progress, setPreferences } = useProgress();
  const { user, signOut } = useAuth();
  const { canInstall, install } = usePwaInstall();

  const [showAuthModal, setShowAuthModal] = useState(false);

  const memoryValues = useMemo(() => Object.values(progress.wordMemory), [progress.wordMemory]);

  const strongCount = useMemo(
    () => memoryValues.filter((w) => w.mastery === "strong").length,
    [memoryValues]
  );
  const familiarCount = useMemo(
    () => memoryValues.filter((w) => w.mastery === "familiar").length,
    [memoryValues]
  );
  const learningCount = useMemo(
    () => memoryValues.filter((w) => w.mastery === "learning").length,
    [memoryValues]
  );

  const recallAccuracy = useMemo(() => {
    let totalCorrect = 0;
    let totalRecalls = 0;
    memoryValues.forEach((w) => {
      totalCorrect += w.correctRecalls;
      totalRecalls += w.correctRecalls + w.incorrectRecalls;
    });
    return totalRecalls === 0 ? null : Math.round((totalCorrect / totalRecalls) * 100);
  }, [memoryValues]);

  const reviewDate = useReviewDate();
  const dueCount = getReviewSchedule(progress.wordMemory, reviewDate).due.length;

  const skillSummaries = useMemo(() => summarizeSkillMastery(memoryValues), [memoryValues]);
  const skillMeta: Record<
    MasteryDimension,
    { label: string; description: string; icon: typeof Eye }
  > = {
    "visual-recognition": {
      label: t("profile.skillVisual"),
      description: t("profile.skillVisualDesc"),
      icon: Eye,
    },
    "listening-recognition": {
      label: t("profile.skillListening"),
      description: t("profile.skillListeningDesc"),
      icon: Ear,
    },
    "contextual-comprehension": {
      label: t("profile.skillContext"),
      description: t("profile.skillContextDesc"),
      icon: MessageSquareText,
    },
    "controlled-production": {
      label: t("profile.skillGuidedProduction"),
      description: t("profile.skillGuidedProductionDesc"),
      icon: PenLine,
    },
    "spoken-production": {
      label: t("profile.skillSpeaking"),
      description: t("profile.skillSpeakingDesc"),
      icon: Mic,
    },
    "independent-transfer": {
      label: t("profile.skillTransfer"),
      description: t("profile.skillTransferDesc"),
      icon: Route,
    },
  };

  const STATS = [
    {
      value: `${strongCount}`,
      label: t("profile.strongWords"),
      description: t("profile.strongWordsDesc", { defaultValue: "Multi-interval mastery" }),
      icon: ShieldCheck,
      color: "text-wp-green",
    },
    {
      value: `${familiarCount}`,
      label: t("profile.familiarWords"),
      description: t("profile.familiarWordsDesc", { defaultValue: "Recognized & recalled" }),
      icon: Brain,
      color: "text-wp-blue-foreground",
    },
    {
      value: `${learningCount}`,
      label: t("profile.learningWords"),
      description: t("profile.learningWordsDesc", { defaultValue: "Introduced recently" }),
      icon: BookOpen,
      color: "text-wp-amber-foreground",
    },
    {
      value: recallAccuracy === null ? "—" : `${recallAccuracy}%`,
      label: t("profile.recallAccuracy"),
      description:
        recallAccuracy === null
          ? t("profile.recallNotTestedDesc", { defaultValue: "No drills completed yet" })
          : t("profile.recallAccuracyDesc", { defaultValue: "Prompt recall accuracy" }),
      icon: Target,
      color: "text-primary",
    },
    {
      value: `${dueCount}`,
      label: t("profile.dueForReview"),
      description: t("profile.dueForReviewDesc", { defaultValue: "Scheduled for retention" }),
      icon: Sparkles,
      color: "text-wp-teal",
    },
    {
      value: t(progress.streak === 1 ? "profile.dayCountOne" : "profile.dayCount", {
        count: progress.streak,
      }),
      label: t("profile.activeStreak"),
      description: t("profile.activeStreakDesc", { defaultValue: "Consecutive study days" }),
      icon: Flame,
      color: "text-wp-amber-foreground",
    },
  ];

  return (
    <PageContainer size="wide">
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="flex w-full flex-col gap-3 sm:gap-5"
      >
        {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}

        <div className="grid gap-3 sm:gap-5 xl:grid-cols-[minmax(18rem,0.72fr)_minmax(0,1.28fr)] xl:items-stretch">
          {/* Profile identity and account actions */}
          <Surface
            as="header"
            variant="card"
            radius="lg"
            padding="sm"
            className="flex flex-col gap-2 bg-gradient-to-br from-card to-secondary/30"
          >
            <motion.div
              variants={staggerItem}
              className="flex min-w-0 flex-wrap items-center gap-3"
            >
              <div className="relative size-12 md:size-16 shrink-0 rounded-full overflow-hidden border-[3px] border-primary shadow-wp-xs">
                <LearnerAvatar />
              </div>

              <div className="min-w-0 flex flex-1 flex-col items-stretch gap-1">
                <p className="font-bold text-foreground">{t("profile.learnerLabel")}</p>
                {progress.streak > 0 && (
                  <span className="bg-secondary text-primary font-sans font-semibold text-sm px-3 py-1 rounded-full border border-primary/20 flex items-center gap-1.5">
                    <Flame className="size-3.5 text-wp-amber-foreground" />
                    {t("profile.streakActive", { streak: progress.streak })}
                  </span>
                )}
                {progress.streak > 0 && progress.streakFreezeAvailable > 0 && (
                  <span className="bg-secondary text-foreground font-sans font-medium text-xs px-2.5 py-1 rounded-full border border-border flex items-center gap-1.5">
                    <ShieldCheck className="size-3.5 text-wp-green" />
                    {t("profile.streakShieldActive")}
                  </span>
                )}
                <p className="text-sm text-muted-foreground font-medium">
                  {user
                    ? t("profile.signedInStatus", { defaultValue: "Signed in · Cloud sync active" })
                    : t("profile.savedOnDevice")}
                </p>
              </div>
            </motion.div>

            {/* Account actions; global appearance and accessibility live in the sidebar. */}
            <motion.div variants={staggerItem} className="flex flex-wrap items-center gap-2.5">
              {canInstall && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={install}
                  aria-label={t("pwa.installApp", { defaultValue: "Install WordPix App" })}
                  iconLeft={<Download className="size-4 text-primary" aria-hidden />}
                  className="rounded-xl font-bold"
                >
                  <span>{t("pwa.installApp", { defaultValue: "Install App" })}</span>
                </Button>
              )}
              {user ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={signOut}
                  aria-label={t("profile.signOut")}
                  iconLeft={<LogOut className="size-4" aria-hidden />}
                >
                  <span>{t("profile.signOut")}</span>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAuthModal(true)}
                  iconLeft={<UserIcon className="size-4" aria-hidden />}
                >
                  {t("profile.signInSync")}
                </Button>
              )}
            </motion.div>

            <details className="rounded-xl border border-border bg-card px-3">
              <summary className="flex min-h-11 cursor-pointer flex-wrap items-center justify-between gap-1 py-2 text-sm font-semibold text-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary">
                <span>{t("profile.editGoal")}</span>
                <span className="text-xs text-foreground sm:text-sm">
                  {t(`profile.goals.${progress.goal}`)} ·{" "}
                  {t("profile.goalMinutes", { minutes: progress.dailyGoalMinutes })}
                </span>
              </summary>
              <div className="flex flex-col gap-3 border-t border-border py-3">
                <label className="flex flex-col gap-1 text-sm font-semibold">
                  <span id="profile-learning-goal">{t("profile.editGoal")}</span>
                  <select
                    aria-labelledby="profile-learning-goal"
                    value={progress.goal}
                    onChange={(event) => {
                      const goal = event.target.value;
                      if (
                        goal === "everyday" ||
                        goal === "travel" ||
                        goal === "work" ||
                        goal === "school" ||
                        goal === "conversation"
                      ) {
                        setPreferences({ goal });
                      }
                    }}
                    className="min-h-11 rounded-xl border border-border bg-card px-3 text-foreground focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {[
                      ...new Set([
                        "everyday",
                        "travel",
                        "work",
                        "school",
                        "conversation",
                        progress.goal,
                      ]),
                    ].map((goal) => (
                      <option key={goal} value={goal}>
                        {t(`profile.goals.${goal}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-sm font-semibold">
                  <span id="profile-daily-goal">{t("profile.editDailyGoal")}</span>
                  <select
                    aria-labelledby="profile-daily-goal"
                    value={progress.dailyGoalMinutes}
                    onChange={(event) =>
                      setPreferences({ dailyGoalMinutes: Number(event.target.value) })
                    }
                    className="min-h-11 rounded-xl border border-border bg-card px-3 text-foreground focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {Array.from(new Set([5, 10, 15, 20, 30, progress.dailyGoalMinutes]))
                      .sort((a, b) => a - b)
                      .map((minutes) => (
                        <option key={minutes} value={minutes}>
                          {t("profile.goalMinutes", { minutes })}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
              {/* Target CEFR Level Quick-Switcher */}
              <motion.div
                variants={staggerItem}
                className="flex flex-col gap-1.5 border-t border-border pt-3 md:border-t-0 md:pt-0 xl:border-t xl:pt-3"
              >
                <p className="text-sm text-muted-foreground">
                  {t("ux.levelCoverage", { level: progress.englishLevel })}
                </p>
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {t("settings.targetLevel")}
                </span>
                <div
                  role="group"
                  aria-label={t("settings.targetLevel")}
                  className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
                >
                  {(["A1", "A2", "B1", "B2", "C1", "C2"] as const).map((lvl) => {
                    const selected = progress.englishLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setPreferences({ englishLevel: lvl })}
                        className={`min-h-[44px] min-w-[44px] flex-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer ${
                          selected
                            ? "bg-primary text-primary-foreground shadow-wp-xs"
                            : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                        }`}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </details>
          </Surface>

          <LegacyProgressNotice />
          {/* Stats grid */}
          <motion.section
            variants={staggerItem}
            aria-label={t("profile.statsAria")}
            className="flex min-w-0 flex-col"
          >
            <h2
              className={`${memoryValues.length === 0 ? "sr-only" : "mb-3"} font-sans text-lg font-bold text-foreground`}
            >
              {t("profile.retentionMeasures")}
            </h2>
            {memoryValues.length > 0 && (
              <Button
                className="mb-3 self-start"
                onClick={() => dispatch({ type: "GO", to: dueCount > 0 ? "practice" : "learn" })}
              >
                {dueCount > 0 ? t("profile.reviewDueWords") : t("profile.continueLearning")}
              </Button>
            )}
            {memoryValues.length === 0 ? (
              <Surface
                variant="card"
                radius="lg"
                padding="sm"
                className="flex flex-col gap-2 min-[360px]:flex-row min-[360px]:items-center"
              >
                <Brain className="size-6 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-foreground">{t("profile.statsEmptyTitle")}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("profile.statsEmptyHint")}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => dispatch({ type: "GO", to: "learn" })}
                >
                  {t("nav.learn")}
                </Button>
              </Surface>
            ) : (
              <>
                <dl className="grid grid-cols-2 gap-4 border-y border-border py-4 sm:grid-cols-3">
                  {STATS.map(({ value, label, icon: Icon, color }) => (
                    <div key={label} className="flex flex-col gap-2 px-2">
                      <dt className="flex items-center gap-2 font-sans text-sm font-bold leading-tight text-foreground">
                        <Icon className={`size-4 shrink-0 ${color}`} aria-hidden />
                        {label}
                      </dt>
                      <dd className="font-sans text-2xl font-black leading-none text-foreground">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-border bg-wp-card p-4 shadow-wp-xs">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-foreground">{t("lesson.retentionBalance")}</span>
                    <span className="text-primary font-black">
                      {t(memoryValues.length === 1 ? "lesson.wordTracked" : "lesson.wordsTracked", {
                        count: memoryValues.length,
                      })}
                    </span>
                  </div>
                  <div
                    className="relative flex h-3 w-full overflow-hidden rounded-full border border-border bg-muted"
                    role="img"
                    aria-label={`${t("lesson.retentionBalance")}: ${strongCount} ${t("lesson.strongRetention")}, ${familiarCount} ${t("lesson.familiarRetention")}, ${learningCount} ${t("lesson.learningRetention")}`}
                  >
                    <div
                      style={{ width: `${Math.round((strongCount / memoryValues.length) * 100)}%` }}
                      className="h-full bg-wp-green transition-all"
                    />
                    <div
                      style={{
                        width: `${Math.round((familiarCount / memoryValues.length) * 100)}%`,
                      }}
                      className="h-full bg-wp-blue transition-all"
                    />
                    <div
                      style={{
                        width: `${Math.round((learningCount / memoryValues.length) * 100)}%`,
                      }}
                      className="h-full bg-wp-amber transition-all"
                    />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between text-[11px] font-bold text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-wp-green" aria-hidden="true" />
                      <span>
                        {t("lesson.strongRetention")} ({strongCount})
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-wp-blue" aria-hidden="true" />
                      <span>
                        {t("lesson.familiarRetention")} ({familiarCount})
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-wp-amber" aria-hidden="true" />
                      <span>
                        {t("lesson.learningRetention")} ({learningCount})
                      </span>
                    </span>
                  </div>
                </div>
              </>
            )}
            {memoryValues.length > 0 && (
              <HelpDisclosure label={t("reviewUpdate.progressTerms")}>
                <dl className="space-y-3">
                  {STATS.map(({ label, description }) => (
                    <div key={label}>
                      <dt className="font-bold">{label}</dt>
                      <dd>{description}</dd>
                    </div>
                  ))}
                </dl>
                <dl className="mt-4 space-y-3">
                  {Object.values(skillMeta).map(({ label, description }) => (
                    <div key={label}>
                      <dt className="font-bold">{label}</dt>
                      <dd>{description}</dd>
                    </div>
                  ))}
                </dl>
              </HelpDisclosure>
            )}
          </motion.section>
        </div>

        <RecentLearningSummary />

        {memoryValues.length > 0 && (
          <details
            open={skillSummaries.some((summary) => summary.attempts > 0)}
            className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-wp-xs"
          >
            <summary className="min-h-11 cursor-pointer rounded-lg py-2 text-base font-semibold text-foreground focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary">
              {t("ux.skillDetails")}
            </summary>
            <motion.section
              variants={staggerItem}
              aria-labelledby="skill-mastery-heading"
              className="pt-2"
            >
              <div className="mb-3">
                <h2
                  id="skill-mastery-heading"
                  className="font-sans text-lg font-bold text-foreground"
                >
                  {t("profile.skillMasteryTitle")}
                </h2>
                <p className="mt-1 max-w-3xl font-sans text-base leading-relaxed text-muted-foreground">
                  {t("profile.skillMasteryDescription")}
                </p>
              </div>
              <div className="flex flex-col divide-y divide-border border-y border-border">
                {skillSummaries.map((summary) => {
                  const meta = skillMeta[summary.dimension];
                  const Icon = meta.icon;
                  return (
                    <Surface
                      key={summary.dimension}
                      variant="flat"
                      radius="none"
                      padding="none"
                      className="grid min-w-0 gap-3 py-4 sm:grid-cols-[minmax(10rem,0.7fr)_minmax(0,1.3fr)] sm:items-center"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex size-11 shrink-0 items-center justify-center text-primary">
                          <Icon className="size-5" aria-hidden />
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-sans text-base font-bold text-foreground break-words">
                            {meta.label}
                          </h3>
                        </div>
                      </div>
                      {summary.attempts > 0 ? (
                        <div className="space-y-2">
                          <div className="flex items-baseline justify-between gap-3 text-base">
                            <span className="font-semibold text-foreground">
                              {t("profile.skillEvidence", {
                                established: summary.establishedWords,
                                practiced: summary.practicedWords,
                              })}
                            </span>
                            <span className="font-black text-primary">
                              {t("profile.skillAccuracy", { percent: summary.accuracy })}
                            </span>
                          </div>
                          <ProgressBar
                            progressPercent={summary.accuracy}
                            size="sm"
                            showMilestones
                            ariaLabel={t("profile.skillProgressAria", {
                              skill: meta.label,
                              percent: summary.accuracy,
                            })}
                          />
                        </div>
                      ) : (
                        <p className="min-w-0 break-words font-sans text-sm font-semibold text-muted-foreground">
                          {t("profile.skillNotPracticed")}
                        </p>
                      )}
                    </Surface>
                  );
                })}
              </div>
            </motion.section>
          </details>
        )}
        <section className="border-t border-border py-3" aria-labelledby="release-notes-heading">
          <h2 id="release-notes-heading" className="text-lg font-bold text-foreground">
            {t("releaseNotes.pageTitle")}
          </h2>
          <p className="mt-2 text-base text-muted-foreground">
            {t("releaseNotes.pageDescription")}
          </p>
          <button
            type="button"
            onClick={() => dispatch({ type: "GO", to: "release-notes" })}
            className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-primary/30 bg-secondary px-4 py-2 text-base font-semibold text-primary hover:bg-secondary/80 hover:border-primary/50 shadow-wp-xs transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
          >
            {t("releaseNotes.viewAll")}
          </button>
        </section>
      </motion.div>
    </PageContainer>
  );
});
