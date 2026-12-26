"use client";

import { useEffect, useRef } from "react";
import { finishVisit } from "@/lib/story/visit";

/** The ending's first line. Coming on screen is what finishing a story
 * means: tapped, scrolled or played to. */
export function TheEnd({
  storyId,
  showing,
}: {
  storyId: string;
  /** False while Slide's ending is hidden over the story. */
  showing: boolean;
}) {
  const line = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!showing || !line.current) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        void finishVisit(storyId);
      }
    });
    observer.observe(line.current);
    return () => observer.disconnect();
  }, [storyId, showing]);
  return (
    <p ref={line} className="type-label text-ink-soft">
      The end
    </p>
  );
}
