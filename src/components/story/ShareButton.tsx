"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { sharedPath } from "@/lib/story/share";

const LABEL = {
  idle: "Share",
  copied: "Link copied",
  failed: "Couldn\u2019t copy the link",
  retry: "Tap to copy the link",
};

/**
 * Passes a Live story on: the phone's own share sheet, or, with a mouse (or
 * where there's no sheet), the link copied. A sheet that fails (not one
 * closed) asks for a tap to copy instead. The link is marked as shared, so
 * the writer sees what sharing brings. Counted once the share is made, not
 * when the sheet is closed without one.
 */
export function ShareButton({
  storyId,
  title,
  path,
  variant,
  interactive,
}: {
  storyId: string;
  title: string;
  /** The story's own address (`storyPath`), never the page's: a preview's
   * address isn't one to pass on. */
  path: string;
  variant: "primary" | "secondary";
  /** False while hidden, so it isn't reachable by keyboard. */
  interactive: boolean;
}) {
  const [state, setState] = useState<keyof typeof LABEL>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** The sheet failed: the next tap copies, with a tap of its own (iOS
   * only copies within one, and the failed sheet used the last). */
  const copyNext = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);

  const say = (next: keyof typeof LABEL, ms = 2000) => {
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      copyNext.current = false;
      setState("idle");
    }, ms);
  };

  const share = async () => {
    const url = new URL(sharedPath(path), window.location.origin).toString();
    const sheet =
      typeof navigator.share === "function" &&
      window.matchMedia("(pointer: coarse)").matches;
    let shared = false;
    const retrying = copyNext.current;
    copyNext.current = false;
    if (sheet && !retrying) {
      try {
        await navigator.share({ title, url });
        shared = true;
      } catch (error) {
        // Closed without sharing. Anything else: copy the link instead.
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        // It failed, and took this tap with it: copying now would be
        // refused, so the next tap copies.
        copyNext.current = true;
        say("retry", 6000);
        return;
      }
    }
    if (!shared) {
      try {
        await navigator.clipboard.writeText(url);
        say("copied");
      } catch {
        say("failed");
        return;
      }
    }
    void fetch(`/api/stories/${storyId}/share`, {
      method: "POST",
      keepalive: true,
    }).catch(() => {});
  };

  return (
    <Button
      size="page"
      variant={variant}
      className={interactive ? "pointer-events-auto" : ""}
      onClick={share}
      tabIndex={interactive ? 0 : -1}
    >
      <span aria-live="polite">{LABEL[state]}</span>
    </Button>
  );
}
