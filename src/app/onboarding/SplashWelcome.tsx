import { useAudio } from "../shared/useAudio";
import type { Action } from "../types";
import { StatusBar } from "../shared/StatusBar";
import { HomeIndicator } from "../shared/HomeIndicator";
import { useProgress } from "../data/progress";
import { Sparkles, ArrowRight, BookOpen, Volume2, CheckCircle2, Globe } from "lucide-react";
import { useI18n } from "../context/I18nContext";
import welcomeStudio from "../../assets/branding/welcome-studio.webp";

interface Props {
  dispatch: React.Dispatch<Action>;
}

export function SplashWelcome({ dispatch }: Props) {
  const { t, interfaceLang, setInterfaceLang } = useI18n();
  const { setPreferences } = useProgress();
  const audio = useAudio();
  const advance = () => dispatch({ type: "ONBOARD_NEXT" });

  // Bypasses the level/goal picker for a learner who just wants in. Sets the
  // same defaults LanguageSelect would submit unchanged (A1, 10 min/day,
  // everyday English), so skipping leaves preferences in the same state as
  // clicking through without changing anything — just faster.
  const skip = () => {
    setPreferences({ englishLevel: "A1", dailyGoalMinutes: 10, goal: "everyday" });
    dispatch({ type: "GO", to: "home" });
  };

  return (
    <div className="bg-background text-foreground flex flex-col md:flex-row min-h-dvh md:min-h-[560px] relative overflow-x-hidden">
      <StatusBar />

      {/* ── Desktop Left Hero Column ────────────────────────────────────────── */}
      {/*
        An `aside`, so the marketing half of the split is a landmark and its
        eight text nodes are not loose page content. It is genuinely
        complementary: everything needed to get through onboarding lives in the
        column beside it, and this one is hidden below `md` anyway.
      */}
      <aside
        aria-label={t("onboarding.aboutWordPix")}
        className="hidden md:flex md:w-1/2 bg-card text-foreground relative overflow-hidden flex-col justify-between gap-6 border-e border-border p-8 xl:p-12"
      >
        {/* Brand Header Left */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="size-10 rounded-2xl bg-primary flex items-center justify-center shadow-md">
            <BookOpen className="size-5 text-primary-foreground" />
          </div>
          <span className="font-sans font-black text-foreground text-xl tracking-tight">
            {t("app.title")}
          </span>
        </div>

        {/* Center Feature Highlights */}
        <div className="relative z-10 flex flex-col gap-4 my-auto">
          <img
            src={welcomeStudio}
            alt=""
            width={1440}
            height={810}
            className="w-full rounded-2xl border border-border shadow-wp-sm"
          />
          <div className="inline-flex items-center gap-2 bg-secondary text-secondary-foreground px-3.5 py-1.5 rounded-full border border-border self-start text-xs font-sans font-semibold">
            <Sparkles className="size-3.5 text-primary" aria-hidden />
            <span>{t("onboarding.visualEngine")}</span>
          </div>
          <div className="flex flex-col gap-2.5 mt-2">
            {[
              t("onboarding.featureScene"),
              t("onboarding.featureDrills"),
              t("onboarding.featureReviews"),
            ].map((text, i) => (
              <div
                key={i}
                className="flex items-center gap-2.5 text-foreground text-sm font-sans font-medium"
              >
                <CheckCircle2 className="size-4 text-wp-green shrink-0" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Left */}
        <div className="relative z-10 flex items-center gap-2 text-muted-foreground text-xs font-sans font-semibold">
          <Globe className="size-4" />
          <span>{t("onboarding.startWithFoundations")}</span>
        </div>
      </aside>

      {/* ── Right Column / Mobile Layout ────────────────────────────────────── */}
      <div className="flex-1 flex flex-col justify-start md:justify-between p-6 md:p-8 xl:p-12 min-h-dvh md:min-h-0 bg-background relative z-10">
        {/* Mobile Header (Hidden on Desktop) */}
        <header className="md:hidden w-full flex items-center justify-between z-10 shrink-0">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-xl bg-primary flex items-center justify-center shadow-wp-xs">
              <BookOpen className="size-4 text-primary-foreground" />
            </div>
            <span className="font-sans font-bold text-foreground text-base tracking-tight max-[359px]:sr-only">
              {t("app.title")}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div
              className="flex items-center rounded-xl bg-muted p-0.5 border border-border"
              role="group"
              aria-label={t("onboarding.selectLanguage")}
            >
              <button
                type="button"
                onClick={() => setInterfaceLang("en")}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all min-h-[44px] ${
                  interfaceLang === "en"
                    ? "bg-card text-foreground shadow-wp-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-pressed={interfaceLang === "en"}
              >
                {t("settings.english")}
              </button>
              <button
                type="button"
                onClick={() => setInterfaceLang("ar")}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all min-h-[44px] ${
                  interfaceLang === "ar"
                    ? "bg-card text-foreground shadow-wp-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-pressed={interfaceLang === "ar"}
              >
                {t("settings.arabic")}
              </button>
            </div>
            <span className="hidden min-[360px]:inline-flex text-xs font-sans font-semibold text-muted-foreground bg-muted px-2.5 py-1 rounded-full border border-border">
              {t("onboarding.step1")}
            </span>
          </div>
        </header>

        {/* Main Content */}
        <div className="flex flex-col md:flex-1 items-center md:items-start justify-start md:justify-center w-full max-w-md mx-auto md:mx-0 py-6 text-center md:text-start gap-4 md:gap-6 z-10">
          <div className="hidden md:flex items-center justify-between w-full">
            <span className="text-xs font-sans font-bold text-secondary-foreground bg-secondary px-3 py-1 rounded-full border border-primary/30">
              {t("onboarding.welcomeWordPix")}
            </span>
            <div className="flex items-center gap-2">
              <div
                className="flex items-center rounded-xl bg-muted p-0.5 border border-border"
                role="group"
                aria-label={t("onboarding.selectLanguage")}
              >
                <button
                  type="button"
                  onClick={() => setInterfaceLang("en")}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all min-h-[44px] ${
                    interfaceLang === "en"
                      ? "bg-card text-foreground shadow-wp-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  aria-pressed={interfaceLang === "en"}
                >
                  {t("settings.english")}
                </button>
                <button
                  type="button"
                  onClick={() => setInterfaceLang("ar")}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all min-h-[44px] ${
                    interfaceLang === "ar"
                      ? "bg-card text-foreground shadow-wp-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  aria-pressed={interfaceLang === "ar"}
                >
                  {t("settings.arabic")}
                </button>
              </div>
              <span className="text-xs font-sans font-semibold text-muted-foreground">
                {t("onboarding.step1")}
              </span>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 bg-secondary px-3.5 py-1.5 rounded-full border border-primary/30 shadow-wp-xs">
            <Sparkles className="size-3.5 text-primary motion-safe:animate-pulse" />
            <span className="font-sans font-semibold text-xs text-secondary-foreground">
              {t("onboarding.visualEngine")}
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="font-sans font-black text-foreground text-3xl md:text-4xl leading-tight tracking-tight">
              {t("onboarding.masterFaster")}
            </h1>
            <p className="font-sans font-medium text-muted-foreground text-base leading-relaxed">
              {t("onboarding.connectWords")}
            </p>
          </div>

          <img
            src={welcomeStudio}
            alt=""
            width={1440}
            height={810}
            className="md:hidden w-full aspect-[2/1] object-cover object-left rounded-2xl border border-border shadow-wp-xs"
          />

          {/* The same playable example explains the product at every width. */}
          <div className="w-full min-w-0 rounded-2xl border border-border bg-card p-3 sm:p-4 flex items-center gap-2 sm:gap-4 shadow-wp-xs">
            <BookOpen
              className="hidden min-[360px]:block size-12 text-primary shrink-0"
              aria-hidden
            />
            <div className="min-w-0 flex-1">
              <p lang="en" dir="ltr" className="text-xl font-bold">
                {t("onboarding.exampleWord")}
              </p>
              <p lang="ar" dir="rtl" className="text-muted-foreground">
                {t("onboarding.exampleTranslation")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => (audio.isPlaying ? audio.stop() : audio.speak("book"))}
              aria-label={t("onboarding.playExample")}
              aria-pressed={audio.isPlaying}
              className="size-12 shrink-0 rounded-xl bg-secondary text-primary flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Volume2 className="size-5" aria-hidden />
            </button>
            {audio.isError && <p role="status">{t("onboarding.exampleAudioError")}</p>}
          </div>
        </div>

        {/* Footer CTA */}
        <footer className="w-full max-w-md mx-auto md:mx-0 pt-4 shrink-0 z-10">
          <div className="flex items-center gap-2 rounded-xl bg-card border border-border px-3.5 py-2.5 text-start mb-3 shadow-wp-xs">
            <CheckCircle2 className="size-4 text-wp-green shrink-0" aria-hidden />
            <p className="text-xs font-medium text-muted-foreground leading-relaxed">
              {t("onboarding.guestSavingNote")}
            </p>
          </div>
          <button
            type="button"
            onClick={advance}
            className="w-full bg-primary rounded-xl py-4 font-sans font-bold text-primary-foreground text-base min-h-[52px]
              focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary
              shadow-sm transition-all flex items-center justify-center gap-2"
          >
            <span>{t("action.getStarted")}</span>
            <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
          </button>
          <button
            type="button"
            onClick={skip}
            className="w-full mt-2 py-2.5 font-sans font-semibold text-muted-foreground hover:text-foreground text-sm min-h-[44px] rounded-lg transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {t("onboarding.skipSetup")}
          </button>
        </footer>

        <div className="md:hidden shrink-0">
          <HomeIndicator />
        </div>
      </div>
    </div>
  );
}
