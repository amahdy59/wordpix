import { memo } from "react";
import type { Action } from "../../types";
import { PrimaryButton } from "../../shared/PrimaryButton";
import { useI18n } from "../../context/I18nContext";
import { Trophy } from "lucide-react";

interface Props {
  dispatch: React.Dispatch<Action>;
}

// Echo Practice lives in its own module: it is the only screen here with real
// speech recognition, and pulling it out keeps that machinery off the others.
export { ExSpeakingEchoPractice } from "./EchoPractice";

// 8. Speaking Results
export const ExSpeakingResults = memo(function ExSpeakingResults({ dispatch }: Props) {
  const { t } = useI18n();
  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-secondary flex flex-col items-center justify-center-safe p-6 text-center">
      <div className="size-24 rounded-3xl bg-wp-green-light border border-wp-green/30 flex items-center justify-center shadow-2xl mb-4">
        <Trophy className="size-12 text-wp-green" />
      </div>
      <h1 className="font-sans font-black text-foreground text-3xl">
        {t("suites.speakingComplete")}
      </h1>
      <p className="font-sans text-muted-foreground text-sm mt-1 max-w-md">
        {t("suites.speakingCompleteDesc")}
      </p>
      <PrimaryButton
        variant="brand"
        label={t("suites.backToExercises")}
        onClick={() => dispatch({ type: "GO", to: "practice" })}
      />
    </div>
  );
});
