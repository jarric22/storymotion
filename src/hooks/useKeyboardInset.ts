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
 * Open-or-not comes from heights alone (the viewport's against the page's,
 * or against the page's full height while a text field has focus, for a
 * browser that shrinks the page instead), so panning never makes the
 * keyboard seem to close. Pinch-zoomed: `null` (the viewport is
 * smaller for another reason).
 */
/** The page's height with no keyboard: remembered while nothing is being
 * typed in, so a browser that shrinks the page for the keyboard (some
 * Android browsers and in-app views) can be told apart from a short
 * window. */
let fullHeight = 0;
/** The window's width when `fullHeight` was taken: a keyboard never
 * changes it, so a new width (a rotation, an iPad window resized) means
 * the full height is new too. */
let fullWidth = 0;

/** A touch screen (a phone or tablet): an on-screen keyboard is likely. */
function touchScreen(): boolean {
  return window.matchMedia("(pointer: coarse)").matches;
}

/** A text field has focus: the keyboard may be up. */
function typingInField(): boolean {
  const el = document.activeElement;
  return (
    el instanceof HTMLTextAreaElement ||
    (el instanceof HTMLInputElement &&
      !["button", "checkbox", "radio", "range", "submit"].includes(el.type)) ||
    (el instanceof HTMLElement && el.isContentEditable)
  );
}

function inset(): number | null {
  const viewport = window.visualViewport;
  if (!viewport || viewport.scale > 1.05) return null;
  // Over the page (iOS, Android Chrome), or the page itself shrunk for it.
  const over = window.innerHeight - viewport.height >= KEYBOARD_MIN_PX;
  // Only where there's an on-screen keyboard: on a computer, a window
  // made shorter while typing isn't one.
  const shrunk =
    touchScreen() &&
    typingInField() &&
    fullHeight - viewport.height >= KEYBOARD_MIN_PX;
  if (!over && !shrunk) return null;
  const covered = window.innerHeight - viewport.height - viewport.offsetTop;
  return Math.max(0, Math.round(covered));
}

/** Viewport changes, at most once a frame (iOS sends many while
 * scrolling). */
function subscribe(onChange: () => void) {
  const viewport = window.visualViewport;
  if (!viewport) return () => {};
  // With a field already focused at the start (autofocus, focus kept
  // across a navigation), the page's height then is the best guess: the
  // keyboard doesn't open without a tap.
  const remember = () => {
    if (!typingInField() || !fullHeight || window.innerWidth !== fullWidth) {
      fullHeight = window.innerHeight;
      fullWidth = window.innerWidth;
    }
  };
  remember();
  let frame = 0;
  const update = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      remember();
      onChange();
    });
  };
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  window.addEventListener("resize", update);
  document.addEventListener("focusin", update);
  document.addEventListener("focusout", update);
  return () => {
    cancelAnimationFrame(frame);
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
    window.removeEventListener("resize", update);
    document.removeEventListener("focusin", update);
    document.removeEventListener("focusout", update);
  };
}

export function useKeyboardInset(): number | null {
  return useSyncExternalStore(subscribe, inset, () => null);
}
