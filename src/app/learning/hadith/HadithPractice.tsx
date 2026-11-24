import { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, X, ImageOff } from "lucide-react";
import { useI18n } from "../../../i18n";
import type { HadithExerciseSet } from "./hadithExerciseCatalog";
import { QuizQuestionCard } from "../../shared/QuizQuestionCard";
import { playCorrectSound, playIncorrectSound } from "../../shared/useSound";
import { QuestionImage } from "../../shared/QuestionImage";

function HadithImageClue({
  imageRef,
  prompt,
  alt,
  onAvailability,
}: {
  imageRef: string;
  prompt: string;
  alt: string;
  onAvailability: (available: boolean) => void;
}) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);

  return failed || !imageRef ? (
    <div
      className="flex min-h-36 w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-secondary p-5 text-center"
      role="status"
      aria-label={t("hadith.imageUnavailable") || "Illustration unavailable"}
    >
      <ImageOff className="size-8 text-muted-foreground" aria-hidden />
      <span className="font-semibold text-foreground">
        {t("hadith.imageUnavailable") || "Illustration unavailable"}
      </span>
      <span className="text-sm text-muted-foreground max-w-sm">
        {t("hadith.imageUnavailableDesc") ||
          "The visual illustration could not be displayed. You can retry or answer using the lesson context."}
      </span>
      {imageRef && (
        <button
          type="button"
          onClick={() => {
            setFailed(false);
            onAvailability(false);
          }}
          className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-sm font-bold text-primary hover:bg-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t("action.retry") || "Retry"}
        </button>
      )}
    </div>
  ) : (
    <div className="relative">
      <QuestionImage
        media={{ imagePath: `hadith/v1/images/${imageRef}.png`, imageAlt: alt }}
        reportContext={{ kind: "illustration", wordId: imageRef, text: prompt }}
        onExhausted={() => {
          setFailed(true);
          onAvailability(false);
        }}
        onLoad={() => onAvailability(true)}
        className="block h-auto w-full"
        loading="eager"
      />
    </div>
  );
}

interface Props {
  exerciseSet: HadithExerciseSet;
  onScoreChange: (scorePercent: number) => void;
  onAssessmentAvailability?: (complete: boolean) => void;
}

