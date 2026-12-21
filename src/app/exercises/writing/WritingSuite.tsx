import { memo, useCallback, useMemo, useState } from "react";
import type { Action } from "../../types";
import { BEDROOM_VOCABULARY } from "../../data/courseCatalog";
import { WordImage } from "../../shared/WordImage";
import { LessonHeader } from "../../shared/LessonHeader";
import { PrimaryButton } from "../../shared/PrimaryButton";

import { PenTool } from "lucide-react";
import { useSound } from "../../shared/useSound";
import { useAccessibility } from "../../shared/useAccessibilityPreferences";
import { useCountdown } from "../../shared/useCountdown";
import { ExerciseTimer } from "../../shared/ExerciseTimer";
import { shuffleArray } from "../../../utils/shuffle";
import { useI18n } from "../../context/I18nContext";

interface Props {
  dispatch: React.Dispatch<Action>;
}

// 8. Writing Results
export const ExWritingResults = memo(function ExWritingResults({ dispatch }: Props) {
  const { t } = useI18n();
  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-secondary flex flex-col items-center justify-center-safe p-6 text-center">
      <div className="size-24 rounded-3xl bg-secondary border border-primary/30 flex items-center justify-center shadow-2xl mb-4">
        <PenTool className="size-12 text-primary" />
      </div>
      <h1 className="font-sans font-black text-foreground text-3xl">
        {t("suites.writingComplete")}
      </h1>
      <p className="font-sans text-muted-foreground text-sm mt-1 max-w-md">
        {t("suites.writingCompleteDesc")}
      </p>
      <PrimaryButton
        variant="brand"
        label={t("suites.backToExercises")}
        onClick={() => dispatch({ type: "GO", to: "practice" })}
      />
    </div>
  );
});

// 9. Timed Writing Sprint
//
// This screen used to render the literal text "0:30 SPRINT" with no timer, no
// input, and a button that navigated away. It is now a real spelling sprint:
// the learner types each word from its picture, answers are checked, and the
// countdown is pausable, extendable, and can be switched off entirely.
const SPRINT_SECONDS = 60;

export const ExWritingTimedSprint = memo(function ExWritingTimedSprint({ dispatch }: Props) {
  const { t } = useI18n();
  const { accessibility } = useAccessibility();
  const timed = accessibility.timedExercises;
  const { playCorrect, playIncorrect } = useSound();

  const words = useMemo(() => shuffleArray(BEDROOM_VOCABULARY).slice(0, 10), []);
  const [index, setIndex] = useState(0);
  const [entry, setEntry] = useState("");
  const [correct, setCorrect] = useState<string[]>([]);
  const [missed, setMissed] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);

  const finish = useCallback(() => setFinished(true), []);
  const countdown = useCountdown({
    seconds: SPRINT_SECONDS,
    enabled: timed,
    autoStart: timed,
    onExpire: finish,
  });

  const current = words[index];
  const isLast = index >= words.length - 1;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (finished || !current || !entry.trim()) return;

    const isRight = entry.trim().toLowerCase() === current.label.toLowerCase();
    if (isRight) {
      setCorrect((c) => [...c, current.id]);
      playCorrect();
    } else {
      setMissed((m) => [...m, current.id]);
      playIncorrect();
    }

    setEntry("");
    if (isLast) finish();
    else setIndex((i) => i + 1);
  };

  if (finished) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto bg-background flex flex-col">
        <LessonHeader
          title={t("suites.timedWritingSprint")}
          current={words.length}
          total={words.length}
          onBack={() => dispatch({ type: "GO", to: "practice" })}
          onClose={() => dispatch({ type: "GO", to: "home" })}
        />
        <div className="flex-1 max-w-2xl mx-auto w-full p-5 flex flex-col gap-5">
          <div
            role="status"
            className="bg-wp-card border border-border rounded-3xl p-6 flex flex-col items-center gap-2 text-center"
          >
            <span className="font-sans font-black text-foreground text-3xl">
              {t("suites.spelledCorrectly", {
                correct: correct.length,
                total: correct.length + missed.length,
              })}
            </span>
            <p className="font-sans text-sm text-muted-foreground">
              {missed.length === 0
                ? t("suites.allWordsCorrect")
                : t("suites.worthAnotherLook", {
                    words: missed
                      .map((id) => BEDROOM_VOCABULARY.find((w) => w.id === id)?.label)
                      .filter(Boolean)
                      .join(", "),
                  })}
            </p>
          </div>
          <PrimaryButton
            variant="brand"
            label={t("suites.backToExercises")}
            onClick={() => dispatch({ type: "GO", to: "practice" })}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="wp-question-screen bg-background">
      <LessonHeader
        title={t("suites.timedWritingSprint")}
        current={index + 1}
        total={words.length}
        onBack={() => dispatch({ type: "GO", to: "practice" })}
        onClose={() => dispatch({ type: "GO", to: "home" })}
      />
      <div className="wp-question-scroll wp-layout-gutter flex flex-col">
        <div className="wp-skill-workspace wp-container-content flex flex-1 min-h-min flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-sans font-bold text-sm text-foreground">
              {t("suites.wordOf", { current: index + 1, total: words.length })}
            </span>
            <ExerciseTimer
              countdown={countdown}
              enabled={timed}
              label={t("suites.sprintTimeRemaining")}
            />
          </div>

          <div className="wp-question-layout wp-question-with-media">
            <div
              data-exercise-zone="media"
              className="wp-question-media wp-question-media--fitted relative rounded-2xl overflow-hidden border border-border bg-muted"
            >
              <WordImage
                word={current}
                altMode="assessment"
                optionIndex={index}
                className="size-full object-cover object-center"
              />
            </div>

            <form data-exercise-zone="activity" onSubmit={submit} className="flex flex-col gap-3">
              <label
                htmlFor="sprint-entry"
                data-question-prompt
                className="wp-question-prompt font-sans"
              >
                {t("suites.typeWordForPicture")}
              </label>
              <input
                id="sprint-entry"
                value={entry}
                onChange={(e) => setEntry(e.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                lang="en"
                dir="ltr"
                className="w-full min-h-[52px] bg-wp-card border-2 border-border rounded-2xl px-4 font-sans text-foreground text-base focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
              />
              <PrimaryButton
                variant="brand"
                label={isLast ? t("suites.finishSprint") : t("suites.nextWord")}
                type="submit"
              />
            </form>
          </div>
        </div>
      </div>
    </div>
  );
});
