import { ArrowRight, Check } from "lucide-react";
import type { Action } from "../types";
import type { CourseUnit } from "../data/courseCatalog";
import { getUnitCurriculumDesign } from "../learning/curriculumModel";
import { useI18n } from "../context/I18nContext";
import { resolveAssetUrl } from "../../utils/assetUrl";
import { BrowsingArtwork } from "./BrowsingArtwork";
import type { BrowsingArtworkMode } from "./browsingArtworkPreference";
import { ProgressBar } from "./ProgressBar";

interface Props {
  unit: CourseUnit;
  step: number;
  familiar: number;
  mastered: number;
  due: number;
  isCurrent: boolean;
  priority: boolean;
  artworkMode: BrowsingArtworkMode;
  viewMode: "map" | "list";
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
  artworkMode,
  viewMode,
  dispatch,
}: Props) {
  const { t } = useI18n();
  const design = getUnitCurriculumDesign(unit);
  const isComplete = unit.wordIds.length > 0 && mastered === unit.wordIds.length;

  if (viewMode === "list") {
    return (
      <li className="border-b border-border py-2 last:border-b-0">
        <button
          type="button"
          data-unit-id={unit.id}
          aria-current={isCurrent ? "step" : undefined}
          onClick={() =>
            dispatch({ type: "GO", to: "lesson-entry", unitId: unit.id, returnTo: "learn" })
          }
          className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border px-3 py-3 text-start focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary ${
            isCurrent ? "border-primary bg-secondary" : "border-border bg-card hover:bg-muted/40"
          }`}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-background text-sm font-bold text-foreground">
            {isComplete ? <Check className="size-4 text-primary" aria-hidden /> : step}
          </span>
          <BrowsingArtwork
            unitId={unit.id}
            imageSrc={unit.heroImage ? resolveAssetUrl(unit.heroImage) : undefined}
            mode={artworkMode}
            eager={priority}
            className="size-12"
          />
          <span className="min-w-0 flex-1">
            <span lang="en" dir="ltr" className="block break-words font-semibold text-foreground">
              {unit.name}
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">
              {t(
                isComplete
                  ? "roadmap.mastered"
                  : isCurrent
                    ? "roadmap.current"
                    : familiar > 0
                      ? "roadmap.started"
                      : "roadmap.available"
              )}
              <span aria-hidden="true"> · </span>
              {t("learn.wordProgress", {
                familiar,
                mastered,
                due,
                total: unit.wordIds.length,
              })}
            </span>
          </span>
          <ArrowRight className="size-5 shrink-0 text-primary rtl:rotate-180" aria-hidden />
        </button>
      </li>
    );
  }

  const artworkFirst = step % 2 === 1;
  const status = t(
    isComplete
      ? "roadmap.mastered"
      : isCurrent
        ? "roadmap.current"
        : familiar > 0
          ? "roadmap.started"
          : "roadmap.available"
  );

  return (
    <li className="relative py-1">
      <button
        type="button"
        data-unit-id={unit.id}
        aria-current={isCurrent ? "step" : undefined}
        onClick={() =>
          dispatch({ type: "GO", to: "lesson-entry", unitId: unit.id, returnTo: "learn" })
        }
        className="group relative z-10 grid min-h-24 w-full grid-cols-[3rem_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1fr)] items-center gap-2 rounded-2xl text-start focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary sm:gap-4"
      >
        <span
          data-map-anchor
          aria-hidden="true"
          className={`relative z-10 col-start-1 row-start-1 flex size-12 lg:col-start-2 lg:size-14 items-center justify-center rounded-full border-[3px] text-xl font-black shadow-wp-md sm:text-2xl ${
            isComplete || isCurrent
              ? "border-primary bg-primary text-primary-foreground"
              : "border-primary bg-card text-primary"
          }`}
        >
          {isComplete ? <Check className="size-6" /> : step}
        </span>
        <span
          className={`relative z-10 row-start-1 col-start-2 flex w-full min-w-0 items-center lg:block lg:max-w-56 overflow-hidden rounded-2xl border shadow-wp-xs motion-safe:transition-[border-color,box-shadow,transform] group-hover:border-primary group-hover:shadow-wp-md motion-safe:group-active:scale-[0.98] ${
            artworkFirst
              ? "lg:col-start-1 lg:justify-self-end"
              : "lg:col-start-3 lg:justify-self-start"
          } ${isCurrent ? "border-primary bg-secondary" : "border-border bg-card"}`}
        >
          <BrowsingArtwork
            unitId={unit.id}
            imageSrc={unit.heroImage ? resolveAssetUrl(unit.heroImage) : undefined}
            mode={artworkMode}
            eager={priority}
            className="size-12 rounded-none border-e border-border min-[390px]:size-16 lg:h-24 lg:w-full lg:border-e-0 lg:border-b"
          />
          <span className="block min-w-0 flex-1 px-2.5 py-1.5 sm:px-3">
            <span className="sr-only">{t("roadmap.step", { step })}</span>
            <span
              lang="en"
              dir="ltr"
              className="block break-words text-sm font-bold leading-tight text-foreground sm:text-base"
            >
              {unit.name}
            </span>
            <span className="mt-1 block text-xs font-semibold text-primary">
              {due > 0 ? t("roadmap.review", { count: due }) : status}
            </span>
          </span>
          <span className="sr-only">
            {t("roadmap.difficulty", {
              level:
                design.reviewStatus === "authored"
                  ? design.cefr
                  : t("study.suggestedLevel", { level: design.cefr }),
            })}
            {". "}
            {t("learn.wordProgress", { familiar, mastered, due, total: unit.wordIds.length })}
          </span>
        </span>
      </button>
      {mastered > 0 && (
        <div className="relative z-10 grid grid-cols-[3rem_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1fr)] gap-2 sm:gap-4">
          <div
            className={`${artworkFirst ? "lg:col-start-1" : "lg:col-start-3"} col-start-2 mx-auto mt-1 w-full lg:max-w-56 px-2`}
          >
            <ProgressBar
              progressPercent={unit.wordIds.length ? (mastered / unit.wordIds.length) * 100 : 0}
              ariaLabel={`${unit.name} — ${t("learn.routeMastery")}`}
              labelRight={`${mastered}/${unit.wordIds.length}`}
              size="sm"
            />
          </div>
        </div>
      )}
    </li>
  );
}
