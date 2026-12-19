"use client";

import { useSyncExternalStore } from "react";

/**
 * How much of the bottom of the page the on-screen keyboard covers, in CSS
 * pixels (0 when it's closed, on computers, and on the server). On iPhone
 * (and Android Chrome) the keyboard slides over the page instead of
 * shrinking it, so anything pinned to the bottom ends up under it; the
 * visual viewport says how much is left above it. Pinch-zoomed, the
 * viewport is smaller for another reason: 0 then.
 */
function inset(): number {
  const viewport = window.visualViewport;
  if (!viewport || viewport.scale > 1.05) return 0;
  const covered = window.innerHeight - viewport.height - viewport.offsetTop;
  // A few pixels come and go with the browser's own bars: not a keyboard.
  return covered > 80 ? Math.round(covered) : 0;
}

function subscribe(onChange: () => void) {
  const viewport = window.visualViewport;
  if (!viewport) return () => {};
  viewport.addEventListener("resize", onChange);
  viewport.addEventListener("scroll", onChange);
  return () => {
    viewport.removeEventListener("resize", onChange);
    viewport.removeEventListener("scroll", onChange);
  };
}

export function useKeyboardInset(): number {
  return useSyncExternalStore(subscribe, inset, () => 0);
}
