import { useEffect } from "react";

/**
 * While a full-screen, tap-driven view is open (the Slide reader, the
 * editor's Story view), stop the browser's overscroll gestures on the page,
 * like Chrome's pull-to-refresh, so a drag on the stage can't reload it.
 */
export function useNoOverscroll(enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    const before = root.style.overscrollBehavior;
    root.style.overscrollBehavior = "none";
    return () => {
      root.style.overscrollBehavior = before;
    };
  }, [enabled]);
}
