"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SaveResult } from "@/lib/story/draft";

export type SaveStatus =
  "saved" | "saving" | "error" | "conflict" | "signed-out";

const DEBOUNCE_MS = 1000;

/**
 * Saves `value` a second after it stops changing, and right away when the
 * page is hidden. One save at a time; changes made during a save go in the
 * next one. A conflict (saved elsewhere since) stops saving until reload.
 */
export function useAutosave<T>(
  value: T,
  initialSavedAt: string,
  save: (value: T, savedAt: string) => Promise<SaveResult>
) {
  const [status, setStatus] = useState<SaveStatus>("saved");
  const latest = useRef(value);
  const savedJson = useRef(JSON.stringify(value));
  const savedAt = useRef(initialSavedAt);
  const inFlight = useRef(false);
  const stopped = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const isDirty = () => JSON.stringify(latest.current) !== savedJson.current;

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      // Keep saving while there are changes the last save didn't include.
      while (!stopped.current && isDirty()) {
        setStatus("saving");
        const sending = latest.current;
        const sendingJson = JSON.stringify(sending);
        let result: SaveResult;
        try {
          result = await save(sending, savedAt.current);
        } catch {
          result = { ok: false, reason: "invalid" };
        }
        if (result.ok) {
          savedAt.current = result.savedAt;
          savedJson.current = sendingJson;
        } else if (
          result.reason === "conflict" ||
          result.reason === "not-found"
        ) {
          stopped.current = true;
          setStatus("conflict");
          return;
        } else if (result.reason === "signed-out") {
          // Not stopped: the edits stay unsaved (the leave-page warning stays
          // on) and the next change or Retry saves once signed in again.
          setStatus("signed-out");
          return;
        } else {
          setStatus("error");
          return;
        }
      }
      if (!stopped.current) setStatus("saved");
    } finally {
      inFlight.current = false;
    }
  }, [save]);

  useEffect(() => {
    latest.current = value;
    if (stopped.current || !isDirty()) return;
    setStatus("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), DEBOUNCE_MS);
  }, [value, flush]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    const onLeave = (event: BeforeUnloadEvent) => {
      if (isDirty() && !stopped.current) event.preventDefault();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onLeave);
      clearTimeout(timer.current);
    };
  }, [flush]);

  /** Nothing unsaved, nothing saving, saving not stopped by a conflict. */
  const isClean = useCallback(
    () => !inFlight.current && !stopped.current && !isDirty(),
    []
  );
  /** When the value was last saved (the baseline for the next save). */
  const getSavedAt = useCallback(() => savedAt.current, []);
  /**
   * Adopt a newer saved version (e.g. loaded after another window saved):
   * it becomes the baseline, so it isn't saved straight back.
   */
  const reset = useCallback((next: T, nextSavedAt: string) => {
    clearTimeout(timer.current);
    latest.current = next;
    savedJson.current = JSON.stringify(next);
    savedAt.current = nextSavedAt;
    stopped.current = false;
    setStatus("saved");
  }, []);

  return { status, retry: flush, isClean, getSavedAt, reset };
}
