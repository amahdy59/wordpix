import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

export interface FilterChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  label: string;
  selected: boolean;
  onToggle?: () => void;
  onClick?: () => void;
  count?: number;
  icon?: ReactNode;
  size?: "sm" | "md";
  selectionMode?: "toggle" | "single";
}

/**
 * Standardized filter chip for category, level, and status filters.
 * Supports both independent toggles and mutually exclusive radio groups.
 * Guaranteed WCAG 2.2 AAA touch target (>=44px height).
 */
export const FilterChip = forwardRef<HTMLButtonElement, FilterChipProps>(function FilterChip(
  {
    label,
    selected,
    onToggle,
    onClick,
    count,
    icon,
    size = "md",
    selectionMode = "toggle",
    disabled = false,
    type = "button",
    className = "",
    onKeyDown,
    ...rest
  },
  ref
) {
  const handleClick = () => {
    if (disabled) return;
    if (onToggle) onToggle();
    else if (onClick) onClick();
  };

  const sizeClasses =
    size === "sm"
      ? "min-h-[44px] px-3.5 py-1.5 text-xs rounded-xl gap-1.5"
      : "min-h-[44px] px-3 py-2 text-sm rounded-xl gap-2";

  return (
    <button
      ref={ref}
      type={type}
      role={selectionMode === "single" ? "radio" : undefined}
      disabled={disabled}
      aria-checked={selectionMode === "single" ? selected : undefined}
      aria-pressed={selectionMode === "toggle" ? selected : undefined}
      aria-disabled={disabled || undefined}
      tabIndex={selectionMode === "single" ? (selected ? 0 : -1) : undefined}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || selectionMode !== "single") return;
        const group = event.currentTarget.closest('[role="radiogroup"]');
        if (
          !group ||
          !["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)
        )
          return;
        const radios = Array.from(
          group.querySelectorAll<HTMLButtonElement>('button[role="radio"]:not(:disabled)')
        );
        const index = radios.indexOf(event.currentTarget);
        if (index < 0) return;
        event.preventDefault();
        const rtl = getComputedStyle(group).direction === "rtl";
        const forward =
          event.key === "ArrowDown" || event.key === (rtl ? "ArrowLeft" : "ArrowRight");
        const next =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? radios.length - 1
              : (index + (forward ? 1 : -1) + radios.length) % radios.length;
        radios[next]?.focus();
        radios[next]?.click();
      }}
      onClick={handleClick}
      className={`min-h-[44px] min-w-[44px] max-w-full font-sans inline-flex items-center justify-center select-none cursor-pointer border
        focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary
        transition-shadow duration-150 ease-out
        motion-safe:enabled:hover:scale-[1.02] motion-safe:enabled:active:scale-[0.97] motion-reduce:transition-none
        disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none
        ${sizeClasses}
        ${
          selected
            ? "bg-primary text-primary-foreground border-primary font-bold shadow-wp-xs"
            : "bg-wp-card border-border hover:border-primary/40 hover:bg-muted/40 text-foreground font-semibold"
        }
        ${className}`}
      {...rest}
    >
      {icon && (
        <span className="shrink-0 leading-none" aria-hidden="true">
          {icon}
        </span>
      )}
      <span
        style={{ color: selected ? "var(--primary-foreground)" : "var(--foreground)" }}
        className={`min-w-0 whitespace-normal leading-relaxed ${selected ? "text-primary-foreground font-bold" : "text-foreground font-semibold"}`}
      >
        {label}
      </span>
      {count !== undefined && (
        <span
          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
            selected
              ? "border border-primary-foreground/60 text-primary-foreground"
              : "bg-muted text-muted-foreground"
          }`}
          aria-hidden="true"
        >
          {count}
        </span>
      )}
    </button>
  );
});
