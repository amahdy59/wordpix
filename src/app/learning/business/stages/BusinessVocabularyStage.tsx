import { useState, useMemo } from "react";
import { BookOpen, Search, CheckCircle, ArrowRight } from "lucide-react";
import { useI18n } from "../../../../i18n";
import type { BusinessUnit } from "../businessTypes";
import { resolveAssetUrl } from "../../../../utils/assetUrl";
import { useAudio } from "../../../shared/useAudio";
import { useLearner } from "../../../context/LearnerContext";
import { CurriculumVocabularyTable } from "../../../shared/CurriculumVocabularyTable";
import type { VocabularyTableItem } from "../../../shared/CurriculumVocabularyTable";
import { getCurriculumAudioKey } from "../../shared/curriculumAudioManifest";
import { getBusinessReadingAudio } from "../businessReadingAudio";
import { LanguageToggle } from "../../../shared/BilingualText";

interface Props {
  unit: BusinessUnit;
  onNext: () => void;
}

export function BusinessVocabularyStage({ unit, onNext }: Props) {
  const { t } = useI18n();
  const { state: learnerState } = useLearner();
  const [selectedType, setSelectedType] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showArabic, setShowArabic] = useState(false);
  const [activeAudioText, setActiveAudioText] = useState<string | null>(null);
  const listeningEnabled = learnerState.accessibility.includeListening;
  const audio = useAudio({ lang: "en-US", rate: 0.9, preferLocal: true });

  const handleSpeakTerm = (term: string) => {
    if (!listeningEnabled || !audio.isSupported) return;
    setActiveAudioText(term);
    audio.speak(
      term,
      undefined,
      getBusinessReadingAudio(unit.id, term)?.key ?? getCurriculumAudioKey(term) ?? undefined
    );
  };

  // Extract unique types present in this unit
  const availableTypes = useMemo(() => {
    const types = new Set<string>();
    unit.languageBank.forEach((item) => types.add(item.type));
    return Array.from(types);
  }, [unit.languageBank]);

  // Filter items by type and search query
  const filteredItems = useMemo(() => {
    return unit.languageBank.filter((item) => {
      const matchesType =
        selectedType === "all" || item.type.toLowerCase() === selectedType.toLowerCase();
      const matchesSearch =
        !searchQuery.trim() ||
        item.term.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.definition.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.termAr?.includes(searchQuery.trim()) ||
        item.example.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [unit.languageBank, selectedType, searchQuery]);

  // Map BusinessVocabularyItem → unified VocabularyTableItem
  const tableItems: VocabularyTableItem[] = filteredItems.map((item) => ({
    id: item.id,
    term: item.term,
    termAr: item.termAr,
    type: item.type,
    definition: item.definition,
    example: item.example,
    imageSrc: resolveAssetUrl(item.imageSrc) || undefined,
  }));

  return (
    <div className="wp-stage-flow wp-container-content flex flex-col gap-4 py-2">
      {/* Stage Header Tag */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
          <BookOpen className="size-4" aria-hidden />
          {t("business.vocabStage.stageTag")}
        </span>
        <span className="text-sm font-semibold text-muted-foreground">
          {t("business.vocabStage.targetTermsCount", { count: unit.languageBank.length })}
        </span>
      </div>

      <LanguageToggle
        showArabic={showArabic}
        onToggle={() => setShowArabic((value) => !value)}
        showLabel={t("conversation.arabicTranslation")}
        hideLabel={t("conversation.englishOnly")}
      />

      {/* Intro & Controls Header */}
      <section
        className="border-b border-border pb-3 flex flex-col gap-3"
        aria-labelledby="vocab-stage-heading"
      >
        <div>
          <h2 id="vocab-stage-heading" className="wp-type-stage-title font-black text-foreground">
            {t("business.vocabStage.heading")}
          </h2>
        </div>

        {/* Filter bar: Search input + Category Filter Chips */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-2 border-t border-border/70">
          {/* Search box */}
          <div className="relative flex-1 max-w-sm">
            <Search
              className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
              aria-hidden
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("business.vocabularySearchPlaceholder")}
              aria-label={t("business.vocabStage.searchAria")}
              className="w-full min-h-[44px] rounded-xl border border-border bg-background ps-9 pe-4 text-sm sm:text-base font-medium text-foreground placeholder:text-muted-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary transition-all"
            />
          </div>

          {/* Type Filter Pills */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none"
            role="group"
            aria-label="Filter by word type"
          >
            <button
              type="button"
              onClick={() => setSelectedType("all")}
              aria-pressed={selectedType === "all"}
              className={`inline-flex min-h-[44px] items-center px-3.5 py-1.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all border focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                selectedType === "all"
                  ? "bg-primary text-primary-foreground border-primary shadow-wp-xs"
                  : "bg-muted/30 text-muted-foreground border-border hover:bg-muted/60 hover:text-foreground"
              }`}
            >
              {t("business.vocabStage.filterAll", { count: unit.languageBank.length })}
            </button>
            {availableTypes.map((type) => {
              const count = unit.languageBank.filter((i) => i.type === type).length;
              const isSelected = selectedType.toLowerCase() === type.toLowerCase();
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedType(type)}
                  aria-pressed={isSelected}
                  className={`inline-flex min-h-[44px] items-center px-3.5 py-1.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all border focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary shadow-wp-xs"
                      : "bg-muted/30 text-muted-foreground border-border hover:bg-muted/60 hover:text-foreground"
                  }`}
                >
                  {`${type} (${count})`}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Results count for filtered view */}
      {(searchQuery || selectedType !== "all") && (
        <p
          className="text-sm font-bold text-muted-foreground"
          aria-live="polite"
          aria-atomic="true"
        >
          {t("business.vocabStage.showingCount", {
            shown: filteredItems.length,
            total: unit.languageBank.length,
          })}
        </p>
      )}

      {showArabic && (
        <p className="text-sm text-muted-foreground">{t("business.vocabStage.glossNote")}</p>
      )}
      {/* Unified Vocabulary Table */}
      {filteredItems.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card p-12 text-center text-base font-medium text-muted-foreground shadow-wp-xs">
          {t("business.vocabStage.emptyFilter")}
        </div>
      ) : (
        <CurriculumVocabularyTable
          items={tableItems}
          showArabic={showArabic}
          onPlayAudio={listeningEnabled && audio.isSupported ? handleSpeakTerm : undefined}
          activeAudioText={activeAudioText}
          isPlaying={audio.isPlaying}
          isAudioError={audio.isError}
          isAudioLoading={audio.isLoading}
        />
      )}

      {/* Completion & Next Action */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <p className="text-sm text-muted-foreground font-medium flex items-center gap-1.5">
          <CheckCircle className="size-4 text-primary" aria-hidden />
          <span>
            {t("business.vocabStage.catalogedFooter", { count: unit.languageBank.length })}
          </span>
        </p>

        <button
          type="button"
          onClick={onNext}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-primary px-8 py-3 font-bold text-primary-foreground shadow-wp-sm hover:brightness-105 motion-safe:active:scale-95 transition-all focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary w-full sm:w-auto"
        >
          <span>{t("business.vocabStage.continueToUsage")}</span>
          <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
        </button>
      </div>
    </div>
  );
}
