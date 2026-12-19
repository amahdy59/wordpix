import { ArrowRight, Check } from "lucide-react";
import type { Action } from "../types";
import type { CourseUnit } from "../data/courseCatalog";
import { getUnitCurriculumDesign } from "../learning/curriculumModel";
import { useI18n } from "../context/I18nContext";
import { resolveAssetUrl } from "../../utils/assetUrl";
import { ProgressBar } from "./ProgressBar";

interface Props {
  unit: CourseUnit;
  step: number;
  familiar: number;
  mastered: number;
  due: number;
  isCurrent: boolean;
  priority: boolean;
  dispatch: React.Dispatch<Action>;
}

export function LearningPathStep({
  unit,
  step,
  familiar,
  mastered,
  due,
  isCurrent,
  priority,
  dispatch,
}: Props) {
  const { t } = useI18n();
  const design = getUnitCurriculumDesign(unit);
  const isComplete = unit.wordIds.length > 0 && mastered === unit.wordIds.length;
  return (
    <li className="relative pb-5 ps-16 sm:ps-20">
      <span
        aria-hidden
        className={`absolute start-6 top-10 h-full w-1 ${isComplete ? "bg-primary" : "bg-border"}`}
      />
      <span
        aria-hidden
        className={`absolute start-0 top-3 flex size-12 items-center justify-center rounded-full border-2 font-bold ${isComplete || isCurrent ? "border-primary bg-primary text-primary-foreground shadow-wp-xs" : "border-border bg-card text-foreground"}`}
      >
        {isComplete ? <Check className="size-5" /> : step}
      </span>
      <button
        type="button"
        aria-current={isCurrent ? "step" : undefined}
        onClick={() =>
          dispatch({ type: "GO", to: "lesson-entry", unitId: unit.id, returnTo: "learn" })
        }
        className={`group w-full min-h-11 rounded-2xl border-2 p-4 text-start motion-safe:transition-colors hover:bg-secondary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary ${isCurrent ? "border-primary bg-secondary shadow-wp-xs" : "border-border bg-card"}`}
      >
        <span className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-primary">
          <span>{t("roadmap.step", { step })}</span>
          <span>
            {t(
              isComplete
                ? "roadmap.mastered"
                : isCurrent
                  ? "roadmap.current"
                  : familiar > 0
                    ? "roadmap.started"
                    : "roadmap.available"
            )}
          </span>
        </span>
        <span className="mt-3 flex flex-wrap items-center gap-3">
          {unit.heroImage && (
            <img
              src={resolveAssetUrl(unit.heroImage)}
              alt=""
              loading={priority ? "eager" : "lazy"}
              className="size-16 shrink-0 rounded-xl object-cover"
            />
          )}
          <span lang="en" dir="ltr" className="min-w-0 flex-1 text-lg font-bold text-foreground">
            {unit.name}
          </span>
          <ArrowRight aria-hidden className="size-5 shrink-0 text-primary rtl:rotate-180" />
        </span>
        <span lang="en" dir="ltr" className="mt-3 block text-sm text-foreground">
          {design.outcome}
        </span>
        <span className="mt-3 block text-sm text-muted-foreground">
          {t("roadmap.difficulty", {
            level:
              design.reviewStatus === "authored"
                ? design.cefr
                : t("study.suggestedLevel", { level: design.cefr }),
          })}
        </span>
        <span className="mt-2 block text-sm text-foreground">
          {t("learn.wordProgress", { familiar, mastered, due, total: unit.wordIds.length })}
        </span>
        {due > 0 && (
          <span className="mt-2 block font-semibold text-primary">
            {t("roadmap.review", { count: due })}
          </span>
        )}
      </button>
      {(mastered > 0 || isCurrent) && (
        <div className="px-4 pt-3">
          <ProgressBar
            progressPercent={unit.wordIds.length ? (mastered / unit.wordIds.length) * 100 : 0}
            ariaLabel={`${unit.name} — ${t("learn.routeMastery")}`}
            labelRight={`${mastered}/${unit.wordIds.length}`}
          />
        </div>
      )}
    </li>
  );
}
