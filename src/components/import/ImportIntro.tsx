"use client";

import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ChevronLeftIcon, CloseIcon } from "@/components/ui/icons";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { getMedia } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import type { Story } from "@/lib/story/types";
import type { ImportProgress } from "./ImportWords";

/** A button on the photo: the reader's overlay buttons. */
const overlayButton =
  "flex size-11 cursor-pointer items-center justify-center rounded-sm bg-bg/50 text-ink backdrop-blur-sm transition-colors hover:bg-bg/70 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50";

/**
 * The import's first screen, once the source is read (DESIGN-SYSTEM.md →
 * New story → Intro): the wow moment. The story's cover, full screen and
 * drifting as on the reader's title page, and over it only what a writer
 * needs to choose: what came in, the title, one line on what's worth a look
 * (or that it looks ready), then **Review import** (the steps) or
 * **Straight to editor** (the guesses as they are). All ready (sharp
 * photos, a sure pairing and mode): just **Start editing**. Bottom left on
 * phones, centred on desktop.
 */
export function ImportIntro({
  story,
  counts,
  softPhotos,
  textMatch,
  modeUnsure,
  progress,
  backLabel,
  onBack,
  onReview,
  onQuickImport,
  onRetrySave,
  onRetry,
}: {
  /** The story as it would import (its cover is the background). */
  story: Story;
  /** What came in, e.g. "9 PHOTOS · 41 BEATS". */
  counts: string;
  /** Photos that may look soft (Photo Check is a step when there are). */
  softPhotos: number;
  /** Text Match is a step (the pairing isn't sure). */
  textMatch: boolean;
  /** The import isn't sure of the mode (Slide or Scroll): worth a look. */
  modeUnsure: boolean;
  progress: ImportProgress | null;
  /** Cancel import, or Back (to the receive page, for a Riff piece). */
  backLabel: string;
  onBack: () => void;
  onReview: () => void;
  onQuickImport: () => void;
  /** Send the built story's words again (after a failed save). */
  onRetrySave: () => void;
  onRetry: () => void;
}) {
  const reduced = usePrefersReducedMotion();
  const cover = getMedia(story, story.coverMediaId);
  const importing = progress?.kind === "importing";
  const drafted = progress?.kind === "failed" && !!progress.retry;

  const worth = [
    ...(softPhotos
      ? [`${softPhotos} ${softPhotos === 1 ? "photo" : "photos"} may look soft`]
      : []),
    ...(textMatch ? ["text to match"] : []),
    ...(modeUnsure ? ["mode to pick"] : []),
  ];
  const review = worth.length > 0;
  const status = importing
    ? progress.done < progress.total
      ? `Adding photo ${progress.done + 1} of ${progress.total}…`
      : "Saving…"
    : review
      ? `Worth a look: ${worth.join(" · ")}`
      : "Looks ready.";

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-bg-sunken">
      <ScenePhoto
        media={cover}
        drift={
          reduced
            ? { kind: "none" }
            : {
                kind: "time",
                durationMs: MOTION.slideDriftMinMs,
                scale: MOTION.slideDriftScale,
              }
        }
      />
      {/* Darker toward the bottom, for the words and buttons; a little at
          the top, for back. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-linear-to-t from-bg-sunken/90 via-bg-sunken/45 via-45% to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b from-bg-sunken/50 to-transparent"
      />

      <button
        type="button"
        onClick={onBack}
        disabled={importing}
        aria-label={backLabel}
        className={`absolute top-[calc(env(safe-area-inset-top)+12px)] left-3 ${overlayButton}`}
      >
        {backLabel === "Cancel import" ? <CloseIcon /> : <ChevronLeftIcon />}
      </button>

      {/* Desktop: the words sit in the middle, over an even darkening. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 hidden bg-bg-sunken/35 lg:block"
      />

      {/* Phones: bottom left. Desktop: centred. */}
      <div className="absolute inset-x-0 bottom-0 pb-[calc(env(safe-area-inset-bottom)+32px)] lg:inset-y-0 lg:flex lg:items-center lg:pb-0">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-6 lg:items-center lg:text-center">
          <div className="flex flex-col gap-2 text-shadow-beat">
            <p className="type-label text-ink-soft">{counts}</p>
            <h1 className="line-clamp-3 type-display-cover text-ink">
              {story.title || "Untitled"}
            </h1>
            <p aria-live="polite" className="type-ui-body text-ink-soft">
              {progress?.kind === "failed" ? progress.message : status}
            </p>
          </div>

          {progress?.kind === "failed" ? (
            <div className="flex flex-wrap gap-2">
              {progress.retry ? (
                <Button size="page" onClick={onRetrySave}>
                  Try again
                </Button>
              ) : (
                <Button size="page" onClick={onRetry}>
                  Back
                </Button>
              )}
            </div>
          ) : review ? (
            // Something's worth a look: Review is the primary, first;
            // straight on is the secondary, on the overlay's backing.
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                size="page"
                onClick={onReview}
                disabled={importing || drafted}
              >
                Review import
              </Button>
              <button
                type="button"
                onClick={onQuickImport}
                disabled={importing || drafted}
                className={`${buttonClasses("secondary", "page")} cursor-pointer bg-bg/50 backdrop-blur-sm`}
              >
                {importing ? "Importing…" : "Straight to editor"}
              </button>
            </div>
          ) : (
            // All ready (sharp photos, a sure pairing and mode): one choice,
            // and it imports and opens the editor.
            <Button
              size="page"
              onClick={onQuickImport}
              disabled={importing || drafted}
              className="self-start lg:self-center"
            >
              {importing ? "Importing…" : "Start editing"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
