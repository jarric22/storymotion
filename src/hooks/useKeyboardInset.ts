"use client";

import { useSyncExternalStore } from "react";

/** The visual viewport this much shorter than the page: a keyboard. */
const KEYBOARD_MIN_PX = 80;

/**
 * With the on-screen keyboard open: how much of the bottom of the page it
 * covers right now, in CSS pixels (0 when the visible part is panned to
 * the very bottom). `null` when there's no keyboard (closed, computers,
 * the server). On iPhone (and Android Chrome) the keyboard slides over the
 * page instead of shrinking it, so anything pinned to the bottom ends up
 * under it; the visual viewport says how much is left above it.
 * Open-or-not comes from the viewport's height alone, so panning never
 * makes the keyboard seem to close. Pinch-zoomed: `null` (the viewport is
 * smaller for another reason).
 */
function inset(): number | null {
  const viewport = window.visualViewport;
  if (!viewport || viewport.scale > 1.05) return null;
  if (window.innerHeight - viewport.height < KEYBOARD_MIN_PX) return null;
  const covered = window.innerHeight - viewport.height - viewport.offsetTop;
  return Math.max(0, Math.round(covered));
}

/** Viewport changes, at most once a frame (iOS sends many while
 * scrolling). */
function subscribe(onChange: () => void) {
  const viewport = window.visualViewport;
  if (!viewport) return () => {};
  let frame = 0;
  const update = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      onChange();
    });
  };
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  return () => {
    cancelAnimationFrame(frame);
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
  };
}

export function useKeyboardInset(): number | null {
  return useSyncExternalStore(subscribe, inset, () => null);
}
