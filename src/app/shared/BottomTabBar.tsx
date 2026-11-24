import { memo } from "react";
import { Home, Route, Library, Dumbbell, UserCircle, ChevronUp } from "lucide-react";
import type { TabId, Action } from "../types";

import { useI18n } from "../context/I18nContext";
import { triggerHaptic } from "../../utils/haptics";

interface Props {
  activeTab: TabId;
  dispatch: React.Dispatch<Action>;
}

/** Labels come from the i18n bundle so the tab bar mirrors the sidebar exactly. */
export const TABS: { id: TabId; labelKey: string; icon: React.ElementType }[] = [
  { id: "home", labelKey: "nav.home", icon: Home },
  { id: "learn", labelKey: "nav.learn", icon: Route },
  { id: "practice", labelKey: "nav.practice", icon: Dumbbell },
  { id: "library", labelKey: "nav.library", icon: Library },
  { id: "profile", labelKey: "nav.profile", icon: UserCircle },
];

export const BottomTabBar = memo(function BottomTabBar({ activeTab }: Props) {
  const { t } = useI18n();

  return (
    <nav
      aria-label={t("nav.label")}
      className="bg-background/95 backdrop-blur-xl border-t border-border shadow-wp-xs pb-[env(safe-area-inset-bottom)] lg:hidden select-none"
    >
      <div className="wp-bottom-tabs items-stretch gap-0.5 px-1 py-1">
        {TABS.map(({ id, labelKey, icon: Icon }) => {
          const isActive = id === activeTab;
          const label = t(labelKey);
          return (
            <a
              key={id}
              href={`#/${id}`}
              aria-label={label}
              aria-current={isActive ? "page" : undefined}
              onClick={() => {
                triggerHaptic("selection");
              }}
              className={`group flex min-w-0 w-full flex-col items-center justify-center gap-0.5 rounded-xl min-h-[56px] py-1 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer motion-safe:transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <div
                className={`relative flex items-center justify-center w-12 max-w-full h-7 rounded-full motion-safe:transition-all ${
                  isActive
                    ? "bg-secondary text-primary shadow-wp-xs"
                    : "text-muted-foreground group-hover:text-foreground group-hover:bg-muted/40"
                }`}
              >
                <Icon className="size-5" aria-hidden />
              </div>
              <span
                className={`font-sans text-xs leading-tight text-center break-words max-w-full px-0.5 ${
                  isActive ? "font-bold text-primary" : "font-semibold text-muted-foreground"
                }`}
              >
                {label}
              </span>
            </a>
          );
        })}
      </div>
      <details className="wp-compact-navigation relative">
        <summary
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              const details = event.currentTarget.closest("details");
              if (details) details.open = false;
              event.currentTarget.focus();
            }
          }}
          className="flex min-h-12 cursor-pointer items-center justify-between gap-2 px-4 py-3 text-base font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-primary"
        >
          <span>{t(TABS.find((tab) => tab.id === activeTab)?.labelKey ?? "nav.home")}</span>
          <ChevronUp className="size-5 shrink-0" aria-hidden />
        </summary>
        <ul className="absolute bottom-full inset-x-0 max-h-[65dvh] overflow-y-auto rounded-t-2xl border border-border bg-card p-2 shadow-wp-md">
          {TABS.map(({ id, labelKey, icon: Icon }) => (
            <li key={id}>
              <a
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    const details = event.currentTarget.closest("details");
                    if (details) {
                      details.open = false;
                      details.querySelector("summary")?.focus();
                    }
                  }
                }}
                href={`#/${id}`}
                aria-current={activeTab === id ? "page" : undefined}
                onClick={(event) => {
                  const details = event.currentTarget.closest("details");
                  if (details) details.open = false;
                  triggerHaptic("selection");
                }}
                className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-base font-semibold text-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                <span>{t(labelKey)}</span>
              </a>
            </li>
          ))}
        </ul>
      </details>
    </nav>
  );
});
