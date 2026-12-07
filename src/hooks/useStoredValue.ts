"use client";

import { useCallback, useSyncExternalStore } from "react";

type Area = "local" | "session";

const EVENT = "storymotion:storage";

const storage = (area: Area) =>
  area === "local" ? window.localStorage : window.sessionStorage;

function read(area: Area, key: string): string | null {
  try {
    return storage(area).getItem(key);
  } catch {
    // Private mode or storage blocked: behave as if nothing is stored.
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/**
 * A string remembered in the browser: `local` across visits (the reader's
 * music service), `session` for this visit (ready to begin after coming
 * back from the music app). Null on the server and when unset.
 */
export function useStoredValue(
  area: Area,
  key: string
): [string | null, (value: string) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => read(area, key),
    () => null
  );
  const set = useCallback(
    (next: string) => {
      try {
        storage(area).setItem(key, next);
      } catch {
        // Not stored; the reader just won't be remembered.
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [area, key]
  );
  return [value, set];
}
