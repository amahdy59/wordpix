import { useState, useId, useRef, useEffect, type RefObject } from "react";
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Trophy,
  ArrowLeft,
  ArrowRight,
  Volume2,
  Compass,
  Sparkles,
  HelpCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useI18n, type TranslationValues } from "../../i18n";
import { ChoiceOptionGroup, type ChoiceOption } from "./ChoiceOptionGroup";
import { playCorrectSound, playIncorrectSound } from "./useSound";
import { useAudio } from "./useAudio";
import { ClozeText } from "./SentenceBlank";
import { getCanDoScenarioForUnit, type CanDoTransferChallenge } from "../data/canDoScenarios";
import {
  createQuizAttempt,
  isCurrentQuizAttempt,
  quizRevision,
  type QuizAttempt,
} from "../learning/shared/quizAttempt";

// ─── Public Types ────────────────────────────────────────────────────────────

export interface QuizQuestion {
  id: string;
  stem: string;
  options?: readonly ChoiceOption<string>[];
  correctValue: string;
  /** Shown immediately after the learner answers. */
  explanation?: string;
  /** Optional image/media rendered above the options. */
  media?: React.ReactNode;
  /** 1-col or 2-col option grid. Defaults to "one". */
  optionColumns?: "one" | "two";
  /** Optional custom interactive body for special exercise types like sequence ordering. */
  customBody?: (props: {
    answered: boolean;
    currentAnswer?: string;
    onAnswer: (value: string) => void;
  }) => React.ReactNode;
}

export interface QuizResult {
  correct: number;
  total: number;
  attemptId?: string;
  revision?: string;
  mode?: QuizAttempt["mode"];
}

interface Props {
  questions: readonly QuizQuestion[];
  onComplete?: (result: QuizResult) => void;
  onAnswerChange?: (result: QuizResult) => void;
  className?: string;
  /**
   * How many questions to show per page on desktop (≥1024px).
   * On mobile, always shows 1 question at a time.
   * Defaults to 1 for focused single-question flow.
   */
  desktopPageSize?: number;
  /** Optional unit identifier or topic (e.g. "office", "hotel", "bathroom") to show a context-specific Can-Do challenge */
  unitId?: string;
  /** Optional explicit Can-Do scenario */
  canDoScenario?: CanDoTransferChallenge;
  /** Optional primary action rendered on the completion screen (e.g. "Continue to Discussion") */
  renderCompletionAction?: (result: QuizResult) => React.ReactNode;
  /** If true, selections are drafts until "Check answer" is confirmed */
  deliberateSubmission?: boolean;
  /** If true, randomize presented option order per attempt while keeping option values stable */
  randomizeOptions?: boolean;
  /** If true, suppress generic Can-Do challenge fallback (required for specialist courses) */
  suppressGenericCanDo?: boolean;
  initialAttempt?: QuizAttempt | { answers?: Record<string, string>; completed?: boolean };
  onSaveAttempt?: (
    attempt: QuizAttempt & {
      answers: Record<string, string>;
      completed: boolean;
      score: number;
      total: number;
    }
  ) => void;
  /** Action button rendered when questions list is empty */
  emptyAction?: React.ReactNode;
}

// ─── Deterministic Option Order ──────────────────────────────────────────────

function orderedOptions<T extends string>(
  options: readonly ChoiceOption<T>[] | undefined,
  order: readonly string[] = []
) {
  if (!options) return options;
  return order
    .map((id) => options.find((option) => option.value === id))
    .filter((option): option is ChoiceOption<T> => Boolean(option))
    .map((option, index) => ({
      ...option,
      prefix: option.prefix ? String.fromCharCode(65 + index) : undefined,
      accessibleLabel: option.prefix
        ? `${String.fromCharCode(65 + index)}: ${option.accessibleLabel.replace(/^(?:Option )?[A-Z]:\s*/, "")}`
        : option.accessibleLabel,
    }));
}

// ─── Pill status type ────────────────────────────────────────────────────────

type PillStatus = "unanswered" | "correct" | "incorrect" | "active" | "active-page";

// ─── Pill colours ────────────────────────────────────────────────────────────

