import { memo, useMemo } from "react";
import { createPortal } from "react-dom";
import { Keyboard, X } from "lucide-react";
import { useI18n } from "../context/I18nContext";
import { useModalA11y } from "./useModalA11y";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsModal = memo(function KeyboardShortcutsModal({
  isOpen,
  onClose,
}: Props) {
  const containerRef = useModalA11y({ isOpen, onDismiss: onClose });
  const { t } = useI18n();

  const shortcuts = useMemo(
    () => [
      { key: "1 – 4", description: t("shortcuts.optionSelect") },
      { key: "Space / R", description: t("shortcuts.replayAudio") },
      { key: "Enter", description: t("shortcuts.submitContinue") },
      { key: "Esc", description: t("shortcuts.closeCancel") },
      { key: "?", description: t("shortcuts.toggleCheatSheet") },
    ],
    [t]
  );

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
        tabIndex={-1}
        className="bg-wp-card border-t sm:border border-border rounded-t-[28px] sm:rounded-3xl p-6 w-full max-w-md max-h-[92dvh] overflow-y-auto flex flex-col gap-5 shadow-2xl outline-none pb-[calc(env(safe-area-inset-bottom)+1.5rem)] sm:pb-6 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-200"
      >
        <div
          className="sm:hidden w-10 h-1 bg-muted-foreground/30 rounded-full mx-auto -mt-2 mb-1 shrink-0"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="size-10 rounded-xl bg-secondary text-primary flex items-center justify-center"
              aria-hidden
            >
              <Keyboard className="size-5" />
            </div>
            <h2 id="shortcuts-modal-title" className="font-sans font-black text-foreground text-xl">
              {t("shortcuts.title")}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("shortcuts.closeAria")}
            className="wp-touch-target size-11 min-h-[44px] min-w-[44px] rounded-full hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </div>

        <ul className="flex flex-col gap-2.5 divide-y divide-border/40">
          {shortcuts.map(({ key, description }) => (
            <li key={key} className="flex items-center justify-between pt-2.5 first:pt-0">
              <span className="font-sans text-xs sm:text-sm text-foreground font-medium">
                {description}
              </span>
              <kbd className="px-2.5 py-1 bg-secondary text-primary font-mono text-xs font-bold rounded-lg border border-border/80 shadow-wp-xs">
                {key}
              </kbd>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="w-full bg-primary hover:bg-primary/90 rounded-xl py-3 font-sans font-bold text-primary-foreground text-sm min-h-[44px] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary transition-all shadow-sm cursor-pointer"
        >
          {t("action.gotIt")}
        </button>
      </div>
    </div>,
    document.body
  );
});
