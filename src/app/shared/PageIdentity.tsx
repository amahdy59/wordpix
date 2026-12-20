import { memo } from "react";
import { Sliders } from "lucide-react";
import type { Action } from "../types";
import { useI18n } from "../context/I18nContext";

interface Props {
  title: string;
  dispatch: React.Dispatch<Action>;
}

/** A single page heading that stays outside the shell's scrolling region. */
export const PageIdentity = memo(function PageIdentity({ title, dispatch }: Props) {
  const { t } = useI18n();

  return (
    <header className="z-40 flex min-h-[calc(3.5rem+env(safe-area-inset-top))] shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-4 pt-[env(safe-area-inset-top)] lg:min-h-0 lg:px-8 lg:py-4">
      <h1
        id="app-page-title"
        className="min-w-0 flex-1 py-1 text-balance font-sans text-lg font-bold leading-tight tracking-tight text-foreground sm:text-xl lg:py-0 lg:text-2xl [overflow-wrap:anywhere]"
      >
        {title}
      </h1>
      <button
        type="button"
        onClick={() => dispatch({ type: "GO", to: "settings" })}
        title={t("settings.title")}
        aria-label={t("settings.title")}
        className="flex size-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary lg:hidden"
      >
        <Sliders className="size-5" aria-hidden="true" />
      </button>
    </header>
  );
});