const PILL_STYLES: Record<PillStatus, string> = {
  active:
    "border-primary bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-background",
  "active-page":
    "border-primary/60 bg-secondary text-primary ring-2 ring-primary/40 ring-offset-1 ring-offset-background",
  correct:
    "border-feedback-success-border bg-feedback-success-surface text-feedback-success-foreground",
  incorrect:
    "border-feedback-error-border bg-feedback-error-surface text-feedback-error-foreground",
  unanswered: "border-border bg-muted text-muted-foreground hover:bg-muted/80",
};

// ─── Single Question Card ─────────────────────────────────────────────────────

interface QuestionCardProps {
  question: QuizQuestion;
  index: number;
  total: number;
  currentAnswer: string | undefined;
  onAnswer: (value: string) => void;
  engineId: string;
  t: (key: string, values?: TranslationValues) => string;
  headingRef?: RefObject<HTMLHeadingElement>;
  /** Show "Question X of Y" counter label (mobile single-view mode). */
  showCounter?: boolean;
  deliberateSubmission?: boolean;
  displayOptions?: readonly ChoiceOption<string>[];
  draftAnswer?: string;
  onDraftChange: (value: string) => void;
}

function QuestionCard({
  question,
  index,
  total,
  currentAnswer,
  onAnswer,
  engineId,
  t,
  headingRef,
  showCounter = true,
  deliberateSubmission = false,
  displayOptions,
  draftAnswer,
  onDraftChange,
}: QuestionCardProps) {
  const answered = currentAnswer !== undefined;
  const isCorrect = currentAnswer === question.correctValue;
  const questionHeadingId = `${engineId}-q${question.id}`;
  const feedbackId = `${engineId}-feedback-${question.id}`;

  const effectiveOptions = displayOptions ?? question.options;

  return (
    <article className="min-w-0 @container" aria-labelledby={questionHeadingId}>
      <div
        className={
          question.media
            ? "grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(12rem,30%)]"
            : ""
        }
      >
        <div className="min-w-0">
          {/* Counter label (single-question mode) */}
          {showCounter && (
            <p className="mb-3 text-sm font-semibold text-muted-foreground">
              {t("quiz.questionOf", {
                current: index + 1,
                total,
              }) || `Question ${index + 1} of ${total}`}
            </p>
          )}

          {/* Question stem */}
          <h2
            ref={headingRef}
            id={questionHeadingId}
            data-question-prompt
            tabIndex={-1}
            lang="en"
            dir="ltr"
            className="wp-question-prompt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary text-start"
          >
            {/* Question number badge in desktop multi-question mode */}
            {!showCounter && (
              <span className="me-2.5 inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-secondary text-base font-black text-primary">
                {index + 1}
              </span>
            )}
            <ClozeText text={question.stem} />
          </h2>

          {/* Options or Custom Body */}
          {question.customBody ? (
            <div className="mt-6">
              {question.customBody({
                answered,
                currentAnswer,
                onAnswer,
              })}
            </div>
          ) : effectiveOptions ? (
            <div className="mt-4" lang="en" dir="ltr">
              <ChoiceOptionGroup
                className={`grid gap-2 ${
                  question.optionColumns === "two" || (!question.optionColumns && showCounter)
                    ? "@min-[38rem]:grid-cols-2"
                    : ""
                }`}
                label={question.stem}
                options={effectiveOptions}
                value={
                  deliberateSubmission ? (answered ? currentAnswer : draftAnswer) : currentAnswer
                }
                onChange={deliberateSubmission ? (answered ? () => {} : onDraftChange) : onAnswer}
                disabled={answered}
                correctValue={question.correctValue}
                revealFeedback={answered}
              />
              {deliberateSubmission && !answered && (
                <div className="mt-4 flex items-center gap-3">
                  <button
                    type="button"
                    disabled={draftAnswer === undefined}
                    onClick={() => {
                      if (draftAnswer !== undefined) {
                        onAnswer(draftAnswer);
                      }
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-6 py-2.5 text-base font-bold text-primary-foreground shadow-wp-xs transition-all hover:bg-primary/90 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {t("quiz.checkAnswer") || "Check answer"}
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
        {question.media && <div className="min-w-0">{question.media}</div>}
      </div>

      {/* Feedback Panel */}
      {answered && (
        <div
          id={feedbackId}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={`wp-question-feedback mt-3 border transition-all duration-200 motion-reduce:transition-none ${
            isCorrect
              ? "border-feedback-success-border bg-feedback-success-surface"
              : "border-feedback-error-border bg-feedback-error-surface"
          }`}
        >
          <div className="flex items-center gap-3">
            {isCorrect ? (
              <CheckCircle2
                className="size-5 shrink-0 text-feedback-success-foreground"
                aria-hidden
              />
            ) : (
              <XCircle className="size-5 shrink-0 text-feedback-error-foreground" aria-hidden />
            )}
            <p
              className={`text-base sm:text-base font-bold leading-6 ${
                isCorrect ? "text-feedback-success-foreground" : "text-feedback-error-foreground"
              }`}
            >
              <span>
                {isCorrect
                  ? t("quiz.correctFeedback") || "Correct! Excellent work."
                  : t("quiz.incorrectFeedback") || "Incorrect. Review the explanation below."}
              </span>
            </p>
          </div>

          {question.explanation && (
            <p
              className="mt-3 text-base leading-relaxed text-foreground text-start"
              lang="en"
              dir="ltr"
            >
              {question.explanation}
            </p>
          )}
        </div>
      )}
    </article>
  );
}

// ─── Media query hook ─────────────────────────────────────────────────────────

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(min-width: 1024px)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia("(min-width: 1024px)");
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  return isDesktop;
}

// ─── Can-Do Action Challenge Card ──────────────────────────────────────────

export function CanDoChallengeCard({
  challenge,
  className = "",
}: {
  challenge: CanDoTransferChallenge;
  className?: string;
}) {
  const { t } = useI18n();
  const audio = useAudio({ lang: "en-US", rate: 0.9, preferLocal: true });

  return (
    <section
      aria-labelledby="can-do-heading"
      className={`rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/5 via-card to-card p-6 sm:p-7 text-start shadow-wp-xs space-y-5 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-secondary text-primary">
            <Compass className="size-5" aria-hidden />
          </div>
          <div>
            <span className="text-sm font-bold uppercase tracking-wider text-primary">
              {t("wordDetails.canDoChallenge") || "Real-World Can-Do Challenge"}
            </span>
            <h3 id="can-do-heading" className="text-base font-bold text-foreground">
              {challenge.topic}
            </h3>
          </div>
        </div>
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-sm font-black bg-primary text-primary-foreground">
          CEFR {challenge.cefr}
        </span>
      </div>

      {/* Scenario context */}
      <div className="space-y-1.5">
        <p className="text-base font-semibold text-foreground">{challenge.scenarioEn}</p>
        <p
          className="text-sm text-muted-foreground font-arabic leading-relaxed"
          dir="rtl"
          lang="ar"
        >
          {challenge.scenarioAr}
        </p>
      </div>

      {/* Action task */}
      <div className="border-t border-border pt-4 space-y-1.5">
        <div className="flex items-center gap-1.5 text-sm font-bold text-primary">
          <Sparkles className="size-3.5" aria-hidden />
          <span>{t("wordDetails.canDoTask") || "Your Action Task"}</span>
        </div>
        <p className="text-base font-medium text-foreground">{challenge.taskEn}</p>
        <p
          className="text-sm text-muted-foreground font-arabic leading-relaxed"
          dir="rtl"
          lang="ar"
        >
          {challenge.taskAr}
        </p>
      </div>

      {/* Model response with native audio */}
      <div className="border-s-2 border-primary ps-4 py-2 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold uppercase tracking-wider text-primary">
            {t("wordDetails.canDoModelResponse") || "Spoken Model Response"}
          </span>
          <button
            type="button"
            onClick={() => audio.speak(challenge.modelResponseEn)}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-primary text-primary-foreground hover:bg-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors"
            aria-label={`${t("wordDetails.canDoListenModel") || "Listen to model answer"}: ${challenge.modelResponseEn}`}
          >
            <Volume2 className={`size-4 ${audio.isPlaying ? "animate-pulse" : ""}`} aria-hidden />
          </button>
        </div>
        <p className="text-base sm:text-base font-semibold text-foreground italic">
          "{challenge.modelResponseEn}"
        </p>
        <p
          className="text-sm text-muted-foreground font-arabic leading-relaxed"
          dir="rtl"
          lang="ar"
        >
          {challenge.modelResponseAr}
        </p>
      </div>

      {/* Key communicative phrases */}
      {challenge.keyPhrases.length > 0 && (
        <div className="space-y-2">
          <span className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
            {t("wordDetails.canDoKeyPhrases") || "Key Communicative Phrases"}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {challenge.keyPhrases.map((phrase, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => audio.speak(phrase.en)}
                className="group flex flex-col p-2.5 rounded-xl border border-border bg-card hover:border-primary/40 hover:bg-secondary text-start transition-colors min-h-[44px] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
                aria-label={`Listen to phrase: ${phrase.en}`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                    {phrase.en}
                  </span>
                  <Volume2
                    className="size-3 text-muted-foreground group-hover:text-primary shrink-0"
                    aria-hidden
                  />
                </div>
                <span
                  className="text-[11px] text-muted-foreground font-arabic mt-0.5"
                  dir="rtl"
                  lang="ar"
                >
                  {phrase.ar}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

// ─── Component ───────────────────────────────────────────────────────────────

export function CurriculumQuizEngine(props: Props) {
  return (
    <QuizSession key={`${props.unitId ?? "quiz"}:${quizRevision(props.questions)}`} {...props} />
  );
}

function QuizSession({
  questions: allQuestions,
  onComplete,
  onAnswerChange,
  className = "",
  desktopPageSize = 1,
  unitId,
  canDoScenario,
  renderCompletionAction,
  deliberateSubmission = false,
  randomizeOptions = false,
  suppressGenericCanDo = false,
  initialAttempt,
  onSaveAttempt,
  emptyAction,
}: Props) {
  const { t } = useI18n();
  const isDesktop = useIsDesktop();

  const saved = initialAttempt && "attemptId" in initialAttempt ? initialAttempt : undefined;
  const [wasRevised] = useState(() => Boolean(saved && !isCurrentQuizAttempt(saved, allQuestions)));
  const [session, setSession] = useState<QuizAttempt>(() => {
    if (saved && isCurrentQuizAttempt(saved, allQuestions)) return saved;
    const fresh = createQuizAttempt(allQuestions, randomizeOptions);
    if (initialAttempt && "answers" in initialAttempt && initialAttempt.answers) {
      fresh.submittedAnswers = initialAttempt.answers;
      if (initialAttempt.completed) fresh.completedAt = new Date().toISOString();
    }
    return fresh;
  });
  const questions = session.questionIds
    ? allQuestions.filter((q) => session.questionIds?.includes(q.id))
    : allQuestions;
  const answers = session.submittedAnswers;
  const completed = Boolean(session.completedAt);
  const mobileIndex = Math.min(session.currentQuestionIndex, Math.max(0, questions.length - 1));
  const desktopPage = Math.floor(mobileIndex / desktopPageSize);
  const [isMobileJumpOpen, setIsMobileJumpOpen] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const completionRef = useRef<HTMLHeadingElement>(null);
  const engineId = useId();
  const saveRef = useRef(onSaveAttempt);
  useEffect(() => {
    saveRef.current = onSaveAttempt;
  }, [onSaveAttempt]);
  const score = (attempt: QuizAttempt) =>
    questions.filter((q) => attempt.submittedAnswers[q.id] === q.correctValue).length;
  const persist = (attempt: QuizAttempt) =>
    saveRef.current?.({
      ...attempt,
      answers: attempt.submittedAnswers,
      completed: Boolean(attempt.completedAt),
      score: score(attempt),
      total: questions.length,
    });
  const initialized = useRef(false);
  useEffect(() => {
    if (!initialized.current && allQuestions.length) {
      initialized.current = true;
      persist(session);
    }
  });
  const commit = (patch: Partial<QuizAttempt>) => {
    const next = { ...session, ...patch, updatedAt: new Date().toISOString() };
    setSession(next);
    persist(next);
    return next;
  };
  const goTo = (index: number) =>
    commit({ currentQuestionIndex: Math.max(0, Math.min(questions.length - 1, index)) });
  const setMobileIndex = goTo;
  const questionOptionsMap = new Map(
    questions.map((q) => [q.id, orderedOptions(q.options, session.optionOrder[q.id])])
  );

  // Focus management: move focus to question heading on navigation
  useEffect(() => {
    if (questions.length === 0) return;
    if (!completed) {
      headingRef.current?.focus();
    } else {
      completionRef.current?.focus();
    }
  }, [mobileIndex, desktopPage, completed, questions.length]);

  // ── Guard empty questions ────────────────────────────────────────────────

  if (questions.length === 0) {
    return (
      <div
        className={`max-w-xl mx-auto w-full p-8 text-center rounded-3xl border border-border bg-card shadow-wp-xs space-y-4 ${className}`}
        role="status"
        aria-labelledby={`${engineId}-empty-heading`}
      >
        <div className="flex size-14 mx-auto items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <HelpCircle className="size-8" aria-hidden />
        </div>
        <div className="space-y-1">
          <h2 id={`${engineId}-empty-heading`} className="text-xl font-bold text-foreground">
            {t("quiz.emptyTitle") || "Practice questions are unavailable"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("quiz.emptyDescription") ||
              "No practice questions are configured for this activity yet. You can continue with the rest of the lesson."}
          </p>
        </div>
        {emptyAction}
      </div>
    );
  }

  // ── Derived state ────────────────────────────────────────────────────────

  const totalPages = Math.ceil(questions.length / desktopPageSize);
  const desktopPageStart = desktopPage * desktopPageSize;
  const desktopPageQuestions = questions.slice(
    desktopPageStart,
    desktopPageStart + desktopPageSize
  );
  const isLastDesktopPage = desktopPage === totalPages - 1;

  // Mobile derived
  const mobileQuestion = questions[mobileIndex];
  const isMobileLastQuestion = mobileIndex === questions.length - 1;
  const mobileCurrentAnswer = mobileQuestion ? answers[mobileQuestion.id] : undefined;
  const allAnswered = questions.every((q) => answers[q.id] !== undefined);

  const returnToUnanswered = () => {
    const index = questions.findIndex((q) => answers[q.id] === undefined);
    if (index >= 0) {
      setMobileIndex(index);
    }
  };

  const handleAnswer = (questionId: string, value: string) => {
    if (completed || answers[questionId] !== undefined) return;
    const q = questions.find((q) => q.id === questionId);
    if (!q || (q.options && !q.options.some((o) => o.value === value))) return;
    const correct = value === q.correctValue;
    if (correct) playCorrectSound();
    else playIncorrectSound();
    const next = commit({
      submittedAnswers: { ...answers, [questionId]: value },
      draftAnswers: { ...session.draftAnswers, [questionId]: value },
      firstOutcomes: { ...session.firstOutcomes, [questionId]: correct },
    });
    onAnswerChange?.({ correct: score(next), total: questions.length });
  };
  const finishQuiz = () => {
    if (!allAnswered) {
      returnToUnanswered();
      return;
    }
    if (completed) return;
    const next = commit({ completedAt: new Date().toISOString() });
    if (next.mode === "assessment")
      onComplete?.({
        correct: score(next),
        total: questions.length,
        attemptId: next.attemptId,
        revision: next.revision,
        mode: next.mode,
      });
  };
  const handleMobileNext = () => (isMobileLastQuestion ? finishQuiz() : goTo(mobileIndex + 1));
  const handleMobilePrev = () => goTo(mobileIndex - 1);
  const handleDesktopNextPage = () =>
    isLastDesktopPage ? finishQuiz() : goTo((desktopPage + 1) * desktopPageSize);
  const handleDesktopPrevPage = () => goTo((desktopPage - 1) * desktopPageSize);
  const handleReset = (missedOnly = false) => {
    const ids = missedOnly
      ? questions.filter((q) => answers[q.id] !== q.correctValue).map((q) => q.id)
      : undefined;
    const next = createQuizAttempt(
      allQuestions,
      randomizeOptions,
      missedOnly ? "practice" : "assessment",
      ids
    );
    setSession(next);
    persist(next);
  };

  // ── Completion Screen ─────────────────────────────────────────────────────

  if (completed) {
    const correct = questions.reduce(
      (acc, q) => (answers[q.id] === q.correctValue ? acc + 1 : acc),
      0
    );
    const total = questions.length;
    const pct = Math.round((correct / total) * 100);

    const isSpecialistUnit =
      suppressGenericCanDo ||
      (unitId !== undefined &&
        (/^unit-\d+/i.test(unitId) ||
          unitId.startsWith("conv-") ||
          unitId.startsWith("hadith-") ||
          unitId.startsWith("pron-")));

    let activeChallenge = canDoScenario;
    if (!activeChallenge && unitId && !isSpecialistUnit) {
      const scenario = getCanDoScenarioForUnit(unitId);
      if (scenario && scenario.id !== "general") {
        activeChallenge = scenario;
      }
    }

    return (
      <div
        className={`max-w-3xl mx-auto w-full space-y-6 ${className}`}
        role="region"
        aria-label={t("quiz.completedTitle") || "Quiz Completed"}
      >
        <div className="flex flex-col items-center gap-5 rounded-3xl border border-border/80 bg-card p-8 sm:p-10 text-center shadow-wp-xs">
          <div className="flex size-20 items-center justify-center rounded-3xl bg-feedback-success-surface border border-feedback-success-border shadow-wp-xs">
            <Trophy className="size-10 text-feedback-success-foreground" aria-hidden />
          </div>
          <div>
            <h2
              ref={completionRef}
              tabIndex={-1}
              className="text-2xl sm:text-3xl font-black text-foreground focus-visible:outline-none"
            >
              {t("quiz.completedTitle") || "Quiz Completed!"}
            </h2>
            <p className="mt-1 text-base sm:text-base text-muted-foreground">
              {t("quiz.completedSubtitle") || "Great job completing this practice exercise."}
            </p>
          </div>

          {/* Score */}
          <div
            aria-label={`${t("quiz.score") || "Score"}: ${correct} out of ${total}`}
            className="flex flex-col items-center gap-1 my-1"
          >
            <span className="text-5xl sm:text-6xl font-black text-primary">{pct}%</span>
            <span className="text-base font-semibold text-muted-foreground">
              {t("quiz.scoreSummary", { correct, total })}
            </span>
          </div>

          {questions.some((q) => answers[q.id] !== q.correctValue) && (
            <button
              type="button"
              onClick={() => handleReset(true)}
              className="min-h-11 rounded-xl border border-border px-4 py-2 text-base font-semibold focus-visible:outline-2 focus-visible:outline-primary"
            >
              {t("quiz.practiseMissed")}
            </button>
          )}
          {session.mode === "practice" && <p role="status">{t("quiz.practiceEvidence")}</p>}
          {/* Per-question result pills */}
          <div className="flex flex-wrap justify-center gap-2" aria-label="Results summary">
            {questions.map((q, i) => {
              const ans = answers[q.id];
              const ok = ans === q.correctValue;
              return (
                <span
                  key={q.id}
                  className={`inline-flex size-9 items-center justify-center rounded-xl border-2 text-base font-black transition-colors ${
                    ok
                      ? "border-feedback-success-border bg-feedback-success-surface text-feedback-success-foreground"
                      : "border-feedback-error-border bg-feedback-error-surface text-feedback-error-foreground"
                  }`}
                  aria-label={`Question ${i + 1}: ${ok ? "correct" : "incorrect"}`}
                >
                  {ok ? (
                    <CheckCircle2 className="size-4" aria-hidden />
                  ) : (
                    <XCircle className="size-4" aria-hidden />
                  )}
                </span>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleReset()}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-secondary px-5 py-2.5 text-base font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <RotateCcw className="size-4" aria-hidden />
              <span>{t("quiz.restart") || "Restart Quiz"}</span>
            </button>
          </div>
        </div>

        {/* Can-Do Action Challenge */}
        {activeChallenge && <CanDoChallengeCard challenge={activeChallenge} />}

        {/* Optional Action passed by parent stage */}
        {renderCompletionAction && renderCompletionAction({ correct, total })}
      </div>
    );
  }

  // ── Progress Pills (Desktop layout) ───────────────────────────────────────

  const progressPills = (
    <ol
      aria-label={t("courseLesson.questionNavigation")}
      className="flex max-w-full gap-2 overflow-x-auto p-1"
    >
      {questions.map((q, i) => {
        const isAnswered = answers[q.id] !== undefined;
        const isCorrectAnswer = isAnswered && answers[q.id] === q.correctValue;
        const isMobileActive = i === mobileIndex;
        const pageStart = desktopPage * desktopPageSize;
        const pageEnd = pageStart + desktopPageSize;
        const isDesktopActiveSingle = desktopPageSize === 1 && i === desktopPage;
        const isDesktopActivePage = desktopPageSize > 1 && i >= pageStart && i < pageEnd;

        const status: PillStatus = isAnswered
          ? isCorrectAnswer
            ? "correct"
            : "incorrect"
          : isMobileActive || isDesktopActiveSingle
            ? "active"
            : isDesktopActivePage
              ? "active-page"
              : "unanswered";

        return (
          <li key={q.id}>
            <button
              type="button"
              onClick={() => {
                setMobileIndex(i);
              }}
              aria-label={t("quiz.questionPillLabel", { number: i + 1 }) || `Question ${i + 1}`}
              aria-current={isMobileActive || isDesktopActiveSingle ? "step" : undefined}
              className={`flex shrink-0 size-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 text-base font-black transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary ${PILL_STYLES[status]}`}
            >
              {status === "correct" ? (
                <CheckCircle2 className="size-4" aria-hidden />
              ) : status === "incorrect" ? (
                <XCircle className="size-4" aria-hidden />
              ) : (
                i + 1
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );

  // ── Mobile Progress Header (Compact with Accessible Jump Disclosure) ───────

  const mobileProgressHeader = (
    <div className="wp-quiz-progress sticky top-[var(--wp-course-nav-height,4.5rem)] z-30 bg-background py-2 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-bold text-muted-foreground">
          {t("quiz.questionOf", {
            current: mobileIndex + 1,
            total: questions.length,
          }) || `Question ${mobileIndex + 1} of ${questions.length}`}
        </span>
        <button
          type="button"
          onClick={() => setIsMobileJumpOpen((open) => !open)}
          aria-expanded={isMobileJumpOpen}
          aria-controls={`${engineId}-mobile-jump-grid`}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground shadow-wp-xs hover:bg-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors"
        >
          <span>{t("quiz.jumpToQuestion") || "Jump to question"}</span>
          {isMobileJumpOpen ? (
            <ChevronUp className="size-4" aria-hidden />
          ) : (
            <ChevronDown className="size-4" aria-hidden />
          )}
        </button>
      </div>

      {/* Progress Track */}
      <div
        role="progressbar"
        aria-valuenow={mobileIndex + 1}
        aria-valuemin={1}
        aria-valuemax={questions.length}
        aria-label={t("quiz.progressLabel") || "Quiz progress"}
        className="h-2 w-full overflow-hidden rounded-full bg-secondary"
      >
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{ width: `${((mobileIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      {/* Expandable Jump Grid */}
      {isMobileJumpOpen && (
        <div
          id={`${engineId}-mobile-jump-grid`}
          className="rounded-2xl border border-border bg-card p-3 shadow-wp-sm"
        >
          <ol aria-label={t("courseLesson.questionNavigation")} className="grid grid-cols-5 gap-2">
            {questions.map((q, i) => {
              const isAnswered = answers[q.id] !== undefined;
              const isCorrectAnswer = isAnswered && answers[q.id] === q.correctValue;
              const isMobileActive = i === mobileIndex;

              const status: PillStatus = isAnswered
                ? isCorrectAnswer
                  ? "correct"
                  : "incorrect"
                : isMobileActive
                  ? "active"
                  : "unanswered";

              return (
                <li key={q.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileIndex(i);
                      setIsMobileJumpOpen(false);
                    }}
                    aria-label={
                      t("quiz.questionPillLabel", { number: i + 1 }) || `Question ${i + 1}`
                    }
                    aria-current={isMobileActive ? "step" : undefined}
                    className={`flex shrink-0 size-11 min-h-[44px] min-w-[44px] w-full items-center justify-center rounded-xl border-2 text-base font-black transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary ${PILL_STYLES[status]}`}
                  >
                    {status === "correct" ? (
                      <CheckCircle2 className="size-4" aria-hidden />
                    ) : status === "incorrect" ? (
                      <XCircle className="size-4" aria-hidden />
                    ) : (
                      i + 1
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );

  // ── Mobile Layout (single question at a time) ─────────────────────────────

  const mobileLayout = (
    <div className={`flex flex-col gap-3 wp-container-content mx-auto w-full ${className}`}>
      {wasRevised && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("quiz.revisedAttempt")}
        </p>
      )}
      {mobileProgressHeader}

      {mobileQuestion && (
        <QuestionCard
          key={mobileQuestion.id}
          question={mobileQuestion}
          index={mobileIndex}
          total={questions.length}
          currentAnswer={mobileCurrentAnswer}
          onAnswer={(value) => handleAnswer(mobileQuestion.id, value)}
          engineId={engineId}
          t={t}
          headingRef={headingRef}
          showCounter
          deliberateSubmission={deliberateSubmission}
          displayOptions={questionOptionsMap.get(mobileQuestion.id)}
          draftAnswer={session.draftAnswers[mobileQuestion.id]}
          onDraftChange={(value) =>
            commit({ draftAnswers: { ...session.draftAnswers, [mobileQuestion.id]: value } })
          }
        />
      )}

      {/* Mobile Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {mobileIndex > 0 ? (
          <button
            type="button"
            onClick={handleMobilePrev}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-base font-bold text-foreground transition-all hover:bg-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
            <span>{t("quiz.previousQuestion") || "Previous Question"}</span>
          </button>
        ) : (
          <div />
        )}

        {questions.length > 0 && (
          <button
            type="button"
            onClick={handleMobileNext}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-6 py-3 text-base font-bold text-primary-foreground shadow-wp-sm transition-all hover:bg-primary motion-safe:active:scale-[0.98] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span>
              {isMobileLastQuestion
                ? allAnswered
                  ? t("quiz.viewResults")
                  : t("quiz.returnToUnanswered")
                : t("quiz.nextQuestion") || "Next Question"}
            </span>
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );

  // ── Desktop Layout (desktopPageSize questions per page) ──────────────────

  const desktopLayout = (
    <div className={`flex flex-col gap-3 wp-container-content mx-auto w-full ${className}`}>
      {/* Progress pills + page indicator */}
      <div className="wp-quiz-progress sticky top-[var(--wp-course-nav-height,4.5rem)] z-30 flex flex-wrap items-center justify-between gap-2 bg-background py-2">
        {progressPills}
        <span className="shrink-0 text-sm font-bold text-muted-foreground">
          {desktopPageSize === 1
            ? t("quiz.questionOf", { current: desktopPage + 1, total: questions.length }) ||
              `Question ${desktopPage + 1} of ${questions.length}`
            : t("quiz.pageOf", { current: desktopPage + 1, total: totalPages }) ||
              `Page ${desktopPage + 1} of ${totalPages}`}
        </span>
      </div>

      {/* Multi-question grid */}
      <div
        className={`grid gap-4 ${
          desktopPageQuestions.length === 1
            ? "grid-cols-1 w-full"
            : desktopPageQuestions.length === 2
              ? "grid-cols-2"
              : "grid-cols-3"
        }`}
        aria-label={`Questions ${desktopPageStart + 1}–${Math.min(
          desktopPageStart + desktopPageSize,
          questions.length
        )} of ${questions.length}`}
      >
        {desktopPageQuestions.map((q, pageIdx) => {
          const globalIndex = desktopPageStart + pageIdx;
          return (
            <QuestionCard
              key={q.id}
              question={q}
              index={globalIndex}
              total={questions.length}
              currentAnswer={answers[q.id]}
              onAnswer={(value) => handleAnswer(q.id, value)}
              engineId={engineId}
              t={t}
              headingRef={pageIdx === 0 ? headingRef : undefined}
              showCounter={false}
              deliberateSubmission={deliberateSubmission}
              displayOptions={questionOptionsMap.get(q.id)}
              draftAnswer={session.draftAnswers[q.id]}
              onDraftChange={(value) =>
                commit({ draftAnswers: { ...session.draftAnswers, [q.id]: value } })
              }
            />
          );
        })}
      </div>

      {/* Desktop Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {desktopPage > 0 ? (
          <button
            type="button"
            onClick={handleDesktopPrevPage}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-base font-bold text-foreground transition-all hover:bg-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
            <span>
              {desktopPageSize === 1
                ? t("quiz.previousQuestion") || "Previous Question"
                : t("quiz.previousPage") || "Previous"}
            </span>
          </button>
        ) : (
          <div />
        )}

        {questions.length > 0 && (
          <button
            type="button"
            onClick={handleDesktopNextPage}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-6 py-3 text-base font-bold text-primary-foreground shadow-wp-sm transition-all hover:bg-primary motion-safe:active:scale-[0.98] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span>
              {isLastDesktopPage
                ? allAnswered
                  ? t("quiz.viewResults")
                  : t("quiz.returnToUnanswered")
                : desktopPageSize === 1
                  ? t("quiz.nextQuestion") || "Next Question"
                  : t("quiz.nextPage") || "Next Questions"}
            </span>
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );

  return isDesktop ? desktopLayout : mobileLayout;
}
