import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Headphones,
  MessageCircle,
  Briefcase,
} from "lucide-react";
import type { Action } from "../types";
import { useI18n } from "../context/I18nContext";

/** Retains old bookmarks without presenting unsubstantiated endorsements. */
export function PartnersWelcome({ dispatch }: { dispatch: React.Dispatch<Action> }) {
  const { t } = useI18n();
  const courses = [
    ["pronunciation", Headphones],
    ["hadith", BookOpen],
    ["conversation", MessageCircle],
    ["business", Briefcase],
  ] as const;
  return (
    <section
      aria-labelledby="course-welcome-title"
      className="wp-container-content wp-layout-gutter mx-auto flex min-h-dvh flex-col justify-center gap-6 py-8 text-foreground"
    >
      <header className="space-y-3">
        <p className="text-sm font-semibold text-primary">{t("app.title")}</p>
        <h1 id="course-welcome-title" className="text-2xl font-bold sm:text-3xl">
          {t("onboarding.courseWelcomeTitle")}
        </h1>
        <p className="wp-prose text-base text-muted-foreground">
          {t("onboarding.courseWelcomeDescription")}
        </p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2">
        {courses.map(([id, Icon]) => (
          <li
            key={id}
            className="flex min-w-0 items-start gap-3 rounded-2xl border border-border bg-card p-4"
          >
            <Icon className="mt-1 size-5 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0">
              <h2 className="text-lg font-semibold">{t(`onboarding.course_${id}`)}</h2>
              <p className="mt-1 text-base text-muted-foreground">
                {t(`onboarding.course_${id}Description`)}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="wp-prose text-base text-muted-foreground">
        {t("onboarding.courseWelcomeLocal")}
      </p>
      <nav className="flex flex-wrap gap-3" aria-label={t("nav.label")}>
        <button
          type="button"
          onClick={() => dispatch({ type: "ONBOARD_BACK" })}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 py-2 focus-visible:outline-2 focus-visible:outline-primary"
        >
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
          {t("action.back")}
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: "ONBOARD_NEXT" })}
          className="inline-flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-primary"
        >
          {t("onboarding.continueToGoal")}
          <ArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden />
        </button>
      </nav>
      <button
        type="button"
        onClick={() => dispatch({ type: "GO", to: "home" })}
        className="min-h-11 rounded-xl px-4 py-2 text-base text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary"
      >
        {t("onboarding.skipSetup")}
      </button>
    </section>
  );
}
