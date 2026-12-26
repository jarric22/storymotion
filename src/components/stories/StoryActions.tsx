"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { unpublishStory } from "@/app/edit/[storyId]/actions";
import { deleteStory } from "@/app/stories/actions";
import { moveToGrowth } from "@/app/stories/growth/actions";
import { PITCHES_FULL_NOTE } from "@/lib/limits";
import { Button, buttonClasses } from "@/components/ui/Button";
import { MoreIcon } from "@/components/ui/icons";
import { RemoveButton } from "@/components/ui/RemoveButton";
import { Sheet } from "@/components/ui/Sheet";
// integration: reel (Share as video)
import { reelHref } from "@/integrations/reel";

/**
 * A story's ⋯ (DESIGN-SYSTEM.md → Your stories), a translucent chip on its
 * card: a sheet (eyebrow: Live or Draft, when it was edited) with Edit,
 * then for a Live story Copy link and Unpublish (its card opens it as
 * readers see it), for a draft Preview and Publish… (the editor's Publish
 * sheet), and Delete story.
 */
export function StoryActions({
  id,
  title,
  live,
  edited,
  readHref,
  previewable = true,
  growth = false,
}: {
  id: string;
  title: string;
  live: boolean;
  /** A draft with photos to show: Preview is offered (a draft with none
   * yet has nothing to read). */
  previewable?: boolean;
  /** When it was last edited, e.g. "2H AGO". */
  edited: string;
  readHref: string;
  /** Offer Move to Growth stories (the growth team only: `canPitch`). */
  growth?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        new URL(readHref, window.location.origin).toString()
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("The link couldn't be copied.");
    }
  };

  const toGrowth = async () => {
    setBusy(true);
    setError(null);
    const result = await moveToGrowth(id).catch(() => null);
    setBusy(false);
    if (!result?.ok) {
      setError(
        result?.reason === "limit"
          ? PITCHES_FULL_NOTE
          : "It couldn't be moved. Try again."
      );
      return;
    }
    router.push("/stories/growth");
  };

  const unpublish = async () => {
    setBusy(true);
    setError(null);
    const result = await unpublishStory(id).catch(() => null);
    setBusy(false);
    if (!result?.ok) {
      setError("It couldn't be unpublished. Try again.");
      return;
    }
    setOpen(false);
    router.refresh();
  };

  const remove = async () => {
    setDeleting(true);
    setError(null);
    const result = await deleteStory(id).catch(() => null);
    setDeleting(false);
    if (!result?.ok) {
      setError(
        result?.reason === "signed-out"
          ? "You're signed out. Sign in again, then delete it."
          : "The story couldn't be deleted. Try again."
      );
      return;
    }
    setOpen(false);
    router.refresh();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`More for ${title}`}
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-bg/70 text-ink backdrop-blur-sm hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent"
      >
        <MoreIcon />
      </button>
      {open && (
        <Sheet
          open
          onClose={() => !deleting && setOpen(false)}
          title={title}
          eyebrow={`${live ? "LIVE" : "DRAFT"} · EDITED ${edited}`}
        >
          <div className="flex flex-col gap-3">
            <Link
              href={`/edit/${id}`}
              className={`${buttonClasses("primary", "tool")} w-full`}
            >
              Edit
            </Link>
            {/* A Live story's card already opens it as readers see it. */}
            {!live && previewable && (
              <Link
                href={readHref}
                className={`${buttonClasses("secondary", "tool")} w-full`}
              >
                Preview
              </Link>
            )}
            {live ? (
              <>
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => void copy()}
                >
                  <span aria-live="polite">
                    {copied ? "Copied" : "Copy link"}
                  </span>
                </Button>
                {/* integration: reel. The story as a video for Instagram. */}
                <Link
                  href={reelHref(id)}
                  className={`${buttonClasses("secondary", "tool")} w-full`}
                >
                  Share as video
                </Link>
                <RemoveButton
                  label="Unpublish"
                  confirmLabel={busy ? "Unpublishing…" : "Unpublish this story"}
                  note="The link stops working until you publish again."
                  disabled={busy}
                  onRemove={() => void unpublish()}
                />
              </>
            ) : (
              // Publishing happens in the editor's Publish sheet (the link,
              // the checks, the save first).
              <Link
                href={`/edit/${id}?publish`}
                className={`${buttonClasses("secondary", "tool")} w-full`}
              >
                Publish…
              </Link>
            )}
            {/* A draft that's for another writer: pitched and tracked there. */}
            {growth && !live && (
              <Button
                variant="secondary"
                className="w-full"
                disabled={busy}
                onClick={() => void toGrowth()}
              >
                Move to Growth stories
              </Button>
            )}
            <RemoveButton
              label="Delete story"
              confirmLabel={deleting ? "Deleting…" : `Delete ${title}`}
              note="Its photos and words are deleted. This can't be undone."
              disabled={deleting}
              onRemove={() => void remove()}
            />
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
