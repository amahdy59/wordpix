import { VOICE_OPTIONS } from "./heygenRecording";
import { useI18n } from "../context/I18nContext";

export function VoicePreferenceButtons({
  value,
  onChange,
}: {
  value: "primary" | "nadine";
  onChange: (value: "primary" | "nadine") => void;
}) {
  const { t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t("settings.preferredVoice")}
      className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-1"
    >
      {VOICE_OPTIONS.map((option) => (
        <button
          key={option.id}
          type="button"
          onClick={() => onChange(option.id)}
          aria-pressed={value === option.id}
          className={`min-h-[44px] min-w-[44px] rounded-lg px-3 py-2 text-sm font-bold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary ${value === option.id ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-secondary"}`}
        >
          {t(option.labelKey)}
        </button>
      ))}
    </div>
  );
}
