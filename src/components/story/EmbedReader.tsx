"use client";

import { useCallback, useEffect, useRef } from "react";
import { type EmbedMessage, isEmbedFramer } from "@/lib/embed";
import type { Story } from "@/lib/story/types";
import { ScrollReader } from "./ScrollReader";
import { SlideReader } from "./SlideReader";

/**
 * The page around the embed, if it may be messaged: framed (not opened on
 * its own), and its origin (from the referrer) one of the `framers`.
 * Otherwise null, and nothing is sent.
 */
function parentOrigin(framers: string[]): string | null {
  if (window.parent === window || !document.referrer) return null;
  let origin: string;
  try {
    origin = new URL(document.referrer).origin;
  } catch {
    return null;
  }
  return isEmbedFramer(origin, framers, window.location.origin) ? origin : null;
}

/**
 * A Live story's reader inside another site's page (the embed). Tells the
 * page around it when it's ready, and, with `close` (`?close=1`: Riff's
 * full-screen layer), shows the readers' close button top left, which, like
 * Escape inside the story, asks that page to close it. Messages go only to
 * an allowed framer and carry no story data.
 */
export function EmbedReader({
  story,
  close,
  framers,
}: {
  story: Story;
  /** Show a close button that asks the page around it to close. */
  close: boolean;
  /** Who may be messaged (`embedFramers()`, read on the server). */
  framers: string[];
}) {
  const origin = useRef<string | null>(null);

  const send = useCallback((type: EmbedMessage["type"]) => {
    if (!origin.current) return;
    const message: EmbedMessage = { source: "antenna", type };
    window.parent.postMessage(message, origin.current);
  }, []);

  // Once the reader has rendered (its effects run before this one).
  useEffect(() => {
    origin.current = parentOrigin(framers);
    send("ready");
  }, [framers, send]);

  const onExit = useCallback(() => send("close"), [send]);
  const exit = close ? { onExit, exitLabel: "Close" } : {};

  return story.mode === "scroll" ? (
    <ScrollReader story={story} credit {...exit} />
  ) : (
    <SlideReader story={story} credit {...exit} />
  );
}
