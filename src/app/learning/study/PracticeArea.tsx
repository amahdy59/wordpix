import { useReducer, useMemo, useEffect, useCallback, useRef } from "react";
import { Flag } from "lucide-react";
import type { UnitLearningMaterials } from "../types";
import { loadedUnitVocabulary } from "../../data/vocabulary";
import type { VocabularyItem } from "../../data/lessons";
import { BLANK_TOKEN } from "../types";
import { SentenceBlank } from "../../shared/SentenceBlank";
import { recordWordPractice } from "./progress";
import type { UnitStudyProgress } from "./types";
import { useI18n } from "../../context/I18nContext";
import { formatNumber } from "../../shared/useAccessibilityPreferences";
import { useLearner } from "../../context/LearnerContext";
import { Button, EmptyState } from "../../shared";
import {
  ROUND_SIZE,
  initialSessionState,
  sessionReducer,
  buildPracticeItems,
  ForwardIcon,
  MultipleChoiceQuiz,
  RoundCheckpointCard,
  SessionCompleteCard,
} from "./practice";

interface Props {
  materials: UnitLearningMaterials;
  progress: UnitStudyProgress;
  onProgressUpdate: (p: UnitStudyProgress) => void;
  nodeId: string;
  onNextActivity: () => void;
}

export function PracticeArea({
  materials,
  progress,
  onProgressUpdate,
  nodeId,
  onNextActivity,
}: Props) {
  const { t } = useI18n();
  const { state: learnerState } = useLearner();
  const { numeralSystem, reduceMotion, autoAdvance } = learnerState.accessibility;

  const vocab = useMemo(() => loadedUnitVocabulary(materials.unitId), [materials.unitId]);

  const [session, dispatch] = useReducer(sessionReducer, initialSessionState);

  // Build items — reshuffled only when attemptCount changes (restart)
  const items = useMemo(
    () => buildPracticeItems(materials, vocab, session.attemptCount),
    [materials, vocab, session.attemptCount]
  );

  // Restore saved position on mount only
  const initialised = useRef(false);
  useEffect(() => {
    if (initialised.current) return;
    initialised.current = true;
    const saved = Math.min(progress.nodePositions?.[nodeId] ?? 0, Math.max(items.length - 1, 0));
    if (saved > 0) dispatch({ type: "INIT_INDEX", index: saved });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const { currentIndex, phase } = session;

  // Round math
  const totalRounds = Math.max(1, Math.ceil(items.length / ROUND_SIZE));
  const currentRound = Math.min(totalRounds, Math.floor(currentIndex / ROUND_SIZE) + 1);
  const indexInRound = (currentIndex % ROUND_SIZE) + 1;
  const currentRoundTotal = Math.min(ROUND_SIZE, items.length - (currentRound - 1) * ROUND_SIZE);

  // ─── Handlers ─────────────────────────────────────────────────────────────

  const handleAnswerCorrect = useCallback(
    (_pickedIndex: number) => {
      const word = items[currentIndex]?.answerText ?? "";
      if (word) {
        const matched = vocab.find(
          (v: VocabularyItem) => v.label.toLowerCase() === word.trim().toLowerCase()
        );
        if (matched) onProgressUpdate(recordWordPractice(progress, matched.id, true));
      }
      dispatch({ type: "ANSWER_CORRECT", round: currentRound });
    },
    [currentIndex, items, vocab, progress, onProgressUpdate, currentRound]
  );

  const handleAnswerWrong = useCallback(
    (pickedIdx: number) => {
      const word = items[currentIndex]?.answerText ?? "";
      if (word) {
        const matched = vocab.find(
          (v: VocabularyItem) => v.label.toLowerCase() === word.trim().toLowerCase()
        );
        if (matched) {
          onProgressUpdate(recordWordPractice(progress, matched.id, false));
          dispatch({ type: "ADD_REVIEW_WORD", word: matched.label });
        }
      }
      dispatch({ type: "ANSWER_WRONG", pickedIndex: pickedIdx });
    },
    [currentIndex, items, vocab, progress, onProgressUpdate]
  );

  const handleGaveUp = useCallback(() => {
    const word = items[currentIndex]?.answerText ?? "";
    if (word) {
      const matched = vocab.find(
        (v: VocabularyItem) => v.label.toLowerCase() === word.trim().toLowerCase()
      );
      if (matched) {
        onProgressUpdate(recordWordPractice(progress, matched.id, false));
        dispatch({ type: "ADD_REVIEW_WORD", word: matched.label });
      }
    }
    dispatch({ type: "GAVE_UP" });
  }, [currentIndex, items, vocab, progress, onProgressUpdate]);

  const handleRetry = useCallback(() => dispatch({ type: "RETRY" }), []);

  /**
   * "Finish for Now" — saves position and returns to activity list.
   * Does NOT add the node to completedNodeIds.
   */
  const handlePause = useCallback(() => {
    onProgressUpdate({
      ...progress,
      nodePositions: { ...progress.nodePositions, [nodeId]: currentIndex },
    });
    onNextActivity();
  }, [progress, onProgressUpdate, nodeId, currentIndex, onNextActivity]);

  /**
   * Genuine completion — marks the node done and resets saved position.
   */
  const handleComplete = useCallback(() => {
    onProgressUpdate({
      ...progress,
      completedNodeIds: progress.completedNodeIds.includes(nodeId)
        ? progress.completedNodeIds
        : [...progress.completedNodeIds, nodeId],
      nodePositions: { ...progress.nodePositions, [nodeId]: 0 },
    });
    dispatch({ type: "COMPLETE" });
  }, [progress, onProgressUpdate, nodeId]);

  const handleNext = useCallback(() => {
    onProgressUpdate({
      ...progress,
      nodePositions: { ...progress.nodePositions, [nodeId]: currentIndex + 1 },
    });
    dispatch({ type: "NEXT", totalItems: items.length, roundSize: ROUND_SIZE });
  }, [progress, onProgressUpdate, nodeId, currentIndex, items.length]);

  // Auto-advance to next question upon correct answer
  useEffect(() => {
    if (phase === "answered_correct" && autoAdvance) {
      const timer = setTimeout(() => {
        handleNext();
      }, 700);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [phase, handleNext, autoAdvance]);

  const handleContinueNextRound = useCallback(() => {
    const isLast = currentIndex + 1 >= items.length;
    if (isLast) {
      handleComplete();
    } else {
      onProgressUpdate({
        ...progress,
        nodePositions: { ...progress.nodePositions, [nodeId]: currentIndex + 1 },
      });
      dispatch({ type: "CONTINUE_ROUND" });
    }
  }, [currentIndex, items.length, handleComplete, progress, onProgressUpdate, nodeId]);

  const handleRestart = useCallback(() => dispatch({ type: "RESTART" }), []);

  // ─── Empty state ──────────────────────────────────────────────────────────

  if (items.length === 0) {
    return (
      <div className="wp-container-content wp-layout-gutter flex min-h-full items-center py-6">
        <EmptyState titleAs="p" title={t("practice.noExercises")} />
      </div>
    );
  }

  // ─── Completion screen ────────────────────────────────────────────────────

  if (phase === "completed") {
    return (
      <SessionCompleteCard
        firstTryCorrectCount={session.firstTryCorrectCount}
        totalAnswered={currentIndex + 1}
        reviewAddedWords={session.reviewAddedWords}
        onRestart={handleRestart}
        onNextActivity={onNextActivity}
      />
    );
  }

  // ─── Checkpoint screen ────────────────────────────────────────────────────

  if (phase === "checkpoint") {
    return (
      <div className="wp-container-content wp-layout-gutter flex w-full flex-col items-center py-4 sm:py-6 md:py-8">
        <h1 className="sr-only">{t("practice.roundCheckpointLabel")}</h1>
        <RoundCheckpointCard
          roundNumber={currentRound}
          totalRounds={totalRounds}
          roundCorrect={session.roundCorrectCounts[currentRound] ?? 0}
          roundTotal={ROUND_SIZE}
          onContinueNextRound={handleContinueNextRound}
          onPause={handlePause}
          isFinalRound={currentRound >= totalRounds}
        />
      </div>
    );
  }

  // ─── Exercise screen ──────────────────────────────────────────────────────

  const answered =
    phase === "answered_correct" || phase === "answered_wrong" || phase === "gave_up";
  const completed = currentIndex + (answered ? 1 : 0);
  const item = items[currentIndex];

  const canShowNext = answered;

  const nextLabel =
    (currentIndex + 1) % ROUND_SIZE === 0 && currentIndex < items.length - 1
      ? t("practice.roundCheckpointAction")
      : currentIndex < items.length - 1
        ? t("practice.nextExercise")
        : t("practice.finishPractice");

  const renderQuestion = () => {
    if (item.type === "blank") {
      const parts = item.data.sentence.split(BLANK_TOKEN);
      const questionNode = (
        <span>
          {parts.map((part: string, i: number) => (
            <span key={i}>
              {part}
              {i < parts.length - 1 && <SentenceBlank />}
            </span>
          ))}
        </span>
      );
      return (
        <MultipleChoiceQuiz
          key={item.id}
          itemId={item.id}
          question={questionNode}
          options={item.options}
          correctIndex={item.correctIndex}
          phase={phase}
          onAnswerCorrect={handleAnswerCorrect}
          onAnswerWrong={handleAnswerWrong}
          onGiveUp={handleGaveUp}
          onRetry={handleRetry}
        />
      );
    }

    if (item.type === "multipleChoice") {
      return (
        <MultipleChoiceQuiz
          key={item.id}
          itemId={item.id}
          question={item.data.question}
          options={item.data.options}
          correctIndex={item.data.correctIndex}
          phase={phase}
          onAnswerCorrect={handleAnswerCorrect}
          onAnswerWrong={handleAnswerWrong}
          onGiveUp={handleGaveUp}
          onRetry={handleRetry}
        />
      );
    }

    return null;
  };

  return (
    <div className="mx-auto min-w-0 max-w-2xl wp-layout-gutter flex w-full flex-col items-center py-4 sm:py-6 md:py-8">
      <div className="mb-5 w-full">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-sm font-bold text-primary">
            <Flag className="size-4 shrink-0" aria-hidden />
            {t("practice.roundOf", {
              current: formatNumber(currentRound, numeralSystem),
              total: formatNumber(totalRounds, numeralSystem),
            })}
          </span>
          <span className="text-sm font-bold tabular-nums text-muted-foreground">
            {t("practice.totalOf", {
              current: formatNumber(currentIndex + 1, numeralSystem),
              total: formatNumber(items.length, numeralSystem),
            })}
          </span>
        </div>
        <div
          className="flex gap-1.5"
          role="progressbar"
          aria-valuenow={completed}
          aria-valuemin={0}
          aria-valuemax={items.length}
          aria-label={t("practice.title")}
          aria-valuetext={t("practice.progressAria", {
            current: formatNumber(completed, numeralSystem),
            total: formatNumber(items.length, numeralSystem),
          })}
        >
          {Array.from({ length: totalRounds }, (_, round) => {
            const start = round * ROUND_SIZE;
            const count = Math.min(ROUND_SIZE, items.length - start);
            const fraction = Math.max(0, Math.min(1, (completed - start) / count));
            return (
              <div
                key={round}
                className={`h-2 overflow-hidden rounded-full bg-border ${round + 1 === currentRound ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`}
                style={{ flex: count }}
              >
                <div
                  className="h-full rounded-full bg-primary motion-safe:transition-[width]"
                  style={{ width: `${fraction * 100}%` }}
                />
              </div>
            );
          })}
        </div>
      </div>
      <div className="mb-3 flex w-full items-center gap-2">
        <svg viewBox="0 0 56 48" aria-hidden="true" className="h-10 w-12 shrink-0">
          <rect
            x="6"
            y="10"
            width="29"
            height="34"
            rx="6"
            transform="rotate(-12 6 10)"
            className="fill-wp-teal"
          />
          <g transform="rotate(8 29 24)">
            <rect
              x="14"
              y="5"
              width="30"
              height="37"
              rx="6"
              className="fill-primary stroke-background"
              strokeWidth="2"
            />
            <path
              d="M21 16h15m-15 6h10m-10 6h6"
              className="stroke-primary-foreground"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
          <path
            d="M43 21l3 8 8 3-8 3-3 9-3-9-8-3 8-3Z"
            className="fill-wp-amber stroke-background"
            strokeWidth="1.5"
          />
        </svg>
        <h1 className="text-xl font-extrabold text-foreground">{t("practice.title")}</h1>
      </div>

      {/* Screen-reader announcement — only text, no controls */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {t("practice.roundAnnouncement", {
          round: formatNumber(currentRound, numeralSystem),
          total: formatNumber(totalRounds, numeralSystem),
          question: formatNumber(indexInRound, numeralSystem),
          roundTotal: formatNumber(currentRoundTotal, numeralSystem),
        })}
      </div>

      {/* Exercise */}
      <div className="w-full">{renderQuestion()}</div>

      {/* Next action — absent while retrying so the session phase contract is honoured */}
      {canShowNext && (
        <div
          className={`w-full mt-6 flex justify-end ${
            reduceMotion ? "" : "animate-in fade-in slide-in-from-bottom-2 duration-200"
          }`}
        >
          <Button onClick={handleNext} size="lg" iconRight={<ForwardIcon className="size-4" />}>
            {nextLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
