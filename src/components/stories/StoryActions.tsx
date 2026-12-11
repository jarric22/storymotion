"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteStory } from "@/app/stories/actions";
import { Button, buttonClasses } from "@/components/ui/Button";
import { MoreIcon } from "@/components/ui/icons";
import { RemoveButton } from "@/components/ui/RemoveButton";
import { Sheet } from "@/components/ui/Sheet";

/**
 * A story's ⋯ (DESIGN-SYSTEM.md → Your stories), a translucent chip on its
 * card: a sheet (eyebrow: Live or Draft, when it was edited) with Edit, Preview,
 * Copy link (once it's live) and Delete story, which removes the story, its
 * words and its photos after the trash-can confirm.
 */
export function StoryActions({
  id,
  title,
  live,
  edited,
  readHref,
}: {
  id: string;
  title: string;
  live: boolean;
  /** When it was last edited, e.g. "2H AGO". */
  edited: string;
  readHref: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);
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

  const remove = async () => {
    setDeleting(true);
    setError(null);
    const result = await deleteStory(id).catch(() => null);
    setDeleting(false);
    if (!result?.ok) {
      setError(
        result?.reason === "signed-out"
          ? "You're signed out. Sign in again, then delete."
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
            <Link
              href={readHref}
              className={`${buttonClasses("secondary", "tool")} w-full`}
            >
              Preview
            </Link>
            <Button
              variant="secondary"
              className="w-full"
              disabled={!live}
              onClick={() => void copy()}
            >
              <span aria-live="polite">
                {copied
                  ? "Copied"
                  : live
                    ? "Copy link"
                    : "Copy link once it's live"}
              </span>
            </Button>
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
