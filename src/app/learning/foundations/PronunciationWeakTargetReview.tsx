import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../../i18n";
import { useLearner } from "../../context/LearnerContext";
import { Button } from "../../shared/Button";
import { ChoiceOptionGroup } from "../../shared/ChoiceOptionGroup";
import { useAudio } from "../../shared/useAudio";
import { FIGMA_PRONUNCIATION_LESSONS, getPronunciationQuestion } from "./figmaPronunciationCatalog";
import { getPronunciationTargets, pronunciationTargetId } from "./pronunciationTargets";
import { getPronunciationAudioClip } from "./pronunciationAudioManifest";
import { hasReportedPronunciationAudioIssue } from "./pronunciationAudioQuality";
import type { PronunciationProgress } from "./pronunciationProgress";

/** A bounded practice queue; it never overwrites independent lesson evidence. */
export function selectWeakPronunciationTargets(progress: PronunciationProgress) {
  return FIGMA_PRONUNCIATION_LESSONS.flatMap((lesson) => {
    const saved = progress[`lesson-${String(lesson.number).padStart(2, "0")}`];
    const evidence = { ...saved?.targetEvidence, ...saved?.session?.targetEvidence };
    return getPronunciationTargets(lesson.number, false).flatMap((target) => {
      const id = pronunciationTargetId(target.label);
      return evidence[id]?.listening === false
        ? [{ lessonNumber: lesson.number, targetId: id }]
        : [];
    });
  }).slice(0, 4);
}

export function PronunciationWeakTargetReview({
  onBack,
  onOpenLesson,
}: {
  onBack: () => void;
  onOpenLesson: (number: number) => void;
}) {
  const { t } = useI18n();
  const { state } = useLearner();
  const [queue] = useState(() => selectWeakPronunciationTargets(state.pronunciationProgress));
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<string>();
  const [submitted, setSubmitted] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const audio = useAudio({ lang: "en-US", preferLocal: false });
  useEffect(() => {
    heading.current?.focus();
  }, [index]);
  const entry = queue[index];
  const question = entry
    ? getPronunciationQuestion(entry.lessonNumber, 1, 0, false, entry.targetId)
    : undefined;
  const clip = question ? getPronunciationAudioClip(question.target.label) : undefined;
  const unavailable =
    !clip ||
    !state.accessibility.includeListening ||
    audio.isError ||
    (question && hasReportedPronunciationAudioIssue(question.target.label));
  const next = () => {
    audio.stop();
    setIndex((value) => value + 1);
    setAnswer(undefined);
    setSubmitted(false);
  };
  return (
    <section className="wp-container-reading wp-layout-gutter space-y-5 py-6">
      <Button variant="outline" onClick={onBack}>
        {t("ux.backToCourse")}
      </Button>
      <h1 ref={heading} tabIndex={-1} className="text-2xl font-bold text-foreground outline-none">
        {t("pronunciation.weakReviewTitle")}
      </h1>
      <p className="text-base text-muted-foreground">{t("pronunciation.weakReviewDescription")}</p>
      {entry && question ? (
        <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
          <p>{t("quiz.questionOf", { current: index + 1, total: queue.length })}</p>
          <Button
            disabled={Boolean(unavailable)}
            onClick={() => audio.speak(question.target.label, undefined, clip?.objectKey)}
          >
            {t("pronunciation.weakReviewListen")}
          </Button>
          {unavailable ? (
            <p role="status">{t("pronunciation.weakReviewUnavailable")}</p>
          ) : (
            <>
              <ChoiceOptionGroup
                label={t("pronunciation.weakReviewQuestion")}
                value={answer}
                correctValue={submitted ? question.target.label : undefined}
                disabled={submitted}
                revealFeedback={submitted}
                onChange={setAnswer}
                options={question.choices.map((item) => ({
                  value: item.label,
                  label: (
                    <bdi lang="en" dir="ltr">
                      {item.label}
                    </bdi>
                  ),
                  accessibleLabel: item.label,
                }))}
              />
              {!submitted ? (
                <Button disabled={!answer} onClick={() => setSubmitted(true)}>
                  {t("quiz.checkAnswer")}
                </Button>
              ) : (
                <p role="status">
                  {t("pronunciation.weakReviewModel")}{" "}
                  <bdi lang="en" dir="ltr">
                    {question.target.label}
                  </bdi>
                </p>
              )}
            </>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={() => {
                audio.stop();
                onOpenLesson(entry.lessonNumber);
              }}
            >
              {t("pronunciation.weakReviewLesson")}
            </Button>
            <Button onClick={next}>{t("action.next")}</Button>
          </div>
        </div>
      ) : (
        <p role="status">{t("pronunciation.weakReviewComplete")}</p>
      )}
    </section>
  );
}
