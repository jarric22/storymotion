"use client";

import { TuningMark } from "@/components/ui/TuningMark";
import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { ColorBars } from "@/components/ui/ColorBars";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ChevronLeftIcon, CloseIcon } from "@/components/ui/icons";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { getCover } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import type { Story, TextPosition } from "@/lib/story/types";
import { Scrim } from "@/components/scene/Scrim";
import { DEFAULT_SCRIM } from "@/lib/story/scrim";
import type { ImportProgress } from "./ImportWords";

/** The words sit in the middle on every screen: the scrim follows them. */
const CENTRED: TextPosition = {
  phone: { v: "center", h: "center" },
  desktop: { v: "center", h: "center" },
};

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
 * photos, a sure pairing and mode): just **Start editing**. Centred.
 */
export function ImportIntro({
  story,
  counts,
  softPhotos,
  textMatch,
  progress,
  backLabel,
  onBack,
  onReview,
  onReviewPhotos,
  reviewLabel = "Review import",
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
  progress: ImportProgress | null;
  /** Cancel import, or Back (to the receive page, for a Riff piece). */
  backLabel: string;
  onBack: () => void;
  onReview: () => void;
  /** Photo Check, whether or not it's among the steps (the fix for too
   * many scenes is removing photos there). */
  onReviewPhotos: () => void;
  /** Its button's name: Review import, or Back to Text (Bring it all in). */
  reviewLabel?: string;
  onQuickImport: () => void;
  /** Send the built story's words again (after a failed save). */
  onRetrySave: () => void;
  onRetry: () => void;
}) {
  const reduced = usePrefersReducedMotion();
  const cover = getCover(story);
  const importing = progress?.kind === "importing";

  const worth = [
    ...(softPhotos
      ? [`${softPhotos} ${softPhotos === 1 ? "photo" : "photos"}`]
      : []),
    ...(textMatch ? ["text match"] : []),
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
      {/* The reader's title-page darkening, at its default strength,
          shaped for words in the middle; a little more at the top, for
          back. */}
      <Scrim strength={DEFAULT_SCRIM} position={CENTRED} />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b from-bg-sunken/50 to-transparent"
      />

      {/* While it imports, the colour bars appear along the top as its
          progress, lighting one by one. */}
      {importing && (
        <ColorBars
          progress={progress.total ? progress.done / progress.total : 0}
          className="absolute inset-x-0 top-0 z-10"
        />
      )}
      <button
        type="button"
        onClick={onBack}
        disabled={importing}
        aria-label={backLabel}
        className={`absolute top-[calc(env(safe-area-inset-top)+12px)] left-3 z-10 ${overlayButton}`}
      >
        {backLabel === "Cancel import" ? <CloseIcon /> : <ChevronLeftIcon />}
      </button>

      {/* Centred, on phones and desktops. */}
      <div className="absolute inset-0 flex items-center">
        <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 px-6 text-center">
          <div className="flex flex-col gap-2 text-shadow-beat">
            {/* While it imports: the mark tuning, above the words. */}
            {importing && (
              <TuningMark size="md" className="mx-auto mb-3 text-ink" />
            )}
            <p className="type-label text-ink-soft">{counts}</p>
            <h1 className="line-clamp-3 type-display-cover text-ink">
              {story.title || "New Story"}
            </h1>
            {/* A little apart from the title: it's about the import, not
                the story. */}
            <p aria-live="polite" className="mt-2 type-ui-body text-ink-soft">
              {/* Green: ready as it is. Yellow: worth a look first. None
                  while it imports, or when it failed. In the line, so it
                  stays by the first word when the line wraps. */}
              {!progress && (
                <span
                  aria-hidden
                  className={`mr-2 inline-block size-2 rounded-full align-middle ${review ? "bg-attention" : "bg-bar-green"}`}
                />
              )}
              {progress?.kind === "failed" ? progress.message : status}
            </p>
          </div>

          {progress?.kind === "failed" ? (
            <div className="flex flex-wrap justify-center gap-2">
              {progress.retry ? (
                <Button size="page" onClick={onRetrySave}>
                  Try again
                </Button>
              ) : progress.review ? (
                <Button size="page" onClick={onReviewPhotos}>
                  {reviewLabel}
                </Button>
              ) : (
                <Button size="page" onClick={onRetry}>
                  Back
                </Button>
              )}
            </div>
          ) : importing ? null : review ? (
            // Something's worth a look: Review is the primary, first;
            // straight on is the secondary, on the overlay's backing.
            <div className="flex w-full max-w-xs flex-col gap-2 sm:w-auto sm:max-w-none sm:flex-row">
              <Button size="page" onClick={onReview}>
                Review import
              </Button>
              <button
                type="button"
                onClick={onQuickImport}
                className={`${buttonClasses("secondary", "page")} cursor-pointer bg-bg/50 backdrop-blur-sm`}
              >
                Straight to editor
              </button>
            </div>
          ) : (
            // All ready (sharp photos, a sure pairing and mode): one choice,
            // and it imports and opens the editor.
            <Button size="page" onClick={onQuickImport}>
              Start editing
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
