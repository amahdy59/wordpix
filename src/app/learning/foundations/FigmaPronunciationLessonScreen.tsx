import { useEffect, useMemo, useRef, useState } from "react";
import { useDevicePreference } from "../../shared/devicePreferences";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FastForward,
  Headphones,
  Mic,
  MicOff,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import type { Action } from "../../types";
import { Button } from "../../shared/Button";
import { CourseLessonNavigation } from "../../shared/CourseLessonNavigation";
import { HelpDisclosure } from "../../shared/HelpDisclosure";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuToggleItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "../../shared/DropdownMenu";
import { useAudioRecoveryMessage } from "../../shared/AudioRecoveryStatus";
import { useAudio } from "../../shared/useAudio";
import { ADVANCE_DELAY_MS, useAutoAdvance } from "../../shared/useAutoAdvance";
import { useSpokenFeedback } from "../../shared/useSpokenFeedback";
import { useI18n } from "../../../i18n";
import { useLearner } from "../../context/LearnerContext";
import { PrivateRecordCompare } from "./PrivateRecordCompare";
import {
  FIGMA_PRONUNCIATION_LESSONS,
  getFigmaPronunciationActivityData,
  getPronunciationQuestion,
  getStressBeatPattern,
  pronunciationImagePath,
  type FigmaPronunciationImage,
} from "./figmaPronunciationCatalog";
import { hasReportedPronunciationAudioIssue } from "./pronunciationAudioQuality";
import { getPronunciationAudioClip } from "./pronunciationAudioManifest";
import { resolveAssetUrl } from "../../../utils/assetUrl";
import { getReviewedVocabularyMedia } from "../../content/reviewedVocabularyMedia";
import {
  pronunciationEvidenceKey,
  pronunciationTargetId,
  pronunciationTrialCount,
  getPronunciationTargets,
  pronunciationContentRevision,
  resumablePronunciationSession,
} from "./pronunciationTargets";
import type { PronunciationSession, PronunciationTargetEvidence } from "./pronunciationProgress";

interface Props {
  lessonNumber: number;
  dispatch: React.Dispatch<Action>;
}
type Stage = 0 | 1 | 2 | 3 | 4;
const STAGES = ["preview", "listen", "meaning", "use", "transfer"] as const;

const focusRing =
  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary";
const emptySession = (): PronunciationSession => ({
  version: 2,
  targetEvidence: {},
  trial: 0,
  attempts: 0,
  answer: null,
  unlockedStage: 0,
  outcomes: {},
});

function populateUnassessedSpeaking(
  current: Record<string, PronunciationTargetEvidence> | undefined,
  targets: readonly FigmaPronunciationImage[]
): Record<string, PronunciationTargetEvidence> {
  const updated = { ...current };
  const now = Date.now();
  const nextReview = new Date(now + 86400000).toISOString();
  const updatedIso = new Date(now).toISOString();
  for (const item of targets) {
    const tId = pronunciationTargetId(item.label);
    if (!updated[tId]?.speaking) {
      updated[tId] = {
        ...updated[tId],
        speaking: "unassessed",
        updatedAt: updatedIso,
        nextReviewAt: nextReview,
      };
    }
  }
  return updated;
}

function WordImage({ item, className }: { item: FigmaPronunciationImage; className: string }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const { t } = useI18n();
  const sourcePath = pronunciationImagePath(item.imageRef);
  const reviewed = getReviewedVocabularyMedia(sourcePath);
  return failed ? (
    <span
      className={`${className} flex items-center justify-center bg-muted text-foreground`}
      lang="en"
      dir="ltr"
    >
      {item.label}
    </span>
  ) : (
    <span className={`${className} relative block`}>
      {!loaded && (
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center p-3 text-center text-sm text-muted-foreground"
        >
          {t("pronunciation.imageLoading")}
        </span>
      )}
      <img
        src={resolveAssetUrl(sourcePath)}
        style={reviewed ? { objectFit: "contain", objectPosition: "center" } : undefined}
        alt=""
        aria-hidden
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`${className} ${loaded ? "" : "invisible"}`}
      />
    </span>
  );
}

