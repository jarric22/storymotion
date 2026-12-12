"use client";

import { useSyncExternalStore } from "react";

/** Tailwind's `lg` breakpoint: where the desktop editor's three panels fit. */
const QUERY = "(min-width: 1024px)";

function subscribe(onChange: () => void) {
  const list = window.matchMedia(QUERY);
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
}

/** True on wide screens (Tailwind `lg` and up). False on the server. */
export function useIsWide(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
}
