"use client";

import { useEffect } from "react";

/**
 * Tells the server a reader opened this story, once the page is really on
 * screen (not loaded ahead in the background). Once per tab: a refresh, or
 * coming back to it, isn't another view. Shows nothing, and a failure is
 * the writer's loss of one count, never the reader's problem.
 */
export function CountView({ storyId }: { storyId: string }) {
  useEffect(() => {
    const key = `antenna:viewed:${storyId}`;
    const count = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", count);
      try {
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, "1");
      } catch {
        // Storage blocked (some embeds): count it anyway.
      }
      void fetch(`/api/stories/${storyId}/view`, {
        method: "POST",
        keepalive: true,
      }).catch(() => {});
    };
    count();
    document.addEventListener("visibilitychange", count);
    return () => document.removeEventListener("visibilitychange", count);
  }, [storyId]);
  return null;
}
