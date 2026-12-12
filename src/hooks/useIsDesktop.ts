"use client";

import { useSyncExternalStore } from "react";

/** Tailwind's `md` breakpoint: where desktop layouts begin. */
const QUERY = "(min-width: 768px)";

function subscribe(onChange: () => void) {
  const list = window.matchMedia(QUERY);
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
}

/** True on desktop-width screens (Tailwind `md` and up). False on the server. */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
}
