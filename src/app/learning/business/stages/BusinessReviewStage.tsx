import { useState } from "react";
import { Award, ArrowRight, RefreshCw, Calendar, CheckCircle2, AlertCircle } from "lucide-react";
import { useI18n } from "../../../../i18n";
import type { BusinessUnit } from "../businessTypes";

interface Props {
  unit: BusinessUnit;
  nextUnitId?: string;
  savedConfidence?: "not-yet" | "almost" | "ready";
  onSaveConfidence: (rating: "not-yet" | "almost" | "ready") => void;
  onCompleteUnit: () => void;
  onGoToUnit?: (unitId: string) => void;
  canComplete?: boolean;
  hasCompletedExercises?: boolean;
  hasCompletedSpeaking?: boolean;
  onJumpToExercises?: () => void;
  onJumpToSpeaking?: () => void;
}

export function BusinessReviewStage({
  unit,
  nextUnitId,
  savedConfidence,
  onSaveConfidence,
  onCompleteUnit,
  onGoToUnit,
  canComplete = true,
  hasCompletedExercises = true,
  hasCompletedSpeaking = true,
  onJumpToExercises,
  onJumpToSpeaking,
}: Props) {
  const { t } = useI18n();
  const [confidence, setConfidence] = useState<"not-yet" | "almost" | "ready" | undefined>(
    savedConfidence
  );

  const handleSelectConfidence = (rating: "not-yet" | "almost" | "ready") => {
    setConfidence(rating);
    onSaveConfidence(rating);
  };

  return (
    <div className="wp-stage-flow wp-container-content flex flex-col gap-4 py-2">
      {/* Header Tag */}
      <div className="flex items-center justify-between gap-4">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
          <Award className="size-4" aria-hidden />
          {t("business.review.stageTag")}
        </span>
        <span className="text-sm font-semibold text-muted-foreground">
          {t("business.review.retentionTag", { level: unit.level })}
        </span>
      </div>

      {/* Completion Celebration Hero OR Incomplete Readiness Card */}
      {canComplete ? (
        <section
          className="rounded-3xl border-2 border-accent/30 bg-gradient-to-br from-accent/15 via-card to-card p-6 sm:p-8 shadow-wp-sm"
          aria-labelledby="congrats-title"
        >
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-feedback-success-foreground">
            <CheckCircle2 className="size-4" aria-hidden />{" "}
            {t("business.review.lessonCompletedBadge")}
          </span>
          <h2
            id="congrats-title"
            className="wp-type-stage-title mt-2 font-black text-foreground tracking-tight"
          >
            {t("business.review.congratsTitle", { title: unit.title })}
          </h2>
          <p className="mt-2 text-base sm:text-base font-medium text-muted-foreground">
            {t("business.review.congratsBody", { count: unit.languageBank.length })}
          </p>
        </section>
      ) : (
        <section
          className="rounded-3xl border-2 border-border bg-card p-6 sm:p-8 shadow-wp-sm space-y-4"
          aria-labelledby="pending-review-title"
        >
          <div className="flex items-center gap-2 text-primary font-bold">
            <AlertCircle className="size-5" aria-hidden />
            <span className="text-sm uppercase tracking-wider">
              {t("business.review.reviewPendingTitle") || "Review this lesson"}
            </span>
          </div>
          <div>
            <h2
              id="pending-review-title"
              className="wp-type-stage-title text-xl font-black text-foreground"
            >
              {t("business.review.reviewPendingTitle") || "Review this lesson"}
            </h2>
            <p className="mt-1 text-base text-muted-foreground font-medium">
              {t("business.review.reviewPendingBody") ||
                "Complete the required activities to finish this lesson and earn mastery."}
            </p>
          </div>

          <div className="space-y-2 pt-2 border-t border-border">
            <p className="text-sm font-bold text-foreground">
              {t("business.review.remainingRequirements") || "Remaining requirements:"}
            </p>
            <div className="flex flex-col gap-2">
              {!hasCompletedExercises && onJumpToExercises && (
                <button
                  type="button"
                  onClick={onJumpToExercises}
                  className="flex min-h-11 items-center justify-between rounded-xl border border-primary/30 bg-primary/5 p-3.5 text-start font-bold text-primary hover:bg-primary/10 transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span>{t("business.review.pendingExercises") || "Complete the Practice Exercise Set"}</span>
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
                </button>
              )}
              {!hasCompletedSpeaking && onJumpToSpeaking && (
                <button
                  type="button"
                  onClick={onJumpToSpeaking}
                  className="flex min-h-11 items-center justify-between rounded-xl border border-primary/30 bg-primary/5 p-3.5 text-start font-bold text-primary hover:bg-primary/10 transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span>{t("business.review.pendingSpeaking") || "Complete the Main Speaking Task"}</span>
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Recycled Language Points */}
      {unit.review.recycledPoints.length > 0 && (
        <section
          className="rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-wp-sm"
          aria-labelledby="recycled-heading"
        >
          <div className="flex items-center gap-2 mb-3">
            <RefreshCw className="size-5 text-primary" aria-hidden />
            <h2
              id="recycled-heading"
              className="wp-type-stage-title text-lg font-black text-foreground"
            >
              {t("business.review.recycledHeading")}
            </h2>
          </div>

          <ul className="flex flex-col gap-2.5">
            {unit.review.recycledPoints.map((point, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-xl bg-muted/40 p-3 text-base sm:text-base font-semibold text-foreground"
              >
                <span className="size-2 rounded-full bg-primary mt-2 shrink-0" aria-hidden />
                <span>{point.replace(/^[•-]\s*/, "")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Spaced Repetition Confidence Rating */}
      <section
        className="rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-wp-sm"
        aria-labelledby="spaced-rep-heading"
      >
        <div className="flex items-center gap-2 mb-2">
          <Calendar className="size-5 text-primary" aria-hidden />
          <h2
            id="spaced-rep-heading"
            className="wp-type-stage-title text-lg font-black text-foreground"
          >
            {t("business.review.selfRatingHeading")}
          </h2>
        </div>
        <p className="text-base text-muted-foreground font-medium mb-4">
          {t("business.review.selfRatingPrompt")}
        </p>

        <div
          role="radiogroup"
          aria-labelledby="spaced-rep-heading"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          {(["not-yet", "almost", "ready"] as const).map((level) => {
            const isSelected = confidence === level;
            const labels = {
              "not-yet":
                t("business.review.confidenceNotYet") || "Not Yet · Needs Review",
              almost:
                t("business.review.confidenceAlmost") || "Almost · Comfortable",
              ready:
                t("business.review.confidenceReady") || "Ready · Ready to Use",
            };
            return (
              <button
                key={level}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectConfidence(level)}
                className={`p-4 rounded-2xl border text-center font-bold text-base sm:text-base transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground shadow-wp-xs"
                    : "border-border bg-muted/20 hover:border-primary/50 text-foreground"
                }`}
              >
                {labels[level]}
              </button>
            );
          })}
        </div>
      </section>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <button
          type="button"
          onClick={onCompleteUnit}
          className="w-full sm:w-auto inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-border bg-muted/30 px-6 py-3 font-bold text-foreground hover:bg-muted/60 transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span>{t("business.returnToHub")}</span>
        </button>

        {nextUnitId && onGoToUnit && (
          <button
            type="button"
            onClick={() => onGoToUnit(nextUnitId)}
            className="w-full sm:w-auto inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-primary px-8 py-3 font-bold text-primary-foreground shadow-wp-sm hover:brightness-105 motion-safe:active:scale-95 transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span>{t("business.review.proceedToNextUnit")}</span>
            <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
