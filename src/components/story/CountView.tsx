"use client";

import { useEffect } from "react";
import { startVisit } from "@/lib/story/visit";

/**
 * Tells the server a reader opened this story, once the page is really on
 * screen (not loaded ahead in the background). Once per tab: a refresh, or
 * coming back to it, isn't another view. Shows nothing. The ending tells it
 * when they finish (`TheEnd`).
 *
 * `framed` (the embed, inside another site's page): the tab being visible
 * isn't enough, since the frame may sit below the fold; it also waits until
 * the frame itself is on screen.
 */
export function CountView({
  storyId,
  framed = false,
}: {
  storyId: string;
  framed?: boolean;
}) {
  useEffect(() => {
    let seen = !framed;
    let counted = false;
    const count = () => {
      if (counted || !seen || document.visibilityState !== "visible") return;
      counted = true;
      startVisit(storyId);
    };
    // The frame's own page, against the window around it.
    const observer = framed
      ? new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            seen = true;
            observer?.disconnect();
            count();
          }
        })
      : null;
    observer?.observe(document.documentElement);
    count();
    document.addEventListener("visibilitychange", count);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", count);
    };
  }, [storyId, framed]);
  return null;
}
