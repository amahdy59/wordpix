import { CourseActionFooter } from "../../../shared/CourseActionFooter";
import { useState } from "react";
import { Award, CheckSquare, Sparkles, ExternalLink, ArrowLeft, CheckCircle2 } from "lucide-react";
import type { ConversationUnit } from "../conversationTypes";
import { useI18n } from "../../../../i18n";
import { SpeechRecordCompare } from "../../../shared/SpeechRecordCompare";
import { TaskChecklist } from "../../../shared/TaskChecklist";

interface Props {
  unit: ConversationUnit;
  isMastered: boolean;
  prerequisitesComplete: boolean;
  initialResponse: string;
  initialTasksCompleted?: string[];
  onSaveResponse: (response: string) => void;
  onSaveTasksCompleted?: (tasks: string[]) => void;
  onComplete: () => void;
  onPrev: () => void;
  onExit: () => void;
}

function taskId(text: string): string {
  return `task:${text.trim().toLowerCase()}`;
}

export function ChallengeStage({
  unit,
  isMastered,
  prerequisitesComplete,
  initialResponse,
  initialTasksCompleted,
  onSaveResponse,
  onSaveTasksCompleted,
  onComplete,
  onPrev,
  onExit,
}: Props) {
  const { t } = useI18n();
  const [completedTasks, setCompletedTasks] = useState<Set<number>>(
    () =>
      new Set(
        unit.speakingChallenge.tasks.flatMap((task, index) =>
          initialTasksCompleted?.includes(taskId(task)) ||
          initialTasksCompleted?.includes(String(index))
            ? [index]
            : []
        )
      )
  );
  const [response, setResponse] = useState(initialResponse);
  const [justCompleted, setJustCompleted] = useState(false);

  const toggleTask = (idx: number) => {
    const next = new Set(completedTasks);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    setCompletedTasks(next);
    onSaveTasksCompleted?.(
      Array.from(next).map((index) => taskId(unit.speakingChallenge.tasks[index]))
    );
  };

  const handleFinishUnit = () => {
    if (!canFinish || justCompleted) return;
    onSaveResponse(response.trim());
    onComplete();
    setJustCompleted(true);
  };
  const allTasksComplete = unit.speakingChallenge.tasks.every((_, index) =>
    completedTasks.has(index)
  );
  const canFinish =
    prerequisitesComplete && allTasksComplete && response.trim().split(/\s+/).length >= 3;

  return (
    <div className="wp-stage-flow wp-container-content flex flex-col gap-4 py-2">
      {/* Stage Header */}
      <div className="flex items-center justify-between gap-4">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
          <Award className="size-4" aria-hidden />
          {t("conversation.challengeStage")}
        </span>

        {isMastered && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-feedback-success-surface px-3 py-1 text-sm font-black text-feedback-success-foreground">
            <CheckCircle2 className="size-4" aria-hidden />
            {t("conversation.unitMastered")}
          </span>
        )}
      </div>

      <p className="text-base text-muted-foreground">{t("conversation.challengePurpose")}</p>
      {/* Scenario Hero Card */}
      <section
        className="rounded-3xl border-2 border-primary/40 bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-8 shadow-wp-sm"
        aria-labelledby="challenge-heading"
      >
        <span className="text-sm font-semibold text-primary">
          {t("conversation.realWorldChallenge")}
        </span>
        <h2
          id="challenge-heading"
          className="wp-type-stage-title mt-2 font-black text-foreground tracking-tight"
        >
          {unit.speakingChallenge.title}
        </h2>
        <p
          lang="en"
          dir="ltr"
          className="wp-prose mt-3 text-base sm:text-lg font-medium text-foreground leading-relaxed"
        >
          {unit.speakingChallenge.scenario}
        </p>
      </section>

      <section
        className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-wp-xs"
        aria-labelledby="challenge-response-title"
      >
        <h2
          id="challenge-response-title"
          className="wp-type-stage-title text-base font-black text-foreground"
        >
          {t("conversation.challengeResponse")}
        </h2>
        <p
          id="challenge-response-help"
          className="mt-1 text-base font-medium text-muted-foreground"
        >
          {t("conversation.challengeResponseHelp")}
        </p>
        <label className="sr-only" htmlFor="challenge-response">
          {t("conversation.challengeResponse")}
        </label>
        <textarea
          id="challenge-response"
          aria-describedby="challenge-response-help challenge-response-requirement"
          lang="en"
          dir="ltr"
          rows={5}
          maxLength={6000}
          value={response}
          onChange={(event) => {
            setResponse(event.target.value);
            onSaveResponse(event.target.value);
          }}
          placeholder={t("conversation.challengeResponsePlaceholder")}
          className="mt-4 min-h-32 w-full rounded-xl border border-border bg-background p-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-primary"
        />
        <p id="challenge-response-requirement" className="mt-2 text-sm text-muted-foreground">
          {t("conversation.challengeResponseRequirement")}
        </p>
      </section>

      <SpeechRecordCompare
        defaultOpen={false}
        compact
        target={unit.speakingChallenge.scenario}
        modelText={unit.speakingChallenge.usefulFrames.join(" ")}
        title={t("conversation.challengeSpeakingStudio")}
        description={t("conversation.challengeSpeakingHelp")}
        maxDurationSeconds={120}
      />

      {/* Task Checklist */}
      <section
        className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-wp-xs"
        aria-labelledby="tasks-title"
      >
        <div className="flex items-center gap-2">
          <CheckSquare className="size-5 text-primary" aria-hidden />
          <h2 id="tasks-title" className="wp-type-stage-title text-base font-black text-foreground">
            {t("conversation.taskChecklist")}
          </h2>
        </div>

        <div className="mt-4" lang="en" dir="ltr">
          <TaskChecklist
            items={unit.speakingChallenge.tasks}
            checked={completedTasks}
            onToggle={toggleTask}
          />
        </div>
      </section>

      {/* Useful Frames Quick Reference */}
      <section
        className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-wp-xs"
        aria-labelledby="useful-frames-title"
      >
        <div className="flex items-center gap-2 text-primary font-black text-base uppercase tracking-wide">
          <Sparkles className="size-4.5" aria-hidden />
          <h2 id="useful-frames-title">{t("conversation.usefulFrames")}</h2>
        </div>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {unit.speakingChallenge.usefulFrames.map((frame, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-primary/20 bg-secondary p-3 text-sm sm:text-base font-semibold text-foreground italic"
            >
              "{frame}"
            </div>
          ))}
        </div>
      </section>

      {/* Research Basis Citations */}
      {unit.researchBasis.length > 0 && (
        <section
          className="rounded-2xl border border-border/70 bg-muted/20 p-5 text-sm text-muted-foreground"
          aria-labelledby="research-basis-title"
        >
          <h3
            id="research-basis-title"
            className="font-bold uppercase tracking-wider text-foreground mb-2"
          >
            {t("conversation.researchBasis")}:
          </h3>
          <ul className="flex flex-col gap-1.5">
            {unit.researchBasis.map((citation, idx) => (
              <li key={idx} className="flex items-center gap-2">
                <span>• {citation.source}</span>
                {citation.url && citation.url !== "#" && (
                  <a
                    href={citation.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <span>{t("conversation.readSource")}</span>
                    <ExternalLink className="size-3" aria-hidden />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Celebration Banner if finished */}
      {(justCompleted || isMastered) && (
        <div className="rounded-3xl border-2 border-accent/50 bg-feedback-success-surface p-6 text-center shadow-wp-md animate-in zoom-in-95">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-wp-sm">
            <CheckCircle2 className="size-8" aria-hidden />
          </div>
          <h3 className="mt-3 text-xl font-black text-foreground">
            {t("conversation.unitComplete")}
          </h3>
          <p className="mt-1 text-base font-medium text-muted-foreground">
            {t("conversation.completionMessage", { number: unit.unitNumber })}
          </p>
        </div>
      )}

      {/* Stage Navigation Footer */}
      <CourseActionFooter>
        <button
          type="button"
          onClick={onPrev}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-border bg-card px-6 py-3 font-bold text-foreground hover:bg-muted motion-safe:active:scale-[0.99] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeft className="size-5 rtl:rotate-180" aria-hidden />
          <span>{t("conversation.previous")}</span>
        </button>

        {!isMastered && !justCompleted ? (
          <button
            type="button"
            onClick={handleFinishUnit}
            disabled={!canFinish}
            aria-describedby="challenge-completion-requirements"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-primary px-8 py-3 font-black text-primary-foreground shadow-wp-md motion-safe:active:scale-[0.99] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCircle2 className="size-5" aria-hidden />
            <span>{t("conversation.completeUnit")}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onExit}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-primary px-8 py-3 font-black text-primary-foreground shadow-wp-md motion-safe:active:scale-[0.99] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span>{t("conversation.backToUnits")}</span>
          </button>
        )}
      </CourseActionFooter>
      {!isMastered && !justCompleted && (
        <p
          id="challenge-completion-requirements"
          className="text-center text-base font-semibold text-muted-foreground"
          aria-live="polite"
        >
          {canFinish ? t("conversation.requirementsMet") : t("conversation.requirementsPending")}
        </p>
      )}
    </div>
  );
}
