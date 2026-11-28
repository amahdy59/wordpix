import { useCallback, useEffect, useRef, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/**
 * Stack of currently open modal instances. Tracked so nested dialogs only trap
 * focus and handle Escape in the topmost dialog, and background inert/scroll
 * lock is only released when the last dialog closes.
 */
const modalStack: symbol[] = [];
let previousRootOverflow = "";

function setBackgroundInert(inert: boolean) {
  const root = document.getElementById("root");
  if (root) {
    if (inert) root.setAttribute("inert", "");
    else root.removeAttribute("inert");
  }
  if (typeof document !== "undefined") {
    if (inert) {
      previousRootOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
    } else {
      document.documentElement.style.overflow = previousRootOverflow;
    }
  }
}

function getFocusable(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) =>
      el.offsetParent !== null ||
      el === document.activeElement ||
      (typeof window !== "undefined" && window.getComputedStyle(el).position === "fixed")
  );
}

interface Options {
  isOpen: boolean;
  /** Called on Escape. Omit for dialogs that must not be dismissible. */
  onDismiss?: () => void;
  /** Explicit trigger for browsers where tapping a button does not focus it. */
  returnFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * Accessible dialog behaviour, per WAI-ARIA APG:
 * moves focus in on open, traps Tab inside, closes on Escape, marks the rest of
 * the app inert, and returns focus to the invoking element on close.
 *
 * Returns a ref to attach to the dialog container.
 */
export function useModalA11y<T extends HTMLElement = HTMLDivElement>({
  isOpen,
  onDismiss,
  returnFocusRef,
}: Options) {
  const containerRef = useRef<T | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const dismissRef = useRef(onDismiss);
  const instanceIdRef = useRef<symbol>(Symbol("modal"));

  // Keep the latest handler without re-running the effect (and thus re-stealing
  // focus) every time the parent re-renders with a new closure.
  useEffect(() => {
    dismissRef.current = onDismiss;
  }, [onDismiss]);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (modalStack[modalStack.length - 1] !== instanceIdRef.current) return;

    if (event.key === "Escape") {
      event.stopPropagation();
      event.stopImmediatePropagation();
      dismissRef.current?.();
      return;
    }

    if (event.key !== "Tab") return;
    event.stopPropagation();

    const container = containerRef.current;
    if (!container) return;

    const focusable = getFocusable(container);
    if (focusable.length === 0) {
      event.preventDefault();
      container.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (event.shiftKey && (active === first || !container.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;

    const instanceId = instanceIdRef.current;
    restoreFocusRef.current =
      returnFocusRef?.current ?? (document.activeElement as HTMLElement | null);

    const wasEmpty = modalStack.length === 0;
    modalStack.push(instanceId);
    if (wasEmpty) setBackgroundInert(true);

    // Focus after paint so the container has rendered its children.
    const frame = requestAnimationFrame(() => {
      const container = containerRef.current;
      if (!container || modalStack[modalStack.length - 1] !== instanceId) return;
      const focusable = getFocusable(container);
      (focusable[0] ?? container).focus();
    });

    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown, true);

      const wasTop = modalStack[modalStack.length - 1] === instanceId;
      const idx = modalStack.lastIndexOf(instanceId);
      if (idx !== -1) modalStack.splice(idx, 1);
      if (modalStack.length === 0) setBackgroundInert(false);

      // Restore focus to whatever opened the dialog, if it is still around.
      const toRestore = restoreFocusRef.current;
      if (wasTop && toRestore && document.contains(toRestore)) {
        toRestore.focus();
      }
    };
  }, [isOpen, handleKeyDown, returnFocusRef]);

  return containerRef;
}
