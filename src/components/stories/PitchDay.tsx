"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** A day in a few characters, "Dec 25" (with the year when it isn't this
 * one). A moment (ISO) is the day it was where the reader is; a plain day
 * ("2026-12-25") is that day everywhere. */
export function PitchDay({ at }: { at: string }) {
  const plain = at.length === 10;
  // The server doesn't know where they are: UTC until the browser says.
  const here = useSyncExternalStore(
    never,
    () => true,
    () => false
  );
  const date = new Date(at);
  return (
    <time dateTime={at} className="whitespace-nowrap">
      {date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        ...(date.getUTCFullYear() === new Date().getUTCFullYear()
          ? {}
          : { year: "numeric" }),
        ...(plain || !here ? { timeZone: "UTC" } : {}),
      })}
    </time>
  );
}
