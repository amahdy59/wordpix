import { useReducedMotion } from "framer-motion";
import { useAccessibility } from "./useAccessibilityPreferences";

/** Honor both the device setting and the learner's in-app opt-out. */
export function usePrefersReducedMotion(): boolean {
  const osReduceMotion = useReducedMotion();
  const { accessibility } = useAccessibility();
  return accessibility.reduceMotion || Boolean(osReduceMotion);
}
