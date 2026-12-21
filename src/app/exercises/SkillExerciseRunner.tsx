import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { Volume2, RotateCcw, CheckCircle2, XCircle } from "lucide-react";
import type { Action } from "../types";
import { findLoadedWord } from "../data/vocabulary";
import { LessonHeader } from "../shared/LessonHeader";
import { PrimaryButton } from "../shared/PrimaryButton";
import { SecondaryButton } from "../shared/SecondaryButton";
import { WordImage } from "../shared/WordImage";
import { ClozeText } from "../shared/SentenceBlank";
import { ExerciseTimer } from "../shared/ExerciseTimer";
import { useCountdown } from "../shared/useCountdown";
import { useAudio } from "../shared/useAudio";
import { useSound } from "../shared/useSound";
import { useAccessibility, formatNumber } from "../shared/useAccessibilityPreferences";
import { shuffleArray } from "../../utils/shuffle";
import { useI18n } from "../context/I18nContext";
import { useDevicePreference, isTextInput } from "../shared/devicePreferences";
import {
  isChoiceCorrect,
  isEntryCorrect,
  isMultiCorrect,
  isOrderCorrect,
  isSortCorrect,
  isGraded,
  type ExerciseDefinition,
  type ExerciseTask,
} from "./taskTypes";

interface Props {
  definition: ExerciseDefinition;
  dispatch: React.Dispatch<Action>;
}

type Verdict = "correct" | "incorrect" | "acknowledged";

/**
 * Runs an ExerciseDefinition.
 *
 * One implementation of scoring, feedback, keyboard operation, focus, and live
 * announcements for every hub screen — previously each screen either
 * reimplemented a slice of this or, far more often, skipped it entirely and
 * just navigated away.
 */
