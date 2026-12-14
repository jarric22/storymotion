"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { type EmbedMessage, isEmbedFramer } from "@/lib/embed";
import type { Story } from "@/lib/story/types";
import { ScrollReader } from "./ScrollReader";
import { SlideReader } from "./SlideReader";

/**
 * The page around the embed, if it may be messaged: framed (not opened on
 * its own), and its origin one of the `framers`. The origin comes from the
 * browser's list of the frame's ancestors (Chrome and Safari), else the
 * referrer (Firefox). Otherwise null, and nothing is sent.
 */
function parentOrigin(framers: string[]): string | null {
  if (window.parent === window) return null;
  let origin: string | undefined;
  try {
    // The browser's own answer first (Chrome and Safari): the referrer is
    // whoever loaded the frame, which is Antenna itself if the frame moved
    // on (the cover player to the story). The referrer for the rest.
    origin =
      window.location.ancestorOrigins?.[0] ??
      (document.referrer ? new URL(document.referrer).origin : undefined);
  } catch {
    return null;
  }
  return origin && isEmbedFramer(origin, framers, window.location.origin)
    ? origin
    : null;
}

/** Nothing to subscribe to: where the page is framed never changes. */
const noChange = () => () => {};

/**
 * A Live story's reader inside another site's page (the embed). With
 * `close` (`?close=1`: Riff's full-screen layer), it shows the readers'
 * close button top left, which, like Escape inside the story, asks the page
 * around it to close, and tells that page once it's ready (so it can hide
 * its own close). Without `close`, or when it can't reach that page, no
 * button and no messages. Messages go only to an allowed framer and carry no
 * story data.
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
  // Known only in the browser (null on the server, so no button there).
  const parent = useSyncExternalStore(
    noChange,
    () => parentOrigin(framers),
    () => null
  );

  const send = useCallback(
    (type: EmbedMessage["type"]) => {
      if (!parent) return;
      const message: EmbedMessage = { source: "antenna", type };
      window.parent.postMessage(message, parent);
    },
    [parent]
  );

  // "ready" means "I'll handle closing": sent only with a close button, and
  // once per load, after the reader has rendered (its effects run first).
  const readySent = useRef(false);
  useEffect(() => {
    if (!close || !parent || readySent.current) return;
    readySent.current = true;
    send("ready");
  }, [close, parent, send]);

  const onExit = useCallback(() => send("close"), [send]);
  // The button only when it can reach the page around it: never a dead one.
  const exit = close && parent ? { onExit, exitLabel: "Close" } : {};

  return story.mode === "scroll" ? (
    <ScrollReader story={story} credit {...exit} />
  ) : (
    <SlideReader story={story} credit {...exit} />
  );
}
