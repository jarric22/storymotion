"use client";

import { useEffect } from "react";
import { startVisit } from "@/lib/story/visit";

/**
 * Tells the server a reader opened this story, once the page is really on
 * screen (not loaded ahead in the background). Once per tab: a refresh, or
 * coming back to it, isn't another view. Shows nothing. The ending tells it
 * when they finish (`TheEnd`).
 */
export function CountView({ storyId }: { storyId: string }) {
  useEffect(() => {
    const count = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", count);
      startVisit(storyId);
    };
    count();
    document.addEventListener("visibilitychange", count);
    return () => document.removeEventListener("visibilitychange", count);
  }, [storyId]);
  return null;
}
