import { useLexicon } from "./useLexicon";
import { BookOpen, Layers, Sparkles, Volume2, Zap } from "lucide-react";
import type { VocabularyItem } from "../data/lessons";
// Type-only: details arrive through the shared per-word shard loader.
import type { LexiconEntry } from "../data/lexiconDictionary";
import { useAudio } from "./useAudio";
import { useI18n } from "../context/I18nContext";
import { getAuthoredWord } from "../exercises/content/authoredLessonContent";
import recordedExamples from "../data/recordedReferenceExamples.json";

const referenceExamples: Readonly<
  Record<string, Readonly<Record<string, { en: string; ar: string }>>>
> = recordedExamples;

export function WordDetailsContent({
  word,
  unitId,
  bilingual = true,
  className = "",
}: {
  word: VocabularyItem;
  unitId?: string;
  bilingual?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const { speak } = useAudio();
  const { lexicon, lexiconFailed, retryLexicon } = useLexicon([word.id]);
  const authored = getAuthoredWord(word.id, unitId ?? word.topic);
  const recordedExample = unitId ? referenceExamples[unitId]?.[word.id] : undefined;
  const immediateExample = authored?.sentence.full ?? word.exampleUsage ?? recordedExample?.en;

  const loaded = lexicon
    ? { mod: lexicon, base: lexicon.getLexiconEntry(word.id, word.label, unitId) }
    : null;

  if (!loaded) {
    return (
      <div
        className={`flex-1 min-h-0 p-4 sm:p-5 overflow-y-auto overscroll-contain touch-pan-y flex flex-col gap-4 ${className}`}
      >
        <section
          aria-label={t("wordDetails.meaning")}
          className="rounded-2xl border border-border bg-muted/30 p-4"
        >
          <h3 className="font-sans text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {t("wordDetails.meaning")}
          </h3>
          <p
            className="mt-2 font-sans text-base leading-relaxed text-foreground"
            lang="en"
            dir="ltr"
          >
            {word.description}
          </p>
        </section>

        {immediateExample && (
          <section
            aria-label={t("wordDetails.usageContexts", { count: 1 })}
            className="flex flex-col gap-2.5"
          >
            <h3 className="font-sans text-xs font-bold uppercase tracking-wide text-foreground">
              {t("wordDetails.usageContexts", { count: 1 })}
            </h3>
            <div className="rounded-2xl border border-border bg-muted/30 p-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => speak(immediateExample)}
                aria-label={t("exercise.listenSentence")}
                className="self-start min-h-[44px] min-w-[44px] px-2 flex items-center gap-2 text-foreground font-semibold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Volume2 className="size-4" aria-hidden />
                {t("wordDetails.play")}
              </button>
              <p lang="en" dir="ltr" className="text-base leading-relaxed text-foreground">
                {immediateExample}
              </p>
            </div>
          </section>
        )}

        {lexiconFailed ? (
          <div
            role="alert"
            className="rounded-2xl border border-border bg-muted/30 p-4 flex flex-col gap-2"
          >
            <p className="font-sans text-sm font-bold text-foreground">
              {t("vocabularyPreload.loadErrorTitle")}
            </p>
            <p className="font-sans text-sm text-muted-foreground">
              {t("vocabularyPreload.loadErrorDesc")}
            </p>
            <button
              type="button"
              onClick={retryLexicon}
              className="mt-1 self-start min-h-[44px] px-4 rounded-xl bg-primary text-primary-foreground font-sans font-bold text-sm focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {t("action.tryAgain")}
            </button>
          </div>
        ) : (
          <div
            role="status"
            className="flex flex-col gap-3"
            aria-label={t("vocabularyPreload.loading")}
          >
            <p className="font-sans text-sm text-muted-foreground">
              {t("vocabularyPreload.loading")}
            </p>
            <div
              className="rounded-2xl border border-border bg-muted/30 p-4 motion-safe:animate-pulse"
              aria-hidden="true"
            >
              <div className="h-4 w-2/3 rounded bg-muted" />
              <div className="mt-2 h-4 w-full rounded bg-muted" />
              <div className="mt-2 h-4 w-5/6 rounded bg-muted" />
            </div>
          </div>
        )}
      </div>
    );
  }

  const baseEntry: LexiconEntry = loaded.base;
  const resolvedArabic = authored?.arabic ?? word.arabicTranslation ?? baseEntry.arabic;
  const resolvedExample = authored?.sentence.full ?? word.exampleUsage ?? baseEntry.exampleSentence;

  const sentences = resolvedExample
    ? [
        {
          context: "Example",
          en: resolvedExample,
          ar: baseEntry.sentences.find((sentence) => sentence.en === resolvedExample)?.ar ?? "",
        },
      ]
    : word.arabicTranslation !== undefined
      ? []
      : baseEntry.sentences;
  const entry = {
    ...baseEntry,
    collocations: loaded.mod.getReviewedCollocations(baseEntry),
    arabic: resolvedArabic,
    sentences:
      recordedExample && !sentences.some((sentence) => sentence.en === recordedExample.en)
        ? [...sentences, { context: "", ...recordedExample }]
        : sentences,
    exampleSentence: resolvedExample,
  };
  return (
    <div
      className={`flex-1 min-h-0 p-4 sm:p-5 overflow-y-auto overscroll-contain touch-pan-y flex flex-col gap-4 ${className}`}
    >
      <section
        aria-label={t("wordDetails.meaning")}
        className="rounded-2xl border border-border bg-muted/30 p-4"
      >
        <h3 className="font-sans text-xs font-bold uppercase tracking-wide text-muted-foreground">
          {t("wordDetails.meaning")}
        </h3>
        <p className="mt-2 font-sans text-base leading-relaxed text-foreground" lang="en" dir="ltr">
          {word.description}
        </p>
      </section>

      {/* IPA Phonetic Transcription */}
      {baseEntry.phonetic && (
        <div className="flex flex-col gap-1">
          <p
            className="font-sans text-xl font-semibold tracking-wide text-primary"
            lang="en"
            dir="ltr"
            aria-label={t("wordDetails.phonetic")}
          >
            {baseEntry.phonetic}
          </p>
          {baseEntry.pronunciationTip && (
            <p className="font-sans text-xs text-muted-foreground leading-relaxed">
              {baseEntry.pronunciationTip}
            </p>
          )}
        </div>
      )}

      {/* Arabic Translation Card. The part of speech is worth showing on
      its own, so the card stays when the gloss is missing and only
      the Arabic line drops out — see `hasArabicGloss`. */}
      <div className="bg-secondary border border-primary/20 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
        {bilingual && loaded.mod.hasArabicGloss(entry) ? (
          <p
            className="font-arabic font-bold text-foreground text-lg sm:text-xl"
            dir="rtl"
            lang="ar"
          >
            {entry.arabic}
          </p>
        ) : bilingual ? (
          <p className="font-sans text-sm text-muted-foreground italic">
            {t("wordDetails.translationNotAvailable")}
          </p>
        ) : null}
        <div className="flex items-center gap-1.5 shrink-0">
          {baseEntry.register && baseEntry.register !== "general" && (
            <span className="text-[10px] sm:text-xs font-sans font-bold px-2.5 py-0.5 bg-secondary text-foreground rounded-full uppercase tracking-wider border border-border">
              {baseEntry.register}
            </span>
          )}
          <span className="text-xs font-sans font-bold px-3 py-1 bg-secondary text-primary rounded-full uppercase tracking-wider border border-primary/20">
            {entry.partOfSpeech}
          </span>
        </div>
      </div>

      {entry.sentences && entry.sentences.length > 0 && (
        <section
          className="flex flex-col gap-2.5"
          aria-label={t("wordDetails.usageContexts", { count: entry.sentences.length })}
        >
          <h3 className="font-sans text-xs font-bold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
            <BookOpen className="size-3.5 text-primary" aria-hidden="true" />
            <span>{t("wordDetails.usageContexts", { count: entry.sentences.length })}</span>
          </h3>
          <div className="flex flex-col gap-3">
            {entry.sentences.map((sentence, idx) => (
              <div
                key={idx}
                className="bg-muted/40 border border-border rounded-2xl p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-sans font-bold text-primary uppercase tracking-wide">
                    {sentence.context || t("wordDetails.contextNum", { num: idx + 1 })}
                  </span>
                  <button
                    type="button"
                    onClick={() => speak(sentence.en)}
                    aria-label={t("wordDetails.listenExample", { number: idx + 1 })}
                    className="flex items-center gap-1 text-xs font-sans font-bold text-primary hover:underline min-h-[44px] px-2"
                  >
                    <Volume2 className="size-3.5" aria-hidden="true" />
                    <span>{t("wordDetails.play")}</span>
                  </button>
                </div>
                <p
                  className="font-sans text-foreground text-sm sm:text-base leading-relaxed"
                  lang="en"
                  dir="ltr"
                >
                  &ldquo;{sentence.en}&rdquo;
                </p>
                {bilingual && sentence.ar && (
                  <p
                    className="font-arabic text-muted-foreground text-xs sm:text-sm"
                    dir="rtl"
                    lang="ar"
                  >
                    {sentence.ar}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Authentic Collocations (Up to 6) */}
      {entry.collocations && entry.collocations.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <span className="font-sans text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="size-3.5 text-primary" />
            <span>{t("wordDetails.collocations", { count: entry.collocations.length })}</span>
          </span>
          <div className="flex flex-wrap gap-2">
            {entry.collocations.map((col, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => speak(col)}
                aria-label={`Listen to collocation: ${col}`}
                className="flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-xl bg-secondary hover:bg-secondary text-foreground text-xs sm:text-sm font-sans font-semibold border border-border hover:border-primary/40 motion-safe:active:scale-95 transition-all cursor-pointer"
              >
                <span>{col}</span>
                <Volume2 className="size-3.5 text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Related Phrasal Verbs (Up to 3) */}
      {entry.phrasalVerbs && entry.phrasalVerbs.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <span className="font-sans text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Zap className="size-3.5 text-primary" />
            <span>{t("wordDetails.phrasalVerbs", { count: entry.phrasalVerbs.length })}</span>
          </span>
          <div className="grid grid-cols-1 gap-2.5">
            {entry.phrasalVerbs.map((pv, idx) => (
              <div
                key={idx}
                className="bg-muted/30 border border-border/80 rounded-2xl p-3.5 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => speak(pv.phrase)}
                    aria-label={`Pronounce phrasal verb: ${pv.phrase}`}
                    className="flex items-center gap-1.5 text-primary font-sans font-bold text-sm hover:underline min-h-[44px] px-1"
                  >
                    <span>{pv.phrase}</span>
                    <Volume2 className="size-3.5" />
                  </button>
                  {bilingual && (
                    <span
                      className="font-arabic text-xs font-bold text-foreground bg-background/80 px-2.5 py-1 rounded-lg border border-border"
                      dir="rtl"
                      lang="ar"
                    >
                      {pv.arabic}
                    </span>
                  )}
                </div>
                <p className="font-sans text-xs text-muted-foreground italic">
                  &ldquo;{pv.example}&rdquo;
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Word Family Morphology */}
      {baseEntry.wordFamily &&
        Boolean(
          baseEntry.wordFamily.noun ||
          baseEntry.wordFamily.verb ||
          baseEntry.wordFamily.adj ||
          baseEntry.wordFamily.adv
        ) && (
          <div className="flex flex-col gap-2.5">
            <span className="font-sans text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-primary" />
              <span>{t("wordDetails.wordFamily") || "Word Family"}</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {baseEntry.wordFamily.noun && (
                <div className="flex flex-col bg-muted/30 border border-border/80 rounded-xl p-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {t("wordDetails.posNoun") || "Noun"}
                  </span>
                  <button
                    type="button"
                    onClick={() => speak(baseEntry.wordFamily!.noun!)}
                    className="mt-1 flex min-h-11 items-center justify-between text-start text-xs font-bold text-foreground hover:text-primary cursor-pointer sm:text-sm"
                    aria-label={`Listen to noun: ${baseEntry.wordFamily.noun}`}
                  >
                    <span className="truncate">{baseEntry.wordFamily.noun}</span>
                    <Volume2 className="size-3 text-muted-foreground shrink-0" />
                  </button>
                </div>
              )}
              {baseEntry.wordFamily.verb && (
                <div className="flex flex-col bg-muted/30 border border-border/80 rounded-xl p-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {t("wordDetails.posVerb") || "Verb"}
                  </span>
                  <button
                    type="button"
                    onClick={() => speak(baseEntry.wordFamily!.verb!)}
                    className="mt-1 flex min-h-11 items-center justify-between text-start text-xs font-bold text-foreground hover:text-primary cursor-pointer sm:text-sm"
                    aria-label={`Listen to verb: ${baseEntry.wordFamily.verb}`}
                  >
                    <span className="truncate">{baseEntry.wordFamily.verb}</span>
                    <Volume2 className="size-3 text-muted-foreground shrink-0" />
                  </button>
                </div>
              )}
              {baseEntry.wordFamily.adj && (
                <div className="flex flex-col bg-muted/30 border border-border/80 rounded-xl p-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {t("wordDetails.posAdjective") || "Adjective"}
                  </span>
                  <button
                    type="button"
                    onClick={() => speak(baseEntry.wordFamily!.adj!)}
                    className="mt-1 flex min-h-11 items-center justify-between text-start text-xs font-bold text-foreground hover:text-primary cursor-pointer sm:text-sm"
                    aria-label={`Listen to adjective: ${baseEntry.wordFamily.adj}`}
                  >
                    <span className="truncate">{baseEntry.wordFamily.adj}</span>
                    <Volume2 className="size-3 text-muted-foreground shrink-0" />
                  </button>
                </div>
              )}
              {baseEntry.wordFamily.adv && (
                <div className="flex flex-col bg-muted/30 border border-border/80 rounded-xl p-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {t("wordDetails.posAdverb") || "Adverb"}
                  </span>
                  <button
                    type="button"
                    onClick={() => speak(baseEntry.wordFamily!.adv!)}
                    className="mt-1 flex min-h-11 items-center justify-between text-start text-xs font-bold text-foreground hover:text-primary cursor-pointer sm:text-sm"
                    aria-label={`Listen to adverb: ${baseEntry.wordFamily.adv}`}
                  >
                    <span className="truncate">{baseEntry.wordFamily.adv}</span>
                    <Volume2 className="size-3 text-muted-foreground shrink-0" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
    </div>
  );
}
