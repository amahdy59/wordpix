import { memo, useCallback, useEffect, useMemo, useState } from "react";
import type { Action } from "../../types";
import { BEDROOM_VOCABULARY } from "../../data/courseCatalog";

import { LessonHeader } from "../../shared/LessonHeader";
import { PrimaryButton } from "../../shared/PrimaryButton";
import { Trophy } from "lucide-react";
import { useAudio } from "../../shared/useAudio";
import { useSound } from "../../shared/useSound";
import { useProgress } from "../../data/progress";
import { useAccessibility } from "../../shared/useAccessibilityPreferences";
import { useCountdown } from "../../shared/useCountdown";
import { ExerciseTimer } from "../../shared/ExerciseTimer";
import { useI18n } from "../../context/I18nContext";
import { SentenceBlank } from "../../shared/SentenceBlank";

interface Props {
  dispatch: React.Dispatch<Action>;
}

/** Dictation sprint: duration and replay allowance. */
const DICTATION_SECONDS = 45;
const MAX_REPLAYS = 3;

// 3. Dictation Sprint
export const ExListeningDictationSprint = memo(function ExListeningDictationSprint({
  dispatch,
}: Props) {
  const { t } = useI18n();
  const { accessibility } = useAccessibility();
  const timed = accessibility.timedExercises;
  const { speak } = useAudio();
  const { playCorrect, playIncorrect } = useSound();

  const [typed, setTyped] = useState("");
  const [replaysUsed, setReplaysUsed] = useState(0);
  const [result, setResult] = useState<"correct" | "incorrect" | null>(null);

  const target = useMemo(
    () => BEDROOM_VOCABULARY.find((w) => w.id === "blanket") ?? BEDROOM_VOCABULARY[0],
    []
  );
  const sentence = `The cat is sleeping on the ${target.label.toLowerCase()}`;

  useEffect(() => {
    if (accessibility.autoPlayAudio === false) return undefined;
    const t = setTimeout(() => {
      speak(sentence);
    }, 250);
    return () => clearTimeout(t);
  }, [sentence, speak, accessibility.autoPlayAudio]);

  const reveal = useCallback(() => {
    setResult((current) => current ?? "incorrect");
  }, []);

  const countdown = useCountdown({
    seconds: DICTATION_SECONDS,
    enabled: timed,
    autoStart: timed,
    onExpire: reveal,
  });

  const handleReplay = () => {
    if (replaysUsed >= MAX_REPLAYS) return;
    setReplaysUsed((r) => r + 1);
    speak(sentence);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (result || !typed.trim()) return;
    const isRight = typed.trim().toLowerCase() === target.label.toLowerCase();
    setResult(isRight ? "correct" : "incorrect");
    if (isRight) playCorrect();
    else playIncorrect();
    countdown.pause();
  };

  const replaysLeft = MAX_REPLAYS - replaysUsed;

  return (
    <div className="wp-question-screen bg-background">
      <LessonHeader
        title={t("suites.dictationSprint")}
        current={1}
        total={1}
        onBack={() => dispatch({ type: "GO", to: "practice" })}
        onClose={() => dispatch({ type: "GO", to: "home" })}
      />
      <div className="wp-question-scroll wp-layout-gutter">
        <div className="wp-container-reading flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-wp-card border border-border rounded-2xl p-4">
            <ExerciseTimer
              countdown={countdown}
              enabled={timed}
              label={t("suites.dictationTimeRemaining")}
            />
            <button
              type="button"
              onClick={handleReplay}
              disabled={replaysLeft === 0}
              className="px-3 min-h-[44px] rounded-xl bg-secondary text-primary font-sans font-bold text-xs border border-primary/20 disabled:opacity-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {/* Was "Replays Left: {replays}/3" seeded from useState(2), so it
                opened claiming 2 of 3 before anything had been used. */}
              {t("suites.replaysLeft", { current: replaysLeft, total: MAX_REPLAYS })}
            </button>
          </div>

          <form onSubmit={submit} className="flex flex-col gap-4">
            <h2 data-question-prompt className="wp-question-prompt font-sans" lang="en" dir="ltr">
              {`“The cat is sleeping on the `}
              <SentenceBlank>{typed}</SentenceBlank>
              {`.”`}
            </h2>

            <label htmlFor="dictation-entry" className="sr-only">
              {t("suites.typeMissingWord")}
            </label>
            <input
              id="dictation-entry"
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={result !== null}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              lang="en"
              dir="ltr"
              placeholder={t("listening.missingWordPlaceholder")}
              className="w-full min-h-[52px] bg-background border border-border rounded-xl p-4 font-sans font-bold text-foreground text-base focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
            />

            {result && (
              <div
                role="status"
                className={`rounded-2xl border p-4 font-sans text-sm ${
                  result === "correct"
                    ? "border-feedback-success-border bg-feedback-success-surface text-feedback-success-foreground font-semibold"
                    : "border-feedback-error-border bg-feedback-error-surface text-feedback-error-foreground font-semibold"
                }`}
              >
                {result === "correct"
                  ? t("suites.dictationCorrect", { word: target.label })
                  : t("suites.dictationIncorrect", { word: target.label })}
              </div>
            )}

            {result ? (
              <PrimaryButton
                variant="brand"
                label={t("suites.backToExercises")}
                onClick={() => dispatch({ type: "GO", to: "practice" })}
              />
            ) : (
              <PrimaryButton variant="brand" label={t("suites.submitDictation")} type="submit" />
            )}
          </form>
        </div>
      </div>
    </div>
  );
});

// 7. Lesson Results (Listening)
export const ExListeningResults = memo(function ExListeningResults({ dispatch }: Props) {
  const { t } = useI18n();
  const { progress } = useProgress();
  const strongWords = Object.values(progress.wordMemory).filter(
    (w) => w.mastery === "strong"
  ).length;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-secondary flex flex-col items-center justify-center-safe p-6 text-center">
      <div className="size-24 rounded-3xl bg-wp-amber/20 border border-wp-amber/30 flex items-center justify-center shadow-2xl mb-4">
        <Trophy className="size-12 text-wp-amber-foreground" />
      </div>
      <h1 className="font-sans font-black text-foreground text-3xl">
        {t("suites.listeningComplete")}
      </h1>
      <p className="font-sans text-muted-foreground text-sm mt-1 max-w-md">
        {t("suites.listeningCompleteDesc")}
      </p>
      <div className="grid grid-cols-3 gap-3 w-full max-w-md my-6">
        <div className="bg-wp-card border border-border p-3 rounded-2xl">
          <p className="font-sans font-black text-2xl text-primary">{progress.xp}</p>
          <p className="font-sans text-[11px] text-muted-foreground">{t("suites.totalXp")}</p>
        </div>
        <div className="bg-wp-card border border-border p-3 rounded-2xl">
          <p className="font-sans font-black text-2xl text-wp-blue-foreground">{progress.streak}</p>
          <p className="font-sans text-[11px] text-muted-foreground">{t("suites.dayStreak")}</p>
        </div>
        <div className="bg-wp-card border border-border p-3 rounded-2xl">
          <p className="font-sans font-black text-2xl text-wp-green">{strongWords}</p>
          <p className="font-sans text-[11px] text-muted-foreground">{t("suites.wordsStrong")}</p>
        </div>
      </div>
      <PrimaryButton
        variant="brand"
        label={t("suites.backToExercises")}
        onClick={() => dispatch({ type: "GO", to: "practice" })}
      />
    </div>
  );
});
