"use client";

import { Button } from "@/components/ui/Button";
import { ChevronLeftIcon, CloseIcon } from "@/components/ui/icons";
import type { StoryMode } from "@/lib/story/types";
import { IMPORT_COLUMN, ImportScreen } from "./ImportScreen";
import type { ImportProgress } from "./ImportWords";

/** The way from a piece to readers, one line each. */
const PATH = [
  { name: "IMPORT", line: "Check photos and words now, or later." },
  { name: "EDIT", line: "Scenes, fonts and a song, in the editor." },
  { name: "PUBLISH", line: "Your story gets its own link." },
  { name: "SHARE", line: "Send the link, or embed the story." },
] as const;

/**
 * The import's first screen, once the source is read (DESIGN-SYSTEM.md →
 * New story → Intro): the way from here to readers (Import, Edit, Publish,
 * Share), what's worth a look before importing (only the steps this import
 * has), then Review now (the steps) or Quick import (the guesses as they
 * are, straight to the editor). Importing isn't finishing: it says so.
 */
export function ImportIntro({
  title,
  counts,
  softPhotos,
  textMatch,
  mode,
  progress,
  backLabel,
  onBack,
  onReview,
  onQuickImport,
  onRetrySave,
  onRetry,
}: {
  title: string;
  /** What came in, e.g. "7 PHOTOS · 7 BEATS". */
  counts: string;
  /** Photos that may look soft (Photo Check is a step when there are). */
  softPhotos: number;
  /** Text Match is a step (the pairing isn't sure). */
  textMatch: boolean;
  /** The mode the import guessed. */
  mode: StoryMode;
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
  const importing = progress?.kind === "importing";
  const drafted = progress?.kind === "failed" && !!progress.retry;
  const worth = [
    ...(softPhotos
      ? [
          {
            name: "PHOTO CHECK",
            line: `${softPhotos} ${softPhotos === 1 ? "photo may" : "photos may"} look soft. Drop a folder of your originals to swap in full-size ones.`,
          },
        ]
      : []),
    ...(textMatch
      ? [
          {
            name: "TEXT MATCH",
            line: "Check which words go with each photo.",
          },
        ]
      : []),
    {
      name: "CHOOSE MODE",
      line: `Slide or Scroll. We'd pick ${mode === "scroll" ? "Scroll" : "Slide"}.`,
    },
  ];

  return (
    <ImportScreen
      step={0}
      steps={[]}
      title={title}
      heading="Before you import"
      lead="Importing doesn't publish anything. Bring it in, then edit, publish and share."
      back={{
        label: backLabel,
        icon:
          backLabel === "Cancel import" ? <CloseIcon /> : <ChevronLeftIcon />,
        onClick: onBack,
        disabled: importing,
      }}
      actions={null}
      stage
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className={`${IMPORT_COLUMN} flex flex-col gap-8 py-6`}>
          {/* The way to readers: four stops, Import first (here). */}
          <ol
            aria-label="From here to readers"
            className="grid grid-cols-2 gap-4 sm:grid-cols-4"
          >
            {PATH.map(({ name, line }, i) => (
              <li key={name} className="flex flex-col gap-1.5">
                <span
                  aria-hidden
                  className={`h-0.5 w-full rounded-full ${i === 0 ? "bg-ink" : "bg-control"}`}
                />
                <span
                  className={`type-label-small ${i === 0 ? "text-ink" : "text-ink-muted"}`}
                >
                  {name}
                </span>
                <span className="type-ui-small text-ink-muted">{line}</span>
              </li>
            ))}
          </ol>

          <section
            className="flex flex-col gap-3"
            aria-labelledby="worth-a-look"
          >
            <div className="flex flex-col gap-1">
              <h2 id="worth-a-look" className="type-label text-ink-muted">
                WORTH A LOOK NOW
              </h2>
              <p className="type-label-small text-ink-faint">{counts}</p>
            </div>
            <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
              {worth.map(({ name, line }) => (
                <li key={name} className="flex flex-col gap-1 px-4 py-3">
                  <span className="type-label-small text-ink">{name}</span>
                  <span className="type-ui-body text-ink-soft">{line}</span>
                </li>
              ))}
            </ul>
          </section>

          {progress?.kind === "failed" ? (
            <div className="flex flex-wrap items-center gap-3">
              <p role="alert" className="type-ui-body text-ink">
                {progress.message}
              </p>
              {progress.retry ? (
                <Button onClick={onRetrySave}>Try again</Button>
              ) : (
                <Button variant="secondary" onClick={onRetry}>
                  Back
                </Button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button onClick={onReview} disabled={importing || drafted}>
                  Review now
                </Button>
                <Button
                  variant="secondary"
                  onClick={onQuickImport}
                  disabled={importing || drafted}
                >
                  {importing ? "Importing…" : "Quick import"}
                </Button>
              </div>
              <p aria-live="polite" className="type-ui-small text-ink-muted">
                {importing
                  ? progress.done < progress.total
                    ? `Adding photo ${progress.done + 1} of ${progress.total}…`
                    : "Saving…"
                  : "Quick import keeps our guesses. You can swap photos and change the mode in the editor."}
              </p>
            </div>
          )}
        </div>
      </div>
    </ImportScreen>
  );
}
