import { useState } from "react";
import { inspectSavedAudio } from "../../lib/persistence/db";
import { useI18n } from "../context/I18nContext";
import { Button } from "../shared/Button";

type State =
  { status: "idle" | "checking" | "error" } | { status: "ready"; count: number; bytes: number };
export function SavedAudioStatus() {
  const { t } = useI18n();
  const [state, setState] = useState<State>({ status: "idle" });
  const check = async () => {
    setState({ status: "checking" });
    const saved = await inspectSavedAudio();
    setState(saved ? { status: "ready", ...saved } : { status: "error" });
  };
  return (
    <section
      className="space-y-3 rounded-2xl border border-border bg-card p-5"
      aria-busy={state.status === "checking"}
    >
      <h2 className="text-lg font-bold text-foreground">{t("savedAudio.title")}</h2>
      <p className="text-sm text-muted-foreground">{t("savedAudio.explanation")}</p>
      <Button variant="outline" disabled={state.status === "checking"} onClick={() => void check()}>
        {t("savedAudio.check")}
      </Button>
      <p role="status" className="text-sm text-foreground">
        {state.status === "ready"
          ? t("savedAudio.ready", {
              count: state.count,
              amount: (state.bytes / 1048576).toFixed(1),
            })
          : t(`savedAudio.${state.status}`)}
      </p>
    </section>
  );
}