export function FigmaPronunciationLessonScreen({ lessonNumber, dispatch }: Props) {
  const shortcutsEnabled = useDevicePreference("character-shortcuts");
  const { t } = useI18n();
  const { state, setAccessibility, recordPronunciationCheckpoint, recordPronunciationCompletion } =
    useLearner();
  const lessonId = `lesson-${String(lessonNumber).padStart(2, "0")}`;
  const progress = state.pronunciationProgress[lessonId];
  const activity = getFigmaPronunciationActivityData(lessonNumber);
  const savedSession = resumablePronunciationSession(
    lessonNumber,
    progress?.currentStage ?? 0,
    progress?.session
  );
  // Legacy checkpoints lack scored evidence: retain historical progress and start a fair new attempt.
  const [stage, setStage] = useState<Stage>(() =>
    savedSession ? (progress!.currentStage as Stage) : 0
  );
  const [session, setSession] = useState<PronunciationSession>(() => {
    return savedSession ?? emptySession();
  });
  const sessionRef = useRef(session);
  const finishedRef = useRef(false);
  const generationRef = useRef(0);
  const [completedScore, setCompletedScore] = useState<number | null>(null);
  const [slowPlayback, setSlowPlayback] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { speak, stop, isError, status } = useAudio({
    lang: "en-US",
    rate: slowPlayback ? 0.75 : 1,
    preferLocal: false,
  });
  const { speakFeedback, cancel: cancelSpokenFeedback } = useSpokenFeedback();
  const previewPairs = useMemo(() => {
    const result: FigmaPronunciationImage[][] = [];
    for (let i = 0; i < activity.items.length; i += 2) {
      result.push(activity.items.slice(i, i + 2));
    }
    return result;
  }, [activity.items]);
  const [previewPairIndex, setPreviewPairIndex] = useState(0);
  const [prevLessonNumber, setPrevLessonNumber] = useState(lessonNumber);
  if (prevLessonNumber !== lessonNumber) {
    setPrevLessonNumber(lessonNumber);
    setPreviewPairIndex(0);
  }
  const currentPair = previewPairs[previewPairIndex] ?? previewPairs[0] ?? [];
  const question =
    stage === 0
      ? null
      : getPronunciationQuestion(
          lessonNumber,
          stage,
          session.trial,
          false,
          session.currentTargetId
        );
  const target =
    question?.target ??
    activity.items.find((item) => item.label.toLowerCase() === activity.model.toLowerCase()) ??
    activity.items[0];
  const clipUnavailable =
    hasReportedPronunciationAudioIssue(target?.label ?? activity.model) ||
    !getPronunciationAudioClip(target?.label ?? activity.model);
  const audioUnavailable = clipUnavailable || isError || status === "unsupported";
  const recoveryMessage = useAudioRecoveryMessage(isError, status !== "unsupported");
  const targetId = pronunciationTargetId(target?.label ?? activity.model);
  const trials = pronunciationTrialCount(lessonNumber, stage);
  const speakingEvidence = session.targetEvidence?.[targetId]?.speaking;
  const speakingDone = speakingEvidence !== undefined;
  const passed = stage === 3 ? speakingDone : session.answer === target?.label;
  const canAdvance =
    stage === 0 ||
    (stage === 3
      ? speakingDone
      : passed || session.attempts >= 2 || session.answer === "__unavailable__");
  const questionId = pronunciationEvidenceKey(stage, target?.label ?? activity.model);
  const clip = getPronunciationAudioClip(target?.label ?? activity.model, stage === 4);
  const play = (text = target?.label ?? activity.model) => {
    if (!hasReportedPronunciationAudioIssue(text))
      speak(text, undefined, getPronunciationAudioClip(text, stage === 4)?.objectKey);
  };
  const save = (nextStage: Stage, nextSession: PronunciationSession) => {
    const saved: PronunciationSession = {
      ...nextSession,
      contentRevision: pronunciationContentRevision(lessonNumber),
      currentTargetId:
        nextStage > 0
          ? pronunciationTargetId(
              getPronunciationQuestion(
                lessonNumber,
                nextStage as 1 | 2 | 3 | 4,
                nextSession.trial,
                false,
                nextSession.currentTargetId
              ).target.label
            )
          : undefined,
    };
    sessionRef.current = saved;
    setSession(saved);
    setStage(nextStage);
    recordPronunciationCheckpoint(lessonId, nextStage, saved);
  };
  const advance = () => {
    if (finishedRef.current) return;
    if (!canAdvance) return;
    generationRef.current += 1;
    autoAdvance.cancel();
    stop();
    cancelSpokenFeedback();
    const current = sessionRef.current;
    const outcomes =
      stage > 0 &&
      stage !== 3 &&
      !audioUnavailable &&
      current.answer !== "__unavailable__" &&
      !(questionId in current.outcomes)
        ? { ...current.outcomes, [questionId]: false }
        : current.outcomes;
    if (stage === 4 && current.trial === trials - 1) {
      finishedRef.current = true;
      const score = Object.keys(outcomes).length
        ? Math.round(
            (100 * Object.values(outcomes).filter(Boolean).length) / Object.keys(outcomes).length
          )
        : 0;
      setCompletedScore(score);
      recordPronunciationCompletion(lessonId, score, stage);
      requestAnimationFrame(() => headingRef.current?.focus());
      return;
    }
    let nextStage = (stage === 0 || current.trial === trials - 1 ? stage + 1 : stage) as Stage;
    let nextEvidence = current.targetEvidence;
    if (nextStage === 3 && state.accessibility.includeSpeaking === false) {
      const stage3Targets = getPronunciationTargets(lessonNumber, false);
      nextEvidence = populateUnassessedSpeaking(current.targetEvidence, stage3Targets);
      nextStage = 4;
    }
    save(nextStage, {
      trial: nextStage === stage ? current.trial + 1 : 0,
      attempts: 0,
      answer: null,
      outcomes,
      version: 2,
      targetEvidence: nextEvidence,
      unlockedStage: Math.max(current.unlockedStage, nextStage),
    });
    requestAnimationFrame(() => headingRef.current?.focus());
  };
  // Pronunciation drills default to automatic progression, defeatable via Lesson Options or pause control.
  const [drillAutoAdvance, setDrillAutoAdvance] = useState(true);
  const isAutoAdvance = state.accessibility.autoAdvance || drillAutoAdvance;

  const autoAdvance = useAutoAdvance({
    enabled: isAutoAdvance,
    onAdvance: advance,
  });
  const clearPending = () => {
    generationRef.current += 1;
    autoAdvance.cancel();
    stop();
    cancelSpokenFeedback();
  };
  const selectAnswer = (value: string) => {
    const current = sessionRef.current;
    if (audioUnavailable || stage === 3 || current.answer === target?.label || finishedRef.current)
      return;
    clearPending();
    const correct = value === target?.label;
    save(stage, {
      ...current,
      answer: value,
      attempts: correct ? current.attempts : current.attempts + 1,
      targetEvidence: {
        ...current.targetEvidence,
        [targetId]: {
          ...current.targetEvidence?.[targetId],
          listening: current.targetEvidence?.[targetId]?.listening === false ? false : correct,
          updatedAt: new Date().toISOString(),
          nextReviewAt: new Date(Date.now() + (correct ? 3 : 1) * 86400000).toISOString(),
        },
      },
      outcomes:
        questionId in current.outcomes
          ? current.outcomes
          : { ...current.outcomes, [questionId]: correct },
    });
    const generation = generationRef.current;
    speakFeedback(
      {
        correct,
        targetLabel: target?.label ?? activity.model,
        chosenLabel: correct ? null : value,
      },
      () => {
        if (correct && generation === generationRef.current)
          autoAdvance.schedule(ADVANCE_DELAY_MS.correct);
      }
    );
  };
  const recordSpeaking = (speaking: NonNullable<PronunciationTargetEvidence["speaking"]>) => {
    clearPending();
    const current = sessionRef.current;
    save(stage, {
      ...current,
      targetEvidence: {
        ...current.targetEvidence,
        [targetId]: {
          ...current.targetEvidence?.[targetId],
          speaking:
            current.targetEvidence?.[targetId]?.speaking === "assessed" ? "assessed" : speaking,
          updatedAt: new Date().toISOString(),
          nextReviewAt: new Date(Date.now() + 86400000).toISOString(),
        },
      },
    });
  };
  const skipEntireSpeakingSection = () => {
    clearPending();
    const current = sessionRef.current;
    const stage3Targets = getPronunciationTargets(lessonNumber, false);
    const updatedTargetEvidence = populateUnassessedSpeaking(current.targetEvidence, stage3Targets);
    const nextStage: Stage = 4;
    save(nextStage, {
      ...current,
      trial: 0,
      attempts: 0,
      answer: null,
      currentTargetId: undefined,
      targetEvidence: updatedTargetEvidence,
      unlockedStage: Math.max(current.unlockedStage, nextStage),
    });
    requestAnimationFrame(() => headingRef.current?.focus());
  };
  const reset = () => {
    clearPending();
    finishedRef.current = false;
    setCompletedScore(null);
    save(0, emptySession());
    requestAnimationFrame(() => headingRef.current?.focus());
  };
  const go = (number: number) => {
    clearPending();
    dispatch({ type: "OPEN_FIGMA_PRONUNCIATION", lessonNumber: number });
  };
  const lessonIndex = FIGMA_PRONUNCIATION_LESSONS.findIndex(
    (lesson) => lesson.number === lessonNumber
  );
  const nextLesson = FIGMA_PRONUNCIATION_LESSONS[lessonIndex + 1];
  const previousLesson = FIGMA_PRONUNCIATION_LESSONS[lessonIndex - 1];
  useEffect(() => {
    headingRef.current?.focus();
  }, []);
  useEffect(
    () => () => {
      generationRef.current += 1;
    },
    []
  );
  const shortcutRef = useRef({ selectAnswer, play, advance });
  useEffect(() => {
    shortcutRef.current = { selectAnswer, play, advance };
  });

  const lastAutoplayKeyRef = useRef<string>("");
  const isListeningStage = stage === 1 || stage === 2 || stage === 4;
  // Automatically play audio prompts on listening questions (Stage 1: Discrimination, Stage 2: Meaning, Stage 4: Transfer)
  useEffect(() => {
    if (completedScore !== null || finishedRef.current) return;
    if (!isListeningStage) return;
    if (session.answer !== null) return;
    if (audioUnavailable) return;
    if (state.accessibility.includeListening === false) return;
    if (state.accessibility.autoPlayAudio === false) return;

    const trialKey = `${stage}:${session.trial}:${target?.label ?? activity.model}`;
    if (lastAutoplayKeyRef.current === trialKey) return;
    lastAutoplayKeyRef.current = trialKey;

    const timer = setTimeout(() => {
      if (sessionRef.current.answer === null && !finishedRef.current) {
        shortcutRef.current.play();
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [
    stage,
    isListeningStage,
    session.trial,
    session.answer,
    target?.label,
    activity.model,
    completedScore,
    audioUnavailable,
    state.accessibility.includeListening,
    state.accessibility.autoPlayAudio,
  ]);
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.repeat || (!shortcutsEnabled && event.key.length === 1 && event.key !== " "))
        return;
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        completedScore !== null ||
        (event.target instanceof HTMLElement &&
          event.target.closest(
            "button, a, input, textarea, select, summary, [contenteditable='true']"
          ))
      )
        return;
      const choice = stage === 3 ? undefined : question?.choices[Number(event.key) - 1];
      if (choice) {
        event.preventDefault();
        shortcutRef.current.selectAnswer(choice.label);
      }
      if (event.key === " " || event.key.toLowerCase() === "r") {
        event.preventDefault();
        shortcutRef.current.play();
      }
      if (event.key === "Enter") {
        event.preventDefault();
        shortcutRef.current.advance();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [question, completedScore, stage, shortcutsEnabled]);
  const instruction =
    stage === 0
      ? t("lessonShell.previewInstruction")
      : stage === 2
        ? t("pronunciation.choosePicture")
        : stage === 3
          ? t("pronunciationEnhancements.sayInstruction")
          : t("pronunciation.chooseHeard");
  const buttonClass = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-base font-bold text-foreground hover:bg-muted ${focusRing}`;

  const soundTipsContent = (
    <div className="space-y-3">
      {activity.focus && (
        <p lang="en" dir="ltr" className="text-sm text-foreground">
          {activity.focus}
        </p>
      )}
      <ul className="space-y-2" lang="en" dir="ltr">
        {activity.articulationCues.map((cue) => (
          <li key={cue} className="space-y-1">
            <p className="text-sm text-foreground">{cue}</p>
            <button type="button" className={buttonClass} onClick={() => play(cue)}>
              <Volume2 className="size-4" aria-hidden />
              {t("pronunciation.listenToContrast")}
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        {activity.contrastPairs.map(([a, b], pairIndex) => (
          <div key={`${a}:${b}:${pairIndex}`} className="flex flex-wrap gap-1" lang="en" dir="ltr">
            {[a, b].map((word, index) => (
              <button
                key={`${word}:${index}`}
                type="button"
                aria-label={t("pronunciation.playWord", { word })}
                className={buttonClass}
                onClick={() => play(word)}
              >
                {word}
              </button>
            ))}
          </div>
        ))}
      </div>
      {activity.arabicSpeakerTip && (
        <div className="space-y-1 text-sm text-muted-foreground">
          <p lang="en" dir="ltr">
            {activity.arabicSpeakerTip.tipEn}
          </p>
          <p lang="ar" dir="rtl">
            {activity.arabicSpeakerTip.tipAr}
          </p>
        </div>
      )}
    </div>
  );

  const aboutLessonContent = (
    <div className="space-y-2">
      <p lang="en" dir="ltr" className="text-sm text-foreground">
        {activity.objective}
      </p>
      {progress && (
        <p className="text-sm text-muted-foreground">
          {t("pronunciation.previousBest", { score: progress.bestScorePercent })}
        </p>
      )}
    </div>
  );

  if (state.accessibility.includePronunciation === false) {
    return (
      <div
        className="wp-lesson-session min-h-dvh w-full overflow-y-auto bg-background"
        aria-labelledby="pronunciation-disabled-title"
      >
        <div className="wp-container-reading wp-layout-gutter flex flex-col gap-6 py-6 sm:py-12">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => dispatch({ type: "GO", to: "learn" })}
            className="w-fit"
            iconLeft={<ArrowLeft className="size-5 rtl:rotate-180" aria-hidden />}
          >
            {t("lessonShell.backToLearn")}
          </Button>

          <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-card p-6 text-center shadow-wp-xs sm:p-12">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Headphones className="size-8" aria-hidden />
            </div>
            <h1
              id="pronunciation-disabled-title"
              className="mt-4 text-2xl font-black text-foreground sm:text-3xl"
            >
              {t("pronunciation.disabledTitle")}
            </h1>
            <p className="mt-2 max-w-md text-base text-muted-foreground">
              {t("pronunciation.disabledNotice")}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button
                variant="primary"
                size="md"
                onClick={() => setAccessibility({ includePronunciation: true })}
              >
                {t("pronunciation.enableNow")}
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={() => dispatch({ type: "GO", to: "learn" })}
              >
                {t("pronunciation.backToLearn")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="wp-lesson-session min-h-dvh w-full overflow-y-auto bg-background"
      aria-labelledby="pronunciation-title"
    >
      <div className="wp-container-wide wp-layout-gutter py-4 sm:py-6 flex flex-col min-h-[calc(100dvh-1.5rem)]">
        {completedScore !== null ? (
          <div className="mx-auto max-w-2xl flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <button
                type="button"
                className={buttonClass}
                onClick={() => {
                  clearPending();
                  dispatch({ type: "GO", to: "pronunciation-curriculum" });
                }}
              >
                <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
                {t("ux.backToCourse")}
              </button>
            </div>
            <header>
              <p className="text-sm font-semibold text-primary">
                {t("pronunciation.badge", {
                  current: lessonIndex + 1,
                  total: FIGMA_PRONUNCIATION_LESSONS.length,
                })}
              </p>
              <h1
                ref={headingRef}
                tabIndex={-1}
                id="pronunciation-title"
                className={`mt-1 text-2xl font-bold text-foreground sm:text-3xl ${focusRing}`}
                lang="en"
                dir="ltr"
              >
                {activity.title}
              </h1>
            </header>
            <section className="space-y-4" aria-label={t("pronunciation.completeBadge")}>
              <h2 className="text-xl font-bold">
                {t("lessonShell.recognitionResult", { score: completedScore })}
              </h2>
              <p className="text-base text-foreground">{t("lessonShell.speakingDisclaimer")}</p>
              <p>{t("pronunciationEnhancements.completionMessage")}</p>
              <p>
                {completedScore >= 80
                  ? t("pronunciation.reviewInDays", { days: 3 })
                  : t("pronunciation.reviewTomorrow")}
              </p>
              <p>
                {t("pronunciationEnhancements.speakingCoverage", {
                  count: Object.values(session.targetEvidence ?? {}).filter(
                    (item) => item.speaking === "assessed"
                  ).length,
                  total:
                    getPronunciationTargets(lessonNumber, false).length +
                    getPronunciationTargets(lessonNumber, true).length,
                })}
              </p>
              <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
                <p className="text-sm font-bold text-foreground">
                  {t("pronunciationEnhancements.wordResults")}
                </p>
                <ul className="space-y-2">
                  {activity.items.map((item) => {
                    const evidence = session.targetEvidence?.[pronunciationTargetId(item.label)];
                    return (
                      <li
                        key={pronunciationTargetId(item.label)}
                        className="flex flex-wrap justify-between gap-2 text-sm"
                      >
                        <bdi lang="en" dir="ltr">
                          {item.label}
                        </bdi>
                        <span className="text-muted-foreground">
                          {t(
                            evidence?.listening === true
                              ? "pronunciationEnhancements.listenChecked"
                              : "pronunciationEnhancements.listenPending"
                          )}{" "}
                          ·{" "}
                          {t(
                            `pronunciationEnhancements.evidence.${evidence?.speaking ?? "unassessed"}`
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" className={buttonClass} onClick={reset}>
                  {t("pronunciation.reviewAgain")}
                </button>
                <button
                  type="button"
                  className={`inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 py-3 text-base font-bold text-primary-foreground hover:bg-primary ${focusRing}`}
                  onClick={() =>
                    nextLesson
                      ? go(nextLesson.number)
                      : dispatch({ type: "GO", to: "pronunciation-curriculum" })
                  }
                >
                  {nextLesson ? t("pronunciation.nextLesson") : t("pronunciation.back")}
                </button>
              </div>
              {activity.reviewSentences.length > 0 && (
                <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
                  <p className="text-sm font-bold text-foreground">
                    {t("pronunciation.usageReviewTitle")}
                  </p>
                  {activity.reviewSentences.map((sentence) => (
                    <div key={sentence}>
                      <button
                        type="button"
                        className={buttonClass}
                        lang="en"
                        dir="ltr"
                        onClick={() => play(sentence)}
                      >
                        {sentence}
                      </button>
                      <PrivateRecordCompare target={sentence} />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : (
          <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-8 flex-1 min-h-0">
            {/* Side-Rail Workspace on Desktop (lg+) / Context Header on Mobile */}
            <aside className="wp-course-sidebar w-full lg:w-80 lg:shrink-0 lg:self-start lg:sticky lg:top-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  className={buttonClass}
                  onClick={() => {
                    clearPending();
                    dispatch({ type: "GO", to: "pronunciation-curriculum" });
                  }}
                >
                  <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
                  {t("ux.backToCourse")}
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    ariaLabel={t("lessonShell.options")}
                    title={t("lessonShell.options")}
                    className={buttonClass}
                    icon={<SlidersHorizontal className="size-5" aria-hidden="true" />}
                  />
                  <DropdownMenuContent
                    align="end"
                    className="w-[calc(100vw-2rem)] max-w-xs sm:w-80"
                  >
                    <div className="border-b border-border/60 px-3 py-2 mb-1">
                      <p className="text-sm font-bold text-foreground">
                        {t("lessonShell.options")}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{activity.title}</p>
                    </div>

                    <DropdownMenuLabel>{t("lessonShell.actions")}</DropdownMenuLabel>
                    <DropdownMenuItem
                      icon={<RotateCcw className="size-4" aria-hidden="true" />}
                      onClick={reset}
                    >
                      {t("lessonShell.restart")}
                    </DropdownMenuItem>
                    {previousLesson && (
                      <DropdownMenuItem
                        icon={<ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />}
                        onClick={() => go(previousLesson.number)}
                      >
                        {t("pronunciation.previousLesson")}
                      </DropdownMenuItem>
                    )}
                    {nextLesson && (
                      <DropdownMenuItem
                        icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />}
                        onClick={() => go(nextLesson.number)}
                      >
                        {t("pronunciation.nextLesson")}
                      </DropdownMenuItem>
                    )}
                    {stage === 3 && (
                      <DropdownMenuItem
                        icon={
                          <FastForward
                            className="size-4 rtl:rotate-180 text-primary"
                            aria-hidden="true"
                          />
                        }
                        onClick={skipEntireSpeakingSection}
                      >
                        {t("pronunciationEnhancements.skipSpeakingSection")}
                      </DropdownMenuItem>
                    )}

                    <DropdownMenuSeparator />

                    <DropdownMenuLabel>{t("lessonShell.preferences")}</DropdownMenuLabel>
                    <DropdownMenuToggleItem
                      icon={<Zap className="size-4 text-primary" aria-hidden="true" />}
                      label={t("lessonShell.autoAdvance")}
                      description={t("lessonShell.autoAdvanceDesc")}
                      stateText={t(isAutoAdvance ? "settings.enabled" : "settings.disabled")}
                      ariaLabel={t(isAutoAdvance ? "lessonShell.autoOn" : "lessonShell.autoOff")}
                      checked={isAutoAdvance}
                      onCheckedChange={() => {
                        clearPending();
                        if (state.accessibility.autoAdvance) {
                          setAccessibility({ autoAdvance: false });
                        }
                        setDrillAutoAdvance(!isAutoAdvance);
                      }}
                    />
                    <DropdownMenuToggleItem
                      icon={<Mic className="size-4 text-primary" aria-hidden="true" />}
                      label={t("lessonShell.speakingExercises")}
                      description={t("lessonShell.speakingExercisesDesc")}
                      stateText={t(
                        state.accessibility.includeSpeaking
                          ? "settings.enabled"
                          : "settings.disabled"
                      )}
                      ariaLabel={t("pronunciationEnhancements.speakingToggle", {
                        state: state.accessibility.includeSpeaking
                          ? t("settings.enabled")
                          : t("settings.disabled"),
                      })}
                      checked={state.accessibility.includeSpeaking}
                      onCheckedChange={() => {
                        clearPending();
                        const nextVal = !state.accessibility.includeSpeaking;
                        setAccessibility({ includeSpeaking: nextVal });
                        if (!nextVal && stage === 3) {
                          skipEntireSpeakingSection();
                        }
                      }}
                    />
                    <DropdownMenuToggleItem
                      icon={<Volume2 className="size-4 text-primary" aria-hidden="true" />}
                      label={t("lessonShell.autoPlayAudio")}
                      description={t("lessonShell.autoPlayAudioDesc")}
                      stateText={t(
                        state.accessibility.autoPlayAudio !== false
                          ? "settings.enabled"
                          : "settings.disabled"
                      )}
                      ariaLabel={t("pronunciationEnhancements.autoPlayAudioToggle", {
                        state:
                          state.accessibility.autoPlayAudio !== false
                            ? t("settings.enabled")
                            : t("settings.disabled"),
                      })}
                      checked={state.accessibility.autoPlayAudio !== false}
                      onCheckedChange={() => {
                        clearPending();
                        setAccessibility({
                          autoPlayAudio: !(state.accessibility.autoPlayAudio !== false),
                        });
                      }}
                    />
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Lesson Context Card */}
              <div className="wp-course-context rounded-2xl border border-border bg-card p-3 sm:p-4 shadow-wp-xs">
                <header>
                  <p className="text-xs sm:text-sm font-semibold text-primary">
                    {t("pronunciation.badge", {
                      current: lessonIndex + 1,
                      total: FIGMA_PRONUNCIATION_LESSONS.length,
                    })}
                  </p>
                  <h1
                    ref={headingRef}
                    tabIndex={-1}
                    id="pronunciation-title"
                    className={`mt-0.5 text-base sm:text-2xl font-bold text-foreground break-words ${focusRing}`}
                    lang="en"
                    dir="ltr"
                  >
                    {activity.title}
                  </h1>
                </header>

                <div className="wp-course-sticky mt-3 pt-3 border-t border-border">
                  <CourseLessonNavigation
                    stages={STAGES.map((name, index) => ({
                      id: name,
                      label: t(`lessonShell.stages.${name}`),
                      group: ([0, 0, 1, 2, 3] as const)[index],
                      completed: index < session.unlockedStage,
                      locked: index > session.unlockedStage,
                    }))}
                    currentIndex={stage}
                    onSelect={(index) => {
                      if (index === stage || index > session.unlockedStage) return;
                      clearPending();
                      save(index as Stage, {
                        ...sessionRef.current,
                        currentTargetId: undefined,
                        trial: 0,
                        attempts: 0,
                        answer: null,
                      });
                    }}
                  />
                </div>
              </div>
            </aside>

            {/* Main Focus Stage: dedicated exclusively to the question, prompt, audio, and choices */}
            <div className="min-w-0 flex flex-col justify-between gap-4 lg:col-start-2 lg:row-start-1 lg:row-span-2">
              {progress?.status === "in-progress" && progress.session?.version !== 2 && (
                <p role="status" className="text-sm text-foreground">
                  {t("lessonShell.legacyResume")}
                </p>
              )}

              {/* Focused Question Header & Audio Controls */}
              <section
                className="flex-1 min-h-0 flex flex-col gap-4"
                aria-labelledby="pronunciation-instruction"
              >
                <div className="space-y-3 shrink-0">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2
                      id="pronunciation-instruction"
                      data-question-prompt
                      className="wp-question-prompt"
                    >
                      {instruction}
                    </h2>
                    {stage > 0 && (
                      <div className="flex items-center gap-2">
                        <span
                          role="status"
                          className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-xs sm:text-sm font-bold text-primary"
                        >
                          {t("pronunciation.checkProgress", {
                            current: session.trial + 1,
                            total: trials,
                          })}
                        </span>
                        {stage === 3 && state.accessibility.includeSpeaking !== false && (
                          <button
                            type="button"
                            onClick={skipEntireSpeakingSection}
                            className={`min-h-11 ${buttonClass} text-sm`}
                          >
                            <FastForward
                              className="size-4 rtl:rotate-180 text-primary"
                              aria-hidden
                            />
                            <span>{t("pronunciationEnhancements.skipSpeakingSection")}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Top Control Bar: Audio, Speed, Persistent Auto-Advance toggle, and Next button — wraps gracefully without horizontal scrolling */}
                  <div className="wp-pronunciation-toolbar flex flex-wrap items-center gap-2 pt-1 w-full min-w-0">
                    {stage === 0 && previewPairs.length > 1 && (
                      <div className="inline-flex min-w-0 flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={previewPairIndex === 0}
                          onClick={() => setPreviewPairIndex((prev) => Math.max(0, prev - 1))}
                          className={`min-h-11 min-w-11 p-2 rounded-xl border border-border bg-card font-semibold text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 shrink-0 ${focusRing}`}
                          aria-label={t("pronunciation.previousPair")}
                        >
                          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
                        </button>
                        <span className="text-sm font-bold text-muted-foreground whitespace-nowrap px-2">
                          {previewPairIndex + 1} / {previewPairs.length}
                        </span>
                        <button
                          type="button"
                          disabled={previewPairIndex === previewPairs.length - 1}
                          onClick={() => setPreviewPairIndex((prev) => prev + 1)}
                          className={`min-h-11 min-w-11 p-2 rounded-xl border border-border bg-card font-semibold text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 shrink-0 ${focusRing}`}
                          aria-label={t("pronunciation.nextPair")}
                        >
                          <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
                        </button>
                      </div>
                    )}

                    {/* Left controls */}
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 sm:gap-2 [&>button]:min-w-11 [&>button]:max-w-full [&>button]:shrink [&>button>span]:whitespace-normal">
                      {stage !== 3 && (
                        <>
                          <button
                            type="button"
                            disabled={clipUnavailable || status === "unsupported"}
                            aria-busy={status === "loading"}
                            aria-label={
                              status === "playing"
                                ? t("lessonShell.stopAudio")
                                : isError && !clipUnavailable
                                  ? t("readingPlayer.retry")
                                  : t("pronunciation.play")
                            }
                            className={`min-h-11 max-w-full min-w-0 px-2.5 sm:px-3.5 rounded-xl border-2 border-primary bg-primary/10 text-primary hover:bg-primary/20 font-bold inline-flex items-center gap-1.5 sm:gap-2 shrink-0 ${focusRing}`}
                            onClick={() =>
                              status === "playing"
                                ? stop()
                                : speak(target?.label ?? activity.model, undefined, clip?.objectKey)
                            }
                          >
                            <Volume2 className="size-5 shrink-0" aria-hidden />
                            <span className="text-sm sm:text-base">
                              {status === "playing"
                                ? t("lessonShell.stopAudio")
                                : isError && !clipUnavailable
                                  ? t("readingPlayer.retry")
                                  : t("pronunciation.playShort")}
                            </span>
                          </button>
                          <button
                            type="button"
                            className={`min-h-11 min-w-11 px-2.5 sm:px-3 rounded-xl border border-border bg-card hover:bg-muted font-semibold text-foreground inline-flex items-center gap-1 sm:gap-1.5 shrink-0 text-sm ${focusRing}`}
                            aria-label={t("lessonShell.playback", {
                              speed: t(
                                slowPlayback
                                  ? "pronunciation.slowSpeed"
                                  : "pronunciation.normalSpeed"
                              ),
                            })}
                            aria-pressed={slowPlayback}
                            onClick={() => setSlowPlayback(!slowPlayback)}
                            title={t("lessonShell.playback", {
                              speed: t(
                                slowPlayback
                                  ? "pronunciation.slowSpeed"
                                  : "pronunciation.normalSpeed"
                              ),
                            })}
                          >
                            <span aria-hidden="true">{slowPlayback ? "0.75×" : "1×"}</span>
                          </button>
                          {stage === 4 &&
                            clip?.speaker ===
                              getPronunciationAudioClip(target?.label ?? activity.model)
                                ?.speaker && (
                              <span className="hidden 2xl:inline text-xs text-muted-foreground font-medium shrink-0">
                                {t("pronunciationEnhancements.sameSpeaker")}
                              </span>
                            )}
                        </>
                      )}

                      {/* Auto-advance persistent toggle (always in header, never intermittent) */}
                      {stage > 0 && (
                        <button
                          type="button"
                          aria-pressed={isAutoAdvance}
                          aria-label={
                            autoAdvance.isPending
                              ? t("lessonShell.pauseAdvance")
                              : `${t("lessonShell.autoAdvance")}: ${t(isAutoAdvance ? "settings.enabled" : "settings.disabled")}`
                          }
                          title={
                            autoAdvance.isPending
                              ? t("lessonShell.pauseAdvance")
                              : `${t("lessonShell.autoAdvance")}: ${t(isAutoAdvance ? "settings.enabled" : "settings.disabled")}`
                          }
                          onClick={() => {
                            if (autoAdvance.isPending) {
                              clearPending();
                              setAccessibility({ autoAdvance: false });
                              setDrillAutoAdvance(false);
                            } else {
                              const next = !isAutoAdvance;
                              setAccessibility({ autoAdvance: next });
                              setDrillAutoAdvance(next);
                            }
                          }}
                          className={`min-h-11 px-2.5 sm:px-3 rounded-xl border font-semibold inline-flex items-center gap-1 sm:gap-1.5 shrink-0 text-sm transition-colors ${focusRing} ${
                            autoAdvance.isPending
                              ? "border-primary bg-primary/10 text-primary animate-pulse"
                              : isAutoAdvance
                                ? "border-border bg-card text-foreground hover:bg-muted"
                                : "border-border/60 bg-muted/40 text-muted-foreground hover:bg-muted"
                          }`}
                        >
                          {autoAdvance.isPending ? (
                            <span
                              className="size-2 rounded-full bg-primary animate-ping shrink-0"
                              aria-hidden
                            />
                          ) : (
                            <Zap
                              className={`size-4 shrink-0 ${isAutoAdvance ? "text-primary" : "text-muted-foreground"}`}
                              aria-hidden
                            />
                          )}
                          <span>
                            {autoAdvance.isPending ? (
                              <>
                                <span className="hidden md:inline">
                                  {t("lessonShell.autoAdvancing")}
                                </span>
                                <span className="md:hidden">{t("lessonShell.pauseAdvance")}</span>
                              </>
                            ) : (
                              <>
                                <span className="hidden 2xl:inline">
                                  {t(isAutoAdvance ? "lessonShell.autoOn" : "lessonShell.autoOff")}
                                </span>
                                <span className="2xl:hidden">
                                  {t(
                                    isAutoAdvance
                                      ? "lessonShell.autoShortOn"
                                      : "lessonShell.autoShortOff"
                                  )}
                                </span>
                              </>
                            )}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Right action: Next Question button (inline, never full-width, single line) */}
                    <div className="flex min-w-0 max-w-full items-center gap-2 ms-auto">
                      {canAdvance && (
                        <button
                          type="button"
                          onClick={advance}
                          className={`inline-flex min-h-11 min-w-0 max-w-full items-center gap-1.5 sm:gap-2 rounded-xl bg-primary px-3 sm:px-4 py-2 text-sm sm:text-base font-bold text-primary-foreground shadow-wp-xs hover:bg-primary/90 transition-all ${focusRing}`}
                        >
                          <span>
                            {stage === 0
                              ? t("lessonShell.startListening")
                              : session.trial < trials - 1
                                ? t("lessonShell.nextQuestion")
                                : stage === 4
                                  ? t("lessonShell.seeResults")
                                  : t("lessonShell.nextStep", {
                                      name: t(`lessonShell.stages.${STAGES[stage + 1]}`),
                                    })}
                          </span>
                          <ArrowRight className="size-4 rtl:rotate-180 shrink-0" aria-hidden />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {stage !== 0 && stage !== 3 && audioUnavailable && (
                  <div className="space-y-2 rounded-xl border border-border bg-muted p-4">
                    <p role="status">{t("pronunciationEnhancements.audioPending")}</p>
                    <button
                      type="button"
                      className={buttonClass}
                      onClick={() => {
                        clearPending();
                        save(stage, { ...sessionRef.current, answer: "__unavailable__" });
                      }}
                    >
                      {t("pronunciationEnhancements.audioContinue")}
                    </button>
                  </div>
                )}
                {recoveryMessage && (
                  <p role="alert" className="text-base text-foreground">
                    {recoveryMessage}
                  </p>
                )}

                {/* Stage Exercise Area */}
                {stage === 0 ? (
                  <div className="flex-1 min-h-0 flex flex-col justify-between gap-4">
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 min-h-0 items-start">
                      {currentPair.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          aria-label={t("pronunciation.playWord", { word: item.label })}
                          disabled={hasReportedPronunciationAudioIssue(item.label)}
                          title={
                            hasReportedPronunciationAudioIssue(item.label)
                              ? t("pronunciationEnhancements.audioPending")
                              : undefined
                          }
                          onClick={() => play(item.label)}
                          className={`group flex flex-col min-h-0 w-full overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-border bg-card transition-all hover:border-primary hover:shadow-wp-sm justify-between ${focusRing}`}
                        >
                          <div className="wp-pronunciation-choice-media relative w-full  min-h-0 overflow-hidden bg-muted flex items-center justify-center">
                            <WordImage
                              item={item}
                              className="size-full object-contain object-center transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                            />
                          </div>
                          <span
                            className="flex min-h-12 shrink-0 items-center justify-center px-4 py-3 text-base font-bold text-foreground border-t border-border/70 bg-card"
                            lang="en"
                            dir="ltr"
                          >
                            {item.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : stage === 3 ? (
                  state.accessibility.includeSpeaking === false ? (
                    <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-card p-6 text-center sm:p-10 space-y-4 shadow-wp-xs">
                      <div className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                        <MicOff className="size-7" aria-hidden />
                      </div>
                      <h3 className="text-xl font-bold text-foreground">
                        {t("pronunciationEnhancements.speakingDisabledInSettings")}
                      </h3>
                      <div className="flex flex-wrap justify-center gap-3 pt-2">
                        <button
                          type="button"
                          className={`min-h-11 ${buttonClass} bg-primary text-primary-foreground hover:bg-primary/90`}
                          onClick={() => setAccessibility({ includeSpeaking: true })}
                        >
                          {t("settings.enabled")}
                        </button>
                        <button
                          type="button"
                          className={buttonClass}
                          onClick={skipEntireSpeakingSection}
                        >
                          {t("lessonShell.nextStep", {
                            name: t("lessonShell.stages.transfer"),
                          })}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Hero Prompt Card */}
                      <div className="flex flex-col items-center gap-4 rounded-3xl border border-border bg-card p-6 sm:p-8 text-center shadow-wp-xs">
                        {target && target.imageRef && (
                          <div className="w-full max-w-md sm:max-w-xl overflow-hidden rounded-2xl border border-border/80 bg-muted/20 shadow-wp-xs">
                            <WordImage
                              item={target}
                              className="aspect-[16/10] sm:aspect-[16/9] w-full object-cover object-center"
                            />
                          </div>
                        )}
                        <div className="flex flex-col items-center gap-2">
                          <h3
                            className="text-3xl sm:text-4xl font-black tracking-tight text-foreground"
                            lang="en"
                            dir="ltr"
                          >
                            {target?.label}
                          </h3>
                          {getStressBeatPattern(lessonNumber, target?.label ?? "") && (
                            <span
                              className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-xs font-bold text-primary"
                              aria-label={t("pronunciation.rhythmBeatAria", {
                                beat: getStressBeatPattern(lessonNumber, target?.label ?? "")!,
                              })}
                            >
                              {getStressBeatPattern(lessonNumber, target?.label ?? "")}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Recording Interface */}
                      <PrivateRecordCompare
                        key={questionId}
                        target={target?.label ?? activity.model}
                        defaultOpen
                        noDetails
                        onEvidence={recordSpeaking}
                      />

                      {/* Actions and status */}
                      {!speakingDone && (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <button
                            type="button"
                            className={buttonClass}
                            onClick={() => recordSpeaking("unassessed")}
                          >
                            {t("pronunciationEnhancements.skipSpeaking")}
                          </button>
                          <button
                            type="button"
                            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-base font-bold text-foreground hover:bg-muted ${focusRing}`}
                            onClick={skipEntireSpeakingSection}
                          >
                            <FastForward
                              className="size-4 rtl:rotate-180 text-primary"
                              aria-hidden
                            />
                            <span>{t("pronunciationEnhancements.skipSpeakingSection")}</span>
                          </button>
                        </div>
                      )}
                      {speakingDone && (
                        <div className="rounded-2xl border border-border bg-secondary/40 p-4">
                          <p role="status" className="text-sm font-bold text-foreground">
                            {t(`pronunciationEnhancements.evidence.${speakingEvidence}`)}
                          </p>
                        </div>
                      )}
                    </div>
                  )
                ) : (
                  <div className="flex-1 min-h-0 flex flex-col">
                    <div
                      className={`grid min-h-0 w-full gap-3 sm:gap-4 items-start ${
                        question?.choices.length === 2 ? "grid-cols-2" : "grid-cols-2 grid-rows-2"
                      }`}
                    >
                      {question?.choices.map((item, index) => (
                        <button
                          key={item.label}
                          type="button"
                          tabIndex={0}
                          aria-pressed={session.answer === item.label}
                          aria-disabled={passed || audioUnavailable}
                          aria-invalid={session.answer === item.label && !passed ? true : undefined}
                          aria-label={t("pronunciation.choiceLabel", {
                            number: index + 1,
                            word: item.label,
                          })}
                          onClick={() => selectAnswer(item.label)}
                          className={`group flex flex-col h-full min-h-[160px] sm:min-h-0 w-full overflow-hidden rounded-2xl sm:rounded-3xl border-2 bg-card text-start font-bold transition-all justify-between ${focusRing} ${
                            session.answer === item.label
                              ? passed
                                ? "border-feedback-success bg-feedback-success-surface"
                                : "border-feedback-error-border bg-feedback-error-surface"
                              : "border-border hover:border-primary hover:shadow-wp-sm"
                          }`}
                          dir="ltr"
                        >
                          {Boolean(item.imageRef) && (
                            <div className="wp-pronunciation-choice-media relative w-full  min-h-0 overflow-hidden bg-muted flex items-center justify-center">
                              <WordImage
                                item={item}
                                className="size-full object-contain object-center transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                              />
                            </div>
                          )}
                          <div
                            className={`flex min-h-12 shrink-0 items-center justify-between gap-2 px-4 py-3 border-t border-border/70 transition-colors ${
                              session.answer === item.label
                                ? passed
                                  ? "bg-feedback-success-surface"
                                  : "bg-feedback-error-surface"
                                : "bg-card"
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              {session.answer === item.label &&
                                (passed ? (
                                  <Check
                                    className="size-5 text-feedback-success shrink-0"
                                    aria-hidden
                                  />
                                ) : (
                                  <X className="size-5 text-feedback-error shrink-0" aria-hidden />
                                ))}
                              <span
                                lang="en"
                                dir="ltr"
                                className="min-w-0 break-words text-base font-bold text-foreground"
                              >
                                {item.label}
                              </span>
                              {getStressBeatPattern(lessonNumber, item.label) && (
                                <span
                                  className="rounded bg-secondary/80 px-2 py-0.5 text-xs font-bold text-primary"
                                  aria-label={t("pronunciation.rhythmBeatAria", {
                                    beat: getStressBeatPattern(lessonNumber, item.label)!,
                                  })}
                                >
                                  {getStressBeatPattern(lessonNumber, item.label)}
                                </span>
                              )}
                            </span>
                            <kbd className="hidden sm:inline-flex h-6 min-w-6 items-center justify-center rounded-lg border border-border bg-muted px-2 font-mono text-xs font-bold text-muted-foreground shadow-wp-xs">
                              {index + 1}
                            </kbd>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Screen-reader-only feedback announcement to preserve WCAG 2.2 AAA without visual clutter or layout shifts */}
                {stage !== 3 && session.answer && session.answer !== "__unavailable__" && (
                  <div role="status" className="sr-only">
                    {passed
                      ? t("pronunciation.correct")
                      : session.attempts >= 2
                        ? t("lessonShell.supportContinue")
                        : t("pronunciation.retry")}
                  </div>
                )}
              </section>
            </div>
            <div className="flex flex-col gap-3 lg:col-start-1 lg:row-start-2 lg:self-start">
              <HelpDisclosure label={t("lessonShell.soundTips")}>{soundTipsContent}</HelpDisclosure>
              <HelpDisclosure label={t("lessonShell.aboutLesson")}>
                {aboutLessonContent}
              </HelpDisclosure>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
