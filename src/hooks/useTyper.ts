"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
 * starts again from nothing. When not active, the whole text shows.
 */
export function useTyper(
  text: string,
  key: string,
  active: boolean
): TyperState {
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
