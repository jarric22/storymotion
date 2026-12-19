"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { plainText } from "@/lib/story/inline";
import { revealedAt, typerSchedule } from "@/lib/story/typer";

interface TyperState {
  /** How many characters of the text are visible. */
  revealed: number;
  /** True once the whole text is visible (or typing is off). */
  done: boolean;
  /** Show the rest at once: the reader's first tap during typing. */
  finish: () => void;
}

/**
 * Types `text` out at typer pace while `active`. A new `key` (the next beat)
 * starts again from nothing. When not active, the whole text shows. Counts
 * the words' own characters: bold and italic markers are never typed or
 * paused on (`revealed` is in plain characters, as `InlineText` reads it).
 */
export function useTyper(
  marked: string,
  key: string,
  active: boolean
): TyperState {
  const text = useMemo(() => plainText(marked), [marked]);
  const schedule = useMemo(() => typerSchedule(text), [text]);
  const [progress, setProgress] = useState({ key: "", revealed: 0 });

  const revealed = !active
    ? text.length
    : progress.key === key
      ? progress.revealed
      : 0;

  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const n = revealedAt(schedule, now - start);
      setProgress((p) =>
        p.key === key && p.revealed >= n ? p : { key, revealed: n }
      );
      if (n < schedule.length) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, key, schedule]);

  const finish = useCallback(() => {
    setProgress({ key, revealed: text.length });
  }, [key, text.length]);

  return { revealed, done: revealed >= text.length, finish };
}
