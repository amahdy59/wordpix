import { useI18n } from "../context/I18nContext";

/** Missing editorial content is explicit and earns no assessment result. */
export function ContentUnavailable() {
  const { t } = useI18n();
  return (
    <div role="status" className="rounded-2xl border border-border bg-card p-5 text-foreground">
      <p className="font-semibold">{t("contentReview.unavailableTitle")}</p>
      <p className="mt-2">{t("contentReview.unavailableDescription")}</p>
    </div>
  );
}
