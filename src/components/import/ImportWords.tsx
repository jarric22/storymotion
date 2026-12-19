"use client";

import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { ChevronLeftIcon, CloseIcon } from "@/components/ui/icons";
import { Segmented } from "@/components/ui/Segmented";
import type { PlannedScene } from "@/lib/import/plan";
import type { ImportBeat, Pairing } from "@/lib/import/scenes";
import { pad } from "./ImportPhotos";
import { IMPORT_COLUMN, ImportScreen } from "./ImportScreen";
import { InlineText } from "@/components/story/InlineText";

/** Where a photo's words sit in the document: before it, or after. */
const PAIRING_OPTIONS = [
  { value: "before" as const, label: "Text before photo" },
  { value: "after" as const, label: "Text after photo" },
];
/** A scene with more beats than this shows its first two, then its last. */
const SHOWN_BEATS = 4;

/** The import's progress, shown on the intro (Start from scratch: its
 * Mode step) while it runs. */
export type ImportProgress =
  | { kind: "importing"; done: number; total: number }
  /** `retry`: the story is built and only its words' save failed; Try
   * again sends them (nothing uploads again). `review`: the fix is
   * elsewhere (too many scenes: Photo Check for an import, Text for Bring
   * it all in), and the intro's button goes there. */
  | { kind: "failed"; message: string; retry?: boolean; review?: boolean };

/**
 * The import's Text Match step (DESIGN-SYSTEM.md → New story → Text
 * Match): how the words go with the photos. Before photo · After photo
 * re-pairs them live; every scene shows as a card, its photo beside its
 * words, so where each starts and ends is plain. Nothing else to do here:
 * scenes are edited one by one in the editor.
 */
export function ImportWords({
  title,
  planned,
  pairing,
  onPairing,
  steps,
  step = 0,
  onStep,
  onBack,
  backLabel = "Back",
  last = false,
  onNext,
}: {
  title: string;
  planned: PlannedScene[];
  /** Null when the document had no photos (all its words are one scene). */
  pairing: Pairing | null;
  onPairing: (pairing: Pairing) => void;
  /** The import's steps shown (only those that apply), and which this
   * is. */
  steps?: readonly string[];
  step?: number;
  onStep: (step: number) => void;
  onBack: () => void;
  /** The back button's name: the step before, or on the first step
   * Cancel import (Back to the receive page, for a Riff piece). */
  backLabel?: string;
  /** The import's last step: its button imports. */
  last?: boolean;
  onNext: () => void;
}) {
  const beatCount = planned.reduce((n, s) => n + s.beats.length, 0);

  return (
    <ImportScreen
      step={step}
      steps={steps}
      onStep={onStep}
      title={title}
      heading="Text Match"
      lead="How should we import your story? You can edit individual scenes later."
      back={{
        label: backLabel,
        icon:
          backLabel === "Cancel import" ? <CloseIcon /> : <ChevronLeftIcon />,
        onClick: onBack,
      }}
      actions={
        <Button size="compact" onClick={onNext}>
          {last ? "Import" : "Next"}
        </Button>
      }
      controls={
        <div className="flex flex-col gap-2 sm:max-w-sm">
          {pairing && (
            <Segmented<Pairing>
              label="Words"
              hideLabel
              tone="mode"
              value={pairing}
              options={PAIRING_OPTIONS}
              onChange={onPairing}
            />
          )}
          <p className="type-label text-ink-muted">
            {planned.length} {planned.length === 1 ? "SCENE" : "SCENES"} ·{" "}
            {beatCount} {beatCount === 1 ? "BEAT" : "BEATS"}
          </p>
        </div>
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className={`${IMPORT_COLUMN} pt-2 pb-8`}>
          <ol className="flex flex-col gap-3">
            {planned.map((scene, i) => (
              <SceneCard key={scene.entry.key} scene={scene} number={i + 1} />
            ))}
          </ol>
        </div>
      </div>
    </ImportScreen>
  );
}

/** A scene's words, three lines each; a heading in `ink`, semibold. */
function Beat({ beat }: { beat: ImportBeat }) {
  return (
    <p
      className={`line-clamp-3 type-ui-small ${beat.heading ? "font-semibold text-ink" : "text-ink-muted"}`}
    >
      {/* Its bold and italic as readers will see them (a heading: plain). */}
      <InlineText
        text={beat.text}
        bold={!beat.heading}
        italic={!beat.heading}
      />
    </p>
  );
}

/**
 * A scene as it will import: its photo (4:3, 128px; 160px from `sm`)
 * beside its words. Up to SHOWN_BEATS beats in full; a longer scene shows
 * its first two and its last, with the count between, so its edges show.
 */
function SceneCard({ scene, number }: { scene: PlannedScene; number: number }) {
  const { beats } = scene;
  const long = beats.length > SHOWN_BEATS;
  const note = beats.length
    ? `${beats.length} ${beats.length === 1 ? "BEAT" : "BEATS"}`
    : "PHOTO ONLY";

  return (
    <li className="flex gap-3 rounded-sm bg-surface p-2">
      <span className="relative aspect-[4/3] w-32 shrink-0 overflow-hidden rounded-sm bg-bg-sunken sm:w-40">
        <Image
          src={scene.photo.url}
          alt=""
          fill
          sizes="160px"
          unoptimized
          className="object-cover"
        />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-0.5">
        <p className="type-label text-ink">
          SC {pad(number)} <span className="text-ink-muted">· {note}</span>
        </p>
        {long ? (
          <>
            <Beat beat={beats[0]} />
            <Beat beat={beats[1]} />
            <p className="type-label-small text-ink-faint">
              · · · {beats.length - 3} MORE · · ·
            </p>
            <Beat beat={beats[beats.length - 1]} />
          </>
        ) : (
          beats.map((b) => <Beat key={b.at} beat={b} />)
        )}
      </div>
    </li>
  );
}
