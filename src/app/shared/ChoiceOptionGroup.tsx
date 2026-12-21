import { useEffect, useRef, type ReactNode } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { answerLayout } from "./answerLayout";
import { useKeyboardShortcutsActive, isTextInput } from "./devicePreferences";

export interface ChoiceOption<T extends string> {
  value: T;
  label: ReactNode;
  accessibleLabel: string;
  prefix?: ReactNode;
  secondary?: ReactNode;
}

interface Props<T extends string> {
  label: string;
  options: readonly ChoiceOption<T>[];
  value?: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  correctValue?: T;
  revealFeedback?: boolean;
  className?: string;
  /** Show 1-N keyboard shortcut badges on pointer-fine devices. Defaults to true. */
  showHotkeys?: boolean;
}

export function ChoiceOptionGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled = false,
  correctValue,
  revealFeedback = false,
  className,
  showHotkeys = true,
}: Props<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const shortcutsActive = useKeyboardShortcutsActive();
  const hotkeysVisible = showHotkeys && shortcutsActive;

  const move = (currentIndex: number, direction: -1 | 1) => {
    if (disabled) return;
    const nextIndex = (currentIndex + direction + options.length) % options.length;
    const next = options[nextIndex];
    if (!next) return;
    refs.current[nextIndex]?.focus();
  };

  // Global 1–4 keyboard shortcuts (pointer-fine devices only)
  useEffect(() => {
    if (disabled || !hotkeysVisible) return;
    const handler = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTextInput(e.target)) return;
      const overlay = document.querySelector(
        '[role="dialog"][aria-modal="true"], [role="alertdialog"], [role="menu"], [data-dropdown-panel]'
      );
      if (overlay && !overlay.contains(rootRef.current)) return;
      // Multi-question pages must never submit the same shortcut to every
      // question. In that case only the focused answer group handles it.
      if (
        document.querySelectorAll('[data-choice-active="true"]').length > 1 &&
        !rootRef.current?.contains(document.activeElement)
      )
        return;
      const numericKey = parseInt(e.key, 10);
      if (numericKey >= 1 && numericKey <= options.length) {
        const target = options[numericKey - 1];
        if (target) {
          e.preventDefault();
          onChange(target.value);
          refs.current[numericKey - 1]?.focus();
        }
      }
    };
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (fine) window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [disabled, hotkeysVisible, options, onChange]);

  return (
    <div
      ref={rootRef}
      data-choice-active={!disabled}
      className={className ?? answerLayout(options.map((option) => option.accessibleLabel))}
      role="radiogroup"
      aria-label={label}
    >
      {options.map((option, index) => {
        const selected = value === option.value;
        const correct = revealFeedback && option.value === correctValue;
        const incorrect = revealFeedback && selected && option.value !== correctValue;
        const muted = revealFeedback && !correct && !incorrect;
        const hotkeyBadge =
          hotkeysVisible && !option.prefix && index < 4 ? String(index + 1) : null;
        return (
          <button
            key={option.value}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.accessibleLabel}
            aria-disabled={disabled || undefined}
            tabIndex={selected || (!value && index === 0) ? 0 : -1}
            onClick={() => {
              if (!disabled) onChange(option.value);
            }}
            onKeyDown={(event) => {
              if (disabled) return;
              if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                event.preventDefault();
                move(
                  index,
                  event.key === "ArrowRight" && document.documentElement.dir === "rtl" ? -1 : 1
                );
              } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                event.preventDefault();
                move(
                  index,
                  event.key === "ArrowLeft" && document.documentElement.dir === "rtl" ? 1 : -1
                );
              } else if (event.key === "Home") {
                event.preventDefault();
                const first = options[0];
                if (first && !disabled) {
                  refs.current[0]?.focus();
                }
              } else if (event.key === "End") {
                event.preventDefault();
                const lastIndex = options.length - 1;
                const last = options[lastIndex];
                if (last && !disabled) {
                  refs.current[lastIndex]?.focus();
                }
              }
            }}
            className={`group relative flex min-h-[48px] min-w-0 items-center gap-2 rounded-xl border p-3 text-start text-base font-semibold motion-safe:active:scale-[0.99] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary ${disabled ? "cursor-default" : ""} ${
              correct
                ? "border-feedback-success-border bg-feedback-success-surface text-feedback-success-foreground shadow-wp-xs"
                : incorrect
                  ? "border-feedback-error-border bg-feedback-error-surface text-feedback-error-foreground shadow-wp-xs"
                  : selected
                    ? "border-primary bg-secondary text-foreground shadow-wp-sm"
                    : muted
                      ? "border-border bg-card text-muted-foreground"
                      : "border-border bg-card text-foreground hover:border-primary hover:bg-secondary"
            }`}
          >
            {(option.prefix || hotkeyBadge) && (
              <span
                className={`hidden sm:flex size-8 shrink-0 items-center justify-center rounded-xl text-sm font-bold transition-colors ${
                  correct
                    ? "bg-feedback-success/20 text-feedback-success-foreground"
                    : incorrect
                      ? "bg-feedback-error/20 text-feedback-error-foreground"
                      : selected
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted/80 text-muted-foreground group-hover:bg-secondary group-hover:text-primary"
                }`}
              >
                {option.prefix ?? hotkeyBadge}
              </span>
            )}
            <span className="min-w-0 flex-1 break-words leading-normal">
              <span className="block">{option.label}</span>
              {option.secondary && (
                <span className="mt-1 block text-sm font-normal text-muted-foreground">
                  {option.secondary}
                </span>
              )}
            </span>
            {correct && (
              <CheckCircle2
                className="size-5 shrink-0 text-feedback-success-foreground"
                aria-hidden
              />
            )}
            {incorrect && (
              <XCircle className="size-5 shrink-0 text-feedback-error-foreground" aria-hidden />
            )}
          </button>
        );
      })}
    </div>
  );
}