export const SkillExerciseRunner = memo(function SkillExerciseRunner({
  definition,
  dispatch,
}: Props) {
  const { t } = useI18n();
  const { accessibility } = useAccessibility();
  const shortcutsEnabled = useDevicePreference("character-shortcuts");
  const { speak } = useAudio();
  const { playCorrect, playIncorrect, playClick } = useSound();

  const [index, setIndex] = useState(0);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [finished, setFinished] = useState(false);

  // Per-task answer state.
  const [choice, setChoice] = useState<string | null>(null);
  const [entry, setEntry] = useState("");
  const [multi, setMulti] = useState<string[]>([]);
  const [arrangement, setArrangement] = useState<string[]>([]);
  const [placements, setPlacements] = useState<Record<string, string>>({});
  const [announcement, setAnnouncement] = useState("");

  const task: ExerciseTask | undefined = definition.tasks[index];
  const timed = accessibility.timedExercises && definition.timeLimitSeconds !== undefined;

  const finish = useCallback(() => setFinished(true), []);
  const countdown = useCountdown({
    seconds: definition.timeLimitSeconds ?? 0,
    enabled: timed,
    autoStart: timed,
    onExpire: finish,
  });

  const tokenPool = useMemo(
    () => (task?.kind === "order" ? shuffleArray(task.solution) : []),
    [task]
  );

  // A linear scan over every unit's words used to be the only way to resolve
  // this id, and it was also what kept all 182 units in the main bundle. The
  // id map covers whatever has been loaded, which includes the unit this
  // exercise belongs to.
  const imageWord = useMemo(
    () => (task?.imageWordId ? findLoadedWord(task.imageWordId) : undefined),
    [task]
  );

  // Speak the prompt audio when a listening task opens.
  useEffect(() => {
    if (accessibility.autoPlayAudio === false) return undefined;
    if (!task?.audioText) return undefined;
    const t = setTimeout(() => {
      speak(task.audioText as string);
    }, 200);
    return () => clearTimeout(t);
  }, [task, speak, accessibility.autoPlayAudio]);

  const resetAnswer = useCallback(() => {
    setChoice(null);
    setEntry("");
    setMulti([]);
    setArrangement([]);
    setPlacements({});
    setVerdict(null);
  }, []);

  const check = useCallback(() => {
    if (!task || verdict) return;

    if (!isGraded(task)) {
      setVerdict("acknowledged");
      setAnnouncement(t("skillRunner.acknowledgedAnnouncement"));
      return;
    }

    let correct = false;
    if (task.kind === "choice") correct = choice !== null && isChoiceCorrect(task, choice);
    else if (task.kind === "entry") correct = isEntryCorrect(task, entry);
    else if (task.kind === "multi") correct = isMultiCorrect(task, multi);
    else if (task.kind === "order") correct = isOrderCorrect(task, arrangement);
    else if (task.kind === "sort") correct = isSortCorrect(task, placements);

    setVerdict(correct ? "correct" : "incorrect");
    setResults((r) => [...r, correct]);
    setAnnouncement(
      correct ? t("skillRunner.correctAnnouncement") : t("skillRunner.incorrectAnnouncement")
    );
    if (correct) playCorrect();
    else playIncorrect();
  }, [task, verdict, choice, entry, multi, arrangement, placements, playCorrect, playIncorrect, t]);

  const next = useCallback(() => {
    resetAnswer();
    if (index + 1 >= definition.tasks.length) finish();
    else setIndex((i) => i + 1);
  }, [index, definition.tasks.length, finish, resetAnswer]);

  // Auto-advance on correct answer. Gated on the learner's auto-advance
  // setting like every other drill, and disarmed under reduced motion so the
  // feedback is never pulled away on a timer the learner asked to avoid.
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    if (verdict !== "correct") return undefined;
    if (!accessibility.autoAdvance) return undefined;
    if (accessibility.reduceMotion || prefersReducedMotion) return undefined;
    const timer = setTimeout(() => {
      next();
    }, 750);
    return () => clearTimeout(timer);
  }, [verdict, next, accessibility.autoAdvance, accessibility.reduceMotion, prefersReducedMotion]);

  // Keyboard shortcut: number keys 1-9 pick choice options.
  useEffect(() => {
    if (!shortcutsEnabled || verdict !== null || !task || task.kind !== "choice") return;

    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTextInput(e.target)) return;
      const num = Number.parseInt(e.key, 10);
      if (Number.isNaN(num) || num < 1) return;
      const opt = task.options[num - 1];
      if (!opt) return;
      e.preventDefault();
      playClick();
      setChoice(opt.id);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [task, verdict, playClick, shortcutsEnabled]);

  if (!task || finished) {
    const scoredTasks = definition.tasks.filter(isGraded);
    const gradedCount = scoredTasks.length;
    const score = results.filter(Boolean).length;
    const answered = results.length;

    return (
      <div className="flex-1 min-h-0 overflow-y-auto bg-background flex flex-col">
        <LessonHeader
          title={definition.title}
          current={definition.step}
          total={definition.totalSteps}
          progressLabel={t("skillRunner.progressLabel")}
          progressAriaLabel={t("skillRunner.progressAria", {
            current: definition.step,
            total: definition.totalSteps,
          })}
          progressAriaValueText={t("skillRunner.progressAria", {
            current: definition.step,
            total: definition.totalSteps,
          })}
          onBack={() => dispatch({ type: "GO", to: "practice" })}
          onClose={() => dispatch({ type: "GO", to: "home" })}
        />
        <div className="flex-1 max-w-2xl mx-auto w-full p-4 sm:p-6 flex flex-col gap-5 justify-center">
          <div
            role="status"
            className="bg-wp-card border border-border rounded-3xl p-6 flex flex-col items-center gap-2 text-center"
          >
            <CheckCircle2 className="size-12 text-wp-green" aria-hidden />
            <h2 className="font-sans font-black text-foreground text-2xl">
              {t("skillRunner.exerciseComplete")}
            </h2>
            {gradedCount > 0 ? (
              <p className="font-sans text-sm text-muted-foreground">
                {t("skillRunner.scoreResult", {
                  score: formatNumber(score, accessibility.numeralSystem),
                  total: formatNumber(answered, accessibility.numeralSystem),
                })}
              </p>
            ) : (
              <p className="font-sans text-sm text-muted-foreground">
                {t("skillRunner.practiceNotScored")}
              </p>
            )}
          </div>
          <PrimaryButton
            variant="brand"
            label={t("skillRunner.backToHub")}
            onClick={() => dispatch({ type: "GO", to: "practice" })}
          />
        </div>
      </div>
    );
  }

  const canCheck =
    (task.kind === "choice" && choice !== null) ||
    (task.kind === "entry" && entry.trim().length > 0) ||
    (task.kind === "multi" && multi.length > 0) ||
    (task.kind === "order" && arrangement.length === task.solution.length) ||
    (task.kind === "sort" && Object.keys(placements).length === task.items.length) ||
    task.kind === "practice";

  return (
    <div className="wp-question-screen bg-background">
      <LessonHeader
        title={definition.title}
        current={index + 1}
        total={definition.tasks.length}
        subtitle={
          <span>
            {t("exercise.questionOf", {
              current: formatNumber(index + 1, accessibility.numeralSystem),
              total: formatNumber(definition.tasks.length, accessibility.numeralSystem),
            })}
          </span>
        }
        progressLabel={t("skillRunner.progressLabel")}
        progressAriaLabel={t("skillRunner.progressAria", {
          current: index + 1,
          total: definition.tasks.length,
        })}
        progressAriaValueText={t("skillRunner.progressAria", {
          current: index + 1,
          total: definition.tasks.length,
        })}
        onBack={() => dispatch({ type: "GO", to: "practice" })}
        onClose={() => dispatch({ type: "GO", to: "home" })}
      />

      <div className="wp-question-scroll wp-layout-gutter flex flex-col">
        <div className="wp-skill-workspace wp-container-content flex flex-1 min-h-min flex-col gap-3">
          {definition.timeLimitSeconds !== undefined && (
            <div className="flex flex-wrap items-center justify-end gap-3">
              <ExerciseTimer countdown={countdown} enabled={timed} />
            </div>
          )}

          <div className={`wp-question-layout ${imageWord ? "wp-question-with-media" : ""}`}>
            {imageWord && (
              <div
                data-exercise-zone="media"
                className="wp-question-media wp-question-media--fitted overflow-hidden rounded-2xl border border-border bg-muted relative"
              >
                <WordImage
                  word={imageWord}
                  altMode={
                    task.kind === "choice" && !task.optionsAreImages ? "assessment" : "learning"
                  }
                  className="size-full object-cover object-center block"
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
            )}

            <div data-exercise-zone="activity" className="flex min-w-0 flex-col gap-4">
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-wp-xs">
                <h2
                  data-question-prompt
                  className="wp-question-prompt min-w-0 flex-1 break-words font-sans text-pretty"
                  lang="en"
                  dir="ltr"
                >
                  <ClozeText text={task.prompt} />
                </h2>
                {task.audioText && (
                  <button
                    type="button"
                    onClick={() => speak(task.audioText as string)}
                    aria-label={t("exercise.replayAudio")}
                    className="flex shrink-0 items-center gap-1.5 min-h-11 min-w-11 px-3 rounded-xl border border-primary/30 bg-secondary text-primary text-sm font-sans font-bold hover:border-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Volume2 className="size-4" aria-hidden />
                    <span>{t("exercise.replay")}</span>
                  </button>
                )}
              </div>

              <TaskBody
                task={task}
                disabled={verdict !== null}
                choice={choice}
                setChoice={setChoice}
                entry={entry}
                setEntry={setEntry}
                multi={multi}
                setMulti={setMulti}
                arrangement={arrangement}
                setArrangement={setArrangement}
                tokenPool={tokenPool}
                placements={placements}
                setPlacements={setPlacements}
              />

              <div
                role="status"
                aria-atomic="true"
                className={
                  verdict
                    ? `rounded-2xl border p-4 flex items-start gap-3 ${
                        verdict === "correct"
                          ? "border-wp-green bg-wp-green-light/40"
                          : verdict === "incorrect"
                            ? "border-wp-rose bg-wp-rose-light/40"
                            : "border-border bg-wp-card"
                      }`
                    : "sr-only"
                }
              >
                {verdict && (
                  <>
                    {verdict === "correct" ? (
                      <CheckCircle2 className="size-5 text-wp-green shrink-0 mt-0.5" aria-hidden />
                    ) : verdict === "incorrect" ? (
                      <XCircle className="size-5 text-wp-rose shrink-0 mt-0.5" aria-hidden />
                    ) : null}
                    <div className="min-w-0 space-y-1">
                      <p className="font-sans font-bold text-foreground">{announcement}</p>
                      <p
                        lang="en"
                        dir="ltr"
                        className="break-words font-sans text-sm text-foreground"
                      >
                        {task.explanation}
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-col gap-2">
                {verdict ? (
                  <PrimaryButton
                    variant="brand"
                    label={
                      index + 1 >= definition.tasks.length
                        ? t("skillRunner.seeResults")
                        : t("skillRunner.nextQuestion")
                    }
                    onClick={next}
                  />
                ) : (
                  <PrimaryButton
                    variant="brand"
                    label={t(
                      task.kind === "practice"
                        ? "skillRunner.completePractice"
                        : "skillRunner.checkAnswer"
                    )}
                    onClick={check}
                    disabled={!canCheck}
                  />
                )}
                {task.kind === "order" && arrangement.length > 0 && !verdict && (
                  <SecondaryButton
                    label={t("skillRunner.clearMySentence")}
                    onClick={() => setArrangement([])}
                  />
                )}
              </div>

              {task.kind === "choice" && shortcutsEnabled && !verdict && (
                <p className="font-sans text-xs text-muted-foreground text-center">
                  {t("skillRunner.optionKeyHint")}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

interface BodyProps {
  task: ExerciseTask;
  disabled: boolean;
  choice: string | null;
  setChoice: (v: string) => void;
  entry: string;
  setEntry: (v: string) => void;
  multi: string[];
  setMulti: (v: string[]) => void;
  arrangement: string[];
  setArrangement: (v: string[]) => void;
  tokenPool: string[];
  placements: Record<string, string>;
  setPlacements: (v: Record<string, string>) => void;
}

const optionClasses = (selected: boolean) =>
  `w-full min-h-12 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl border-2 font-sans font-semibold text-base text-start motion-safe:transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-100 ${
    selected
      ? "border-primary bg-secondary text-primary"
      : "border-border bg-wp-card text-foreground hover:border-primary/50"
  }`;

function TaskBody({
  task,
  disabled,
  choice,
  setChoice,
  entry,
  setEntry,
  multi,
  setMulti,
  arrangement,
  setArrangement,
  tokenPool,
  placements,
  setPlacements,
}: BodyProps) {
  const { t } = useI18n();
  const { accessibility } = useAccessibility();
  if (task.kind === "choice") {
    return (
      <div role="group" aria-label={task.prompt} className="flex flex-col gap-2.5">
        {task.options.map((option, i) => (
          <button
            key={option.id}
            type="button"
            disabled={disabled}
            aria-pressed={choice === option.id}
            onClick={() => setChoice(option.id)}
            className={`${optionClasses(choice === option.id)} flex items-center gap-3`}
          >
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background font-bold text-foreground"
              aria-hidden
            >
              {formatNumber(i + 1, accessibility.numeralSystem)}
            </span>
            <span lang="en" dir="ltr" className="min-w-0 flex-1 break-words">
              {option.label}
            </span>
            {choice === option.id && <CheckCircle2 className="size-5 shrink-0" aria-hidden />}
          </button>
        ))}
      </div>
    );
  }

  if (task.kind === "multi") {
    return (
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2 font-semibold text-foreground">
          {t("skillRunner.chooseAllThatApply", { prompt: task.prompt })}
        </legend>
        {task.options.map((option) => {
          const checked = multi.includes(option.id);
          return (
            <label
              key={option.id}
              className={`flex items-center gap-3 cursor-pointer ${optionClasses(checked)}`}
            >
              <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={() =>
                  setMulti(checked ? multi.filter((id) => id !== option.id) : [...multi, option.id])
                }
                className="size-5 shrink-0 accent-[var(--wp-brand)]"
              />
              <span lang="en" dir="ltr" className="min-w-0 break-words">
                {option.label}
              </span>
            </label>
          );
        })}
      </fieldset>
    );
  }

  if (task.kind === "entry") {
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor="task-entry" className="font-sans font-bold text-sm text-foreground">
          {t("skillRunner.yourAnswer")}
        </label>
        <input
          id="task-entry"
          value={entry}
          disabled={disabled}
          onChange={(e) => setEntry(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          lang="en"
          dir="ltr"
          className="w-full min-h-[52px] bg-wp-card border-2 border-border rounded-2xl px-4 font-sans text-foreground text-base focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
        />
      </div>
    );
  }

  if (task.kind === "order") {
    const usedCounts = new Map<string, number>();
    for (const token of arrangement) {
      usedCounts.set(token, (usedCounts.get(token) ?? 0) + 1);
    }
    const remaining = tokenPool.filter((token) => {
      const used = usedCounts.get(token) ?? 0;
      if (used > 0) {
        usedCounts.set(token, used - 1);
        return false;
      }
      return true;
    });
    return (
      <div className="flex flex-col gap-3">
        <div
          className="bg-wp-card border-2 border-primary/30 rounded-xl sm:rounded-2xl px-2.5 py-1.5 sm:p-4 min-h-11 sm:min-h-[72px] flex items-center gap-1.5 sm:gap-2 flex-wrap"
          aria-live="polite"
        >
          {arrangement.length === 0 ? (
            <span className="font-sans text-muted-foreground text-xs sm:text-sm">
              {t("skillRunner.buildSentencePrompt")}
            </span>
          ) : (
            arrangement.map((token, i) => (
              <button
                key={`${token}-${i}`}
                type="button"
                disabled={disabled}
                onClick={() => setArrangement(arrangement.filter((_, j) => j !== i))}
                aria-label={t("skillRunner.removeWordAria", { token, pos: i + 1 })}
                className="bg-primary text-primary-foreground px-2.5 py-1 sm:px-3 sm:py-1.5 min-h-[44px] min-w-[44px] rounded-lg sm:rounded-xl font-sans font-bold text-xs sm:text-sm focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {token}
              </button>
            ))
          )}
        </div>

        <div
          className="flex gap-2 flex-wrap"
          role="group"
          aria-label={t("skillRunner.availableWordsAria")}
        >
          {remaining.map((token, i) => (
            <button
              key={`${token}-pool-${i}`}
              type="button"
              disabled={disabled}
              onClick={() => setArrangement([...arrangement, token])}
              aria-label={t("skillRunner.addWordAria", { token })}
              className="bg-wp-card border border-border px-3.5 min-h-[44px] min-w-[44px] rounded-xl font-sans font-semibold text-sm hover:border-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {token}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (task.kind === "sort") {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {task.items.map((item) => (
          <div
            key={item.id}
            className="bg-wp-card border border-border rounded-2xl p-3 flex flex-col gap-2"
          >
            <span className="font-sans font-bold text-sm text-foreground">{item.label}</span>
            <div
              role="group"
              aria-label={t("skillRunner.categoryForAria", { item: item.label })}
              className="flex gap-2 flex-wrap"
            >
              {task.buckets.map((bucket) => {
                const isSelected = placements[item.id] === bucket.id;
                return (
                  <button
                    key={bucket.id}
                    type="button"
                    disabled={disabled}
                    aria-pressed={isSelected}
                    onClick={() => setPlacements({ ...placements, [item.id]: bucket.id })}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] min-w-[44px] rounded-xl border-2 font-sans font-bold text-xs focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors ${
                      isSelected
                        ? "border-primary bg-secondary text-primary shadow-xs"
                        : "border-border bg-background text-muted-foreground hover:border-primary/50"
                    }`}
                  >
                    {isSelected && (
                      <CheckCircle2 className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                    )}
                    <span>{bucket.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // practice
  return (
    <div className="flex flex-col gap-3">
      <div className="bg-secondary border border-primary/20 rounded-2xl p-4 flex flex-col gap-2">
        <span className="font-sans font-bold text-xs uppercase tracking-wider text-primary">
          {t("skillRunner.whatToAimFor")}
        </span>
        <ul className="flex flex-col gap-1 list-disc ps-5">
          {task.guidance.map((line) => (
            <li key={line} className="font-sans text-sm text-foreground">
              {line}
            </li>
          ))}
        </ul>
        <p className="font-sans text-xs text-muted-foreground mt-1">
          <RotateCcw className="inline size-3 me-1" aria-hidden />
          {t("skillRunner.cannotGradeOpen")}
        </p>
      </div>

      {task.freeText && (
        <p className="rounded-xl border border-border bg-wp-card p-3 text-sm font-semibold text-foreground">
          {t("skillRunner.cannotGradeOpen")}
        </p>
      )}
    </div>
  );
}