export function HadithPractice({ exerciseSet, onScoreChange, onAssessmentAvailability }: Props) {
  const { t } = useI18n();
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [sequences, setSequences] = useState<Record<string, string[]>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [availablePictures, setAvailablePictures] = useState<Record<string, boolean>>({});
  const unavailable = exerciseSet.exercises.some(
    (exercise) => exercise.type === "image-choice" && !availablePictures[exercise.id]
  );
  const questionRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    questionRef.current?.focus();
  }, [questionIndex]);

  const results = useMemo(
    () =>
      exerciseSet.exercises.map((exercise) => {
        if (exercise.type === "single-choice" || exercise.type === "image-choice") {
          const answer = choices[exercise.id];
          return { answered: Boolean(answer), correct: answer === exercise.answerId };
        }
        const answer = sequences[exercise.id] ?? [];
        return {
          answered: answer.length === exercise.answerOrder.length,
          correct:
            answer.length === exercise.answerOrder.length &&
            answer.every((itemId, index) => itemId === exercise.answerOrder[index]),
        };
      }),
    [choices, exerciseSet.exercises, sequences]
  );
  const correct = results.filter((result) => result.correct).length;
  const scorePercent = Math.round((correct / exerciseSet.exercises.length) * 100);
  const answered = results.filter((result) => result.answered).length;

  useEffect(() => {
    onScoreChange(scorePercent);
  }, [scorePercent, onScoreChange]);
  useEffect(() => {
    onAssessmentAvailability?.(!unavailable && answered === exerciseSet.exercises.length);
  }, [unavailable, answered, exerciseSet.exercises.length, onAssessmentAvailability]);

  return (
    <section
      className="wp-container-content py-3 sm:py-5"
      aria-labelledby="hadith-practice-heading"
    >
      {Number(exerciseSet.lessonId.slice(-2)) > 5 && (
        <p className="mb-3 text-sm text-muted-foreground">{t("hadith.editorialPreview")}</p>
      )}
      <p className="sr-only">{t("hadith.practiceLabel")}</p>
      <h2
        id="hadith-practice-heading"
        tabIndex={-1}
        className="wp-type-stage-title mt-2 text-foreground outline-none"
      >
        {t("hadith.practiceTitle")}
      </h2>
      <p className="mt-3 text-base font-semibold text-muted-foreground">
        {t("courseLesson.quizHelp")}
      </p>

      <div className="wp-quiz-progress sticky top-[var(--wp-course-nav-height,4.5rem)] z-30 mt-3 bg-background py-2">
        <div className="flex items-center justify-between gap-3 text-base font-black">
          <span>
            {t("quiz.questionOf", {
              current: questionIndex + 1,
              total: exerciseSet.exercises.length,
            })}
          </span>
          <span>{t("quiz.answeredCount", { answered, total: exerciseSet.exercises.length })}</span>
        </div>
        <div
          className="mt-2 h-1 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label={t("hadith.practiceCompletion")}
          aria-valuemin={0}
          aria-valuemax={exerciseSet.exercises.length}
          aria-valuenow={answered}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none"
            style={{ width: `${(answered / exerciseSet.exercises.length) * 100}%` }}
          />
        </div>
      </div>

      {unavailable && (
        <p role="status" className="mt-3 text-base text-muted-foreground">
          {t("hadith.unavailablePractice")}
        </p>
      )}
      <div ref={questionRef} tabIndex={-1} className="mt-3 space-y-3 outline-none">
        {exerciseSet.exercises.slice(questionIndex, questionIndex + 1).map((exercise) => {
          const exerciseIndex = questionIndex;
          const result = results[exerciseIndex];
          if (exercise.type === "single-choice" || exercise.type === "image-choice") {
            return (
              <QuizQuestionCard
                key={exercise.id}
                id={exercise.id}
                index={exerciseIndex}
                question={exercise.prompt}
                value={choices[exercise.id]}
                correctValue={exercise.answerId}
                feedback={<bdi lang="en" dir="ltr">{exercise.feedback}</bdi>}
                disabled={exercise.type === "image-choice" && !availablePictures[exercise.id]}
                onChange={(optionId) => {
                  if (exercise.type === "image-choice" && !availablePictures[exercise.id]) return;
                  const nextChoices = { ...choices, [exercise.id]: optionId };
                  setChoices(nextChoices);
                }}
                options={exercise.options.map((option) => ({
                  value: option.id,
                  label: option.label,
                  accessibleLabel: option.label,
                }))}
                media={
                  exercise.type === "image-choice" ? (
                    <figure className="mx-auto w-full max-w-sm sm:max-w-md overflow-hidden rounded-2xl border border-border bg-muted shadow-wp-sm">
                      <HadithImageClue
                        key={exercise.id}
                        imageRef={exercise.imageRef}
                        prompt={exercise.prompt}
                        alt={t("hadith.practiceImageAlt")}
                        onAvailability={(available) => {
                          setAvailablePictures((previous) =>
                            previous[exercise.id] === available
                              ? previous
                              : { ...previous, [exercise.id]: available }
                          );
                          if (!available)
                            setChoices((previous) => {
                              if (!previous[exercise.id]) return previous;
                              const next = { ...previous };
                              delete next[exercise.id];
                              return next;
                            });
                        }}
                      />
                    </figure>
                  ) : undefined
                }
              />
            );
          }

          const selectedOrder = sequences[exercise.id] ?? [];
          const available = exercise.items.filter((item) => !selectedOrder.includes(item.id));
          return (
            <fieldset key={exercise.id} data-quiz-question className="min-w-0">
              <legend data-question-prompt className="wp-question-prompt">
                {exerciseIndex + 1}. {exercise.prompt}
              </legend>
              <ol className="mt-4 space-y-2" aria-label={t("hadith.selectedSequence")}>
                {selectedOrder.map((itemId, index) => {
                  const item = exercise.items.find((candidate) => candidate.id === itemId);
                  if (!item) return null;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          const nextSequences = {
                            ...sequences,
                            [exercise.id]: selectedOrder.filter((id) => id !== item.id),
                          };
                          setSequences(nextSequences);
                        }}
                        className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-primary bg-secondary px-4 text-start text-base font-bold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary font-black text-primary-foreground">
                          {index + 1}
                        </span>
                        <span>{item.label}</span>
                        <X className="ms-auto size-4" aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ol>
              {available.length > 0 && (
                <div
                  className="mt-4 flex flex-wrap gap-2"
                  aria-label={t("hadith.availableSequenceItems")}
                >
                  {available.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        const newOrder = [...selectedOrder, item.id];
                        const nextSequences = {
                          ...sequences,
                          [exercise.id]: newOrder,
                        };
                        setSequences(nextSequences);
                        if (newOrder.length === exercise.answerOrder.length) {
                          const isCorrect = exercise.answerOrder.every(
                            (id, idx) => id === newOrder[idx]
                          );
                          if (isCorrect) playCorrectSound();
                          else playIncorrectSound();
                        }
                      }}
                      className="min-h-11 rounded-xl border border-border px-3 text-base font-bold hover:border-primary active:bg-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
              {selectedOrder.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const nextSequences = { ...sequences, [exercise.id]: [] };
                    setSequences(nextSequences);
                  }}
                  className="mt-4 min-h-11 rounded-xl px-3 text-base font-black text-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <RotateCcw className="me-2 inline size-4" aria-hidden />
                  {t("hadith.resetOrder")}
                </button>
              )}
              {result.answered && (
                <p
                  className={`mt-4 rounded-xl p-3 text-base font-semibold ${result.correct ? "bg-feedback-success-surface text-feedback-success-foreground" : "bg-feedback-warning-surface text-feedback-warning-foreground"}`}
                  role="status"
                >
                  {exercise.feedback}
                </p>
              )}
            </fieldset>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap justify-between gap-3">
        <button
          type="button"
          disabled={questionIndex === 0}
          onClick={() => setQuestionIndex((index) => index - 1)}
          className="min-h-11 rounded-xl border border-border px-4 py-2 font-bold text-foreground disabled:opacity-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t("quiz.previousQuestion")}
        </button>
        {questionIndex < exerciseSet.exercises.length - 1 && (
          <button
            type="button"
            onClick={() => setQuestionIndex((index) => index + 1)}
            className="min-h-11 rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {t("quiz.nextQuestion")}
          </button>
        )}
      </div>

      <p className="mt-6 font-black text-primary" role="status" aria-live="polite">
        {t("hadith.practiceProgress", {
          answered,
          total: exerciseSet.exercises.length,
          score: scorePercent,
        })}
      </p>
    </section>
  );
}
