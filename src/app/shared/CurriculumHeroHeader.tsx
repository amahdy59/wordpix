import type { ReactNode } from "react";
import { useI18n } from "../context/I18nContext";
import { HelpDisclosure } from "./HelpDisclosure";

interface Metric {
  label: string;
  value: ReactNode;
}
interface Props {
  titleId: string;
  badge?: string;
  title: string;
  description?: string;
  metrics?: readonly Metric[];
  action: ReactNode;
  visual?: ReactNode;
  featureLabel?: string;
  featureTitle?: string;
  children?: ReactNode;
}

/** Compact orientation shared by all specialist curricula. */
export function CurriculumHeroHeader({
  titleId,
  badge,
  title,
  description,
  metrics = [],
  action,
  visual,
  featureLabel,
  featureTitle,
  children,
}: Props) {
  const { t } = useI18n();
  return (
    <header className="@container space-y-3 py-1">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1
              id={titleId}
              className="min-w-0 break-words text-2xl font-black text-foreground sm:text-3xl"
            >
              {title}
            </h1>
            {badge && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary border border-primary/20">
                {badge}
              </span>
            )}
          </div>
          {metrics.length > 0 && (
            <dl className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
              {metrics.map(({ label, value }) => (
                <div key={label} className="flex min-w-0 flex-col gap-0.5">
                  <dt className="break-words">{label}</dt>
                  <dd className="text-lg font-bold text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        {!visual && action && <div className="shrink-0">{action}</div>}
      </div>
      {visual && action && (
        <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-2xl border border-primary/30 bg-secondary p-3 shadow-wp-xs sm:gap-4 sm:p-4">
          <div className="size-16 shrink-0 overflow-hidden rounded-xl @min-[22rem]:size-20 sm:size-24">
            {visual}
          </div>
          <div className="flex min-w-0 flex-1 basis-32 flex-col gap-2 @min-[40rem]:flex-row @min-[40rem]:items-center @min-[40rem]:justify-between @min-[40rem]:gap-4">
            {(featureLabel || featureTitle) && (
              <div className="min-w-0 space-y-1">
                {featureLabel && (
                  <p className="text-sm font-semibold text-muted-foreground">{featureLabel}</p>
                )}
                {featureTitle && (
                  <p
                    className="break-words text-base font-bold leading-snug text-foreground sm:text-lg"
                    lang="en"
                    dir="ltr"
                  >
                    {featureTitle}
                  </p>
                )}
              </div>
            )}
            <div className="min-w-0 @min-[40rem]:shrink-0">{action}</div>
          </div>
        </div>
      )}
      {(description || children) && (
        <div className="flex flex-wrap items-center gap-3">
          {description && (
            <HelpDisclosure label={t("help.aboutCourse")}>
              <p className="text-base text-muted-foreground leading-relaxed">{description}</p>
            </HelpDisclosure>
          )}
          {children}
        </div>
      )}
    </header>
  );
}
