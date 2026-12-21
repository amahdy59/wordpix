import { useProgress } from "../data/progress";
import { useI18n } from "../context/I18nContext";
import { recentSessionSummary } from "../learning/recentSessionSummary";
import { useReviewDate } from "../shared/useReviewDate";

export function RecentLearningSummary() {
  const { progress } = useProgress();
  const { t } = useI18n();
  const now = useReviewDate();
  const summary = recentSessionSummary(progress.sessionHistory, now);
  const strong = Object.values(progress.wordMemory).filter(
    (word) => word.mastery === "strong"
  ).length;
  if (summary.sessions === 0) return null;
  return (
    <section
      aria-labelledby="recent-learning-heading"
      className="rounded-2xl border border-border bg-card p-5"
    >
      <h2 id="recent-learning-heading" className="text-lg font-bold text-foreground">
        {t("recentLearning.title")}
      </h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-3">
        {[
          { label: t("recentLearning.activeDays"), value: summary.activeDays },
          { label: t("recentLearning.sessions"), value: summary.sessions },
          { label: t("recentLearning.strong"), value: strong },
        ].map((item) => (
          <div key={item.label}>
            <dt className="text-sm text-muted-foreground">{item.label}</dt>
            <dd className="mt-1 text-2xl font-bold text-primary">{item.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-muted-foreground">{t("recentLearning.explanation")}</p>
      {summary.sessions === 0 && (
        <p className="mt-2 text-sm text-foreground">{t("recentLearning.empty")}</p>
      )}
    </section>
  );
}
