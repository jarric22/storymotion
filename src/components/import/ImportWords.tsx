"use client";

import Image from "next/image";
import { inputClasses } from "@/components/editor/field";
import { Button } from "@/components/ui/Button";
import {
  ChevronLeftIcon,
  WordsAfterIcon,
  WordsBeforeIcon,
} from "@/components/ui/icons";
import { Segmented } from "@/components/ui/Segmented";
import type { ImportPhoto } from "@/lib/import/docx";
import { entryBeats, entryPhoto, type PhotoEntry } from "@/lib/import/plan";
import type { ImportBeat, ImportScene, Pairing } from "@/lib/import/scenes";
import { ImportScreen } from "./ImportScreen";

/** Where a photo's words sit in the document: before it, or after. */
const PAIRING_OPTIONS = [
  {
    value: "before" as const,
    label: "Before photo",
    icon: <WordsBeforeIcon />,
  },
  { value: "after" as const, label: "After photo", icon: <WordsAfterIcon /> },
];
/** A scene with more beats than this shows its first two, then its last. */
const SHOWN_BEATS = 4;

const pad = (n: number) => String(n).padStart(2, "0");

/** The import's progress, shown at the top while it runs. */
export type ImportProgress =
  | { kind: "importing"; done: number; total: number }
  | { kind: "failed"; message: string; storyId?: string };

/**
 * The import's third full-screen step (DESIGN-SYSTEM.md → New story →
 * Words): every scene as a card, its photo beside its words, so where each
 * scene starts and ends is plain. Before photo · After photo re-pairs them
 * live. The title, then Import.
 */
export function ImportWords({
  title,
  onTitle,
  entries,
  docPhotos,
  scenes,
  pairing,
  onPairing,
  progress,
  onBack,
  onImport,
  onOpenDraft,
  onRetry,
}: {
  title: string;
  onTitle: (title: string) => void;
  entries: PhotoEntry[];
  docPhotos: ImportPhoto[];
  scenes: ImportScene[];
  /** Null when the document had no photos (all its words are one scene). */
  pairing: Pairing | null;
  onPairing: (pairing: Pairing) => void;
  progress: ImportProgress | null;
  onBack: () => void;
  onImport: () => void;
  onOpenDraft: (storyId: string) => void;
  onRetry: () => void;
}) {
  const importing = progress?.kind === "importing";
  const beatCount = entries.reduce(
    (n, e) => n + entryBeats(e, scenes).length,
    0
  );

  return (
    <ImportScreen
      eyebrow="NEW STORY · 3 OF 3 · WORDS"
      title={title}
      back={{
        label: "Back to photos",
        icon: <ChevronLeftIcon />,
        onClick: onBack,
        disabled: importing,
      }}
      actions={
        <Button onClick={onImport} disabled={importing}>
          {importing ? "Importing…" : "Import"}
        </Button>
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-6">
          {progress?.kind === "importing" && (
            <p aria-live="polite" className="type-ui-body text-ink">
              {progress.done < progress.total
                ? `Adding photo ${progress.done + 1} of ${progress.total}…`
                : "Saving…"}
            </p>
          )}
          {progress?.kind === "failed" && (
            <div className="flex flex-col gap-3">
              <p role="alert" className="type-ui-body text-ink">
                {progress.message}
              </p>
              {progress.storyId ? (
                <Button onClick={() => onOpenDraft(progress.storyId!)}>
                  Open the draft
                </Button>
              ) : (
                <Button variant="secondary" onClick={onRetry}>
                  Back
                </Button>
              )}
            </div>
          )}

          <label className="flex flex-col gap-1.5 type-label text-ink-muted">
            Title
            <input
              className={inputClasses}
              value={title}
              maxLength={200}
              disabled={importing}
              onChange={(event) => onTitle(event.target.value)}
            />
          </label>

          {pairing && (
            <div className="sm:max-w-sm">
              <Segmented<Pairing>
                label="Words"
                value={pairing}
                options={PAIRING_OPTIONS}
                onChange={onPairing}
              />
            </div>
          )}
          <p className="type-label text-ink-muted">
            {entries.length} {entries.length === 1 ? "SCENE" : "SCENES"} ·{" "}
            {beatCount} {beatCount === 1 ? "BEAT" : "BEATS"}
          </p>

          <ol className="flex flex-col gap-3">
            {entries.map((entry, i) => (
              <SceneCard
                key={entry.key}
                number={i + 1}
                added={entry.kind === "added"}
                photo={entryPhoto(entry, docPhotos)}
                beats={entryBeats(entry, scenes)}
              />
            ))}
          </ol>
        </div>
      </div>
    </ImportScreen>
  );
}

/**
 * A scene as it will import: its photo (4:3, 128px; 160px from `sm`)
 * beside its words. Up to SHOWN_BEATS beats in full (three lines each);
 * a longer scene shows its first two and its last, with the count between,
 * so its edges show.
 */
function SceneCard({
  number,
  added,
  photo,
  beats,
}: {
  number: number;
  added: boolean;
  photo: ImportPhoto;
  beats: ImportBeat[];
}) {
  const long = beats.length > SHOWN_BEATS;
  const shown = long ? [...beats.slice(0, 2), beats[beats.length - 1]] : beats;
  const beat = (b: ImportBeat, key: number) => (
    <p
      key={key}
      className={`line-clamp-3 type-ui-small ${b.heading ? "font-semibold text-ink" : "text-ink-muted"}`}
    >
      {b.text}
    </p>
  );

  return (
    <li className="flex gap-3 rounded-sm bg-surface p-2">
      <span className="relative aspect-[4/3] w-32 shrink-0 overflow-hidden rounded-sm bg-bg-sunken sm:w-40">
        <Image
          src={photo.url}
          alt=""
          fill
          sizes="160px"
          unoptimized
          className="object-cover"
        />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-0.5">
        <p className="type-label text-ink">
          SC {pad(number)}
          <span className="text-ink-muted">
            {" "}
            ·{" "}
            {beats.length
              ? `${beats.length} ${beats.length === 1 ? "BEAT" : "BEATS"}`
              : added
                ? "NEW · PHOTO ONLY"
                : "PHOTO ONLY"}
          </span>
        </p>
        {long ? (
          <>
            {shown.slice(0, 2).map(beat)}
            <p className="type-label-small text-ink-faint">
              · · · {beats.length - 3} MORE · · ·
            </p>
            {beat(shown[2], 2)}
          </>
        ) : (
          shown.map(beat)
        )}
      </div>
    </li>
  );
}
