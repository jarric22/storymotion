"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { unpublishStory } from "@/app/edit/[storyId]/actions";
import { deleteStory } from "@/app/stories/actions";
import {
  moveToYours,
  sendPitchLink,
  setPitchSent,
} from "@/app/stories/growth/actions";
import { inputClasses } from "@/components/editor/field";
import { Button, buttonClasses } from "@/components/ui/Button";
import { MoreIcon } from "@/components/ui/icons";
import { RemoveButton } from "@/components/ui/RemoveButton";
import { Sheet } from "@/components/ui/Sheet";
import type { GrowthStory } from "@/lib/growth";

/** Today where they are, "2026-12-25". */
function today(): string {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/**
 * A growth story's ⋯ (DESIGN-SYSTEM.md → Growth stories): Copy pitch link
 * (which marks it sent), See the pitch page and the day it was sent, for
 * the whole team; Edit, Move to Your stories and Delete for whoever made it.
 */
export function GrowthActions({ story }: { story: GrowthStory }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const claimed = story.stage === "claimed";
  const sendable = !claimed && !story.linkOff && story.ready;

  // Safari only copies within the tap itself, so the clipboard is handed
  // the link to come.
  const copy = async () => {
    setError(null);
    setNote("Copying…");
    const link = sendPitchLink(story.id, today()).then((result) => {
      if (!result.ok) throw new Error(result.reason);
      return result.url;
    });
    try {
      if (typeof ClipboardItem === "undefined") {
        await navigator.clipboard.writeText(await link);
      } else {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/plain": link.then(
              (url) => new Blob([url], { type: "text/plain" })
            ),
          }),
        ]);
      }
      setNote("Pitch link copied");
      setTimeout(() => setNote(null), 1500);
      router.refresh();
    } catch {
      setNote(null);
      const url = await link.catch(() => null);
      setError(
        url
          ? `It couldn't be copied. The link is ${url}`
          : "The pitch link couldn't be made. Try again."
      );
    }
  };

  /** Run a change, then show the page as it is now. */
  const change = async (
    run: () => Promise<{ ok: boolean }>,
    failed: string,
    close = false
  ) => {
    setBusy(true);
    setError(null);
    const result = await run().catch(() => null);
    setBusy(false);
    if (!result?.ok) return setError(failed);
    if (close) setOpen(false);
    router.refresh();
  };
  const setSent = (day: string | null) =>
    void change(
      () => setPitchSent(story.id, day),
      "The date couldn't be saved. Try again."
    );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`More for ${story.title}`}
        className="flex size-11 items-center justify-center rounded-md text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
      >
        <MoreIcon />
      </button>
      {open && (
        <Sheet
          open
          onClose={() => !busy && setOpen(false)}
          title={story.title}
          eyebrow={`FOR ${story.needsWriter ? "NO WRITER YET" : story.writer.toUpperCase()}`}
        >
          <div className="flex flex-col gap-3 text-left">
            {story.linkOff && (
              <p className="type-ui-small text-ink-muted">
                This story is published, so its pitch link is off.
                {story.mine ? " Unpublish it to pitch it." : ""}
              </p>
            )}
            {sendable && (
              <div className="flex flex-col gap-2">
                <Button className="w-full" onClick={() => void copy()}>
                  <span aria-live="polite">{note ?? "Copy pitch link"}</span>
                </Button>
                <p className="type-ui-small text-ink-muted">
                  {story.needsWriter
                    ? `The byline says ${story.writer}. Change it to the writer's name before you send this.`
                    : story.sentOn
                      ? "Whoever has the link can read this story, share its video and make it theirs."
                      : "Copying it marks this story as sent today."}
                </p>
              </div>
            )}
            {story.linkOff && story.mine && (
              <Button
                className="w-full"
                disabled={busy}
                onClick={() =>
                  void change(
                    () => unpublishStory(story.id),
                    "It couldn't be unpublished. Try again."
                  )
                }
              >
                Unpublish
              </Button>
            )}
            {story.mine && (
              <Link
                href={`/edit/${story.id}`}
                className={`${buttonClasses("secondary", "tool")} w-full`}
              >
                Edit
              </Link>
            )}
            {sendable && (
              <Link
                href={story.pitchHref}
                className={`${buttonClasses("secondary", "tool")} w-full`}
              >
                See the pitch page
              </Link>
            )}
            {(sendable || story.sentOn) && (
              <div className="flex flex-col gap-2">
                <label
                  htmlFor={`sent-${story.id}`}
                  className="type-label text-ink-muted"
                >
                  Date sent
                </label>
                <div className="flex gap-2">
                  <input
                    // Saved as it's picked; a new saved day starts it afresh.
                    key={story.sentOn ?? ""}
                    id={`sent-${story.id}`}
                    type="date"
                    defaultValue={story.sentOn ?? ""}
                    max={today()}
                    disabled={busy}
                    onBlur={(event) => {
                      const day = event.target.value;
                      if (day && day !== story.sentOn) setSent(day);
                    }}
                    className={`${inputClasses} min-w-0 flex-1`}
                  />
                  {story.sentOn && !claimed && (
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => setSent(null)}
                    >
                      Not sent
                    </Button>
                  )}
                </div>
              </div>
            )}
            {story.mine && (
              <>
                <RemoveButton
                  label="Move to Your stories"
                  note="Its pitch link stops working, and what's tracked here goes."
                  disabled={busy}
                  onRemove={() =>
                    void change(
                      () => moveToYours(story.id),
                      "It couldn't be moved. Try again.",
                      true
                    )
                  }
                />
                <RemoveButton
                  label="Delete story"
                  confirmLabel={busy ? "Deleting…" : `Delete ${story.title}`}
                  note="Its photos and words are deleted. This can't be undone."
                  disabled={busy}
                  onRemove={() =>
                    void change(
                      () => deleteStory(story.id),
                      "The story couldn't be deleted. Try again.",
                      true
                    )
                  }
                />
              </>
            )}
            {error && (
              <p role="alert" className="type-ui-small text-ink">
                {error}
              </p>
            )}
          </div>
        </Sheet>
      )}
    </>
  );
}
