"use client";

import { type ReactNode, useState } from "react";
import { DeviceFrame } from "@/components/editor/DeviceFrame";
import { type StoryPlace, StoryView } from "@/components/editor/StoryView";
import { Button } from "@/components/ui/Button";
import {
  ChevronLeftIcon,
  CloseIcon,
  ExpandIcon,
  DesktopIcon,
  PhoneIcon,
} from "@/components/ui/icons";
import { inputClasses } from "@/components/editor/field";
import { Segmented } from "@/components/ui/Segmented";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useIsWide } from "@/hooks/useIsWide";
import { type ModeGuess, PROSE_WORDS, wordCount } from "@/lib/import/scenes";
import type { Screen, Story, StoryMode } from "@/lib/story/types";
import { ImportScreen } from "./ImportScreen";
import type { ImportProgress } from "./ImportWords";

const MODE_OPTIONS = [
  { value: "slide" as const, label: "Slide" },
  { value: "scroll" as const, label: "Scroll" },
];
const SCREEN_OPTIONS = [
  { value: "phone" as const, label: "Phone", icon: <PhoneIcon /> },
  { value: "desktop" as const, label: "Desktop", icon: <DesktopIcon /> },
];

const noop = () => {};

/**
 * Where the preview opens: the first beat that's the writing itself (a
 * paragraph of PROSE_WORDS or more, not a heading), so a title, date or
 * "Chapter 1" at the top doesn't stand in for the story. Scroll shows a
 * whole scene, so only the scene counts there.
 */
function firstWriting(story: Story): StoryPlace {
  for (const [scene, s] of story.scenes.entries()) {
    const beat = s.beats.findIndex(
      (b) => b.settings.style !== "heading" && wordCount(b.text) >= PROSE_WORDS
    );
    if (beat >= 0) {
      return { scene, beat: story.mode === "slide" ? beat : 0 };
    }
  }
  return { scene: 0, beat: 0 };
}
/** The Story view's look tools, unused in a preview. */
const LOOK = {
  darkness: () => ({ value: undefined, auto: 0, min: 0 }),
  onDarkness: noop,
  onPhoto: noop,
  onFocal: noop,
  tooLongForFont: () => false,
};

/**
 * The story on the real stage in a device frame, read-only: the Story view
 * without its tools. The intro holds it on the title page; Mode lets taps
 * move through it as in the reader.
 */
export function StagePreview({
  story,
  at,
  onMove = noop,
  screen,
  overlay,
}: {
  story: Story;
  at: StoryPlace;
  onMove?: (at: StoryPlace) => void;
  screen: Screen;
  /** Controls over the screen (the preview's PREVIEW and close). */
  overlay?: ReactNode;
}) {
  return (
    <div className="min-h-0 flex-1 bg-bg-sunken p-4 lg:p-6">
      <DeviceFrame screen={screen} overlay={overlay}>
        <StoryView
          story={story}
          at={at}
          onMove={onMove}
          onBeatText={noop}
          onOpenPage={noop}
          onPlay={noop}
          onScenePosition={noop}
          onTitlePosition={noop}
          onSectionPosition={noop}
          onBack={noop}
          onStorySettings={noop}
          look={LOOK}
          embedded
          readOnly
          screen={screen}
        />
      </DeviceFrame>
    </div>
  );
}

/**
 * The screen a preview shows: the device in use, until the switch (a quiet
 * Phone · Desktop, on wide screens, for the header) picks the other.
 */
export function useScreenSwitch(): [Screen, ReactNode] {
  const isWide = useIsWide();
  const device: Screen = useIsDesktop() ? "desktop" : "phone";
  const [chosen, setChosen] = useState<Screen | null>(null);
  const screen = chosen ?? device;
  return [
    screen,
    isWide ? (
      <Segmented<Screen>
        label="Preview on"
        quiet
        value={screen}
        options={SCREEN_OPTIONS}
        onChange={setChosen}
      />
    ) : null,
  ];
}

/**
 * The import's last step, Mode (DESIGN-SYSTEM.md → New story → Mode): the
 * finished story (originals in, words paired) on the real stage, opening
 * on the first real paragraph. Slide · Scroll starts on the suggested
 * mode; taps move through it as in the reader. Import is here.
 */
export function ImportPreview({
  story,
  step = 2,
  steps,
  backLabel = "Back to Text Match",
  actionLabel = "Import",
  busyLabel = "Importing…",
  onMode,
  progress,
  onStep,
  onBack,
  onImport,
  onRetrySave,
  onRetry,
  guess,
  title,
  onTitle,
  counts,
}: {
  story: Story;
  /** Which step this is: the last. */
  step?: number;
  /** The steps' names (Start from scratch's, or the import's). */
  steps?: readonly string[];
  backLabel?: string;
  /** The button that builds the story: Import, or Create story. */
  actionLabel?: string;
  /** It, while the story is being built. */
  busyLabel?: string;
  onMode: (mode: StoryMode) => void;
  progress: ImportProgress | null;
  onStep: (step: number) => void;
  onBack: () => void;
  onImport: () => void;
  /** Send the built story's words again (after a failed save). */
  onRetrySave: () => void;
  onRetry: () => void;
  /** The import's guess at the mode (`guessMode`): sure, the step is just
   * the story, big; not sure, it starts on the guess. */
  guess?: ModeGuess;
  /** The title to correct (front matter can guess wrong): left out for
   * Start from scratch, which has its own Title step. */
  title?: string;
  onTitle?: (title: string) => void;
  /** What came in, e.g. "7 PHOTOS · 7 BEATS · FREE PART ONLY". */
  counts?: string;
}) {
  const [screen, screenSwitch] = useScreenSwitch();
  // A change of mode starts again at the first real paragraph.
  const key = story.mode;
  const [place, setPlace] = useState(() => ({ key, at: firstWriting(story) }));
  if (place.key !== key) setPlace({ key, at: firstWriting(story) });
  const at = place.key === key ? place.at : firstWriting(story);
  const importing = progress?.kind === "importing";
  // A draft already exists (the import failed partway): importing again
  // would make a second story, so only Try again is offered.
  const drafted = progress?.kind === "failed" && !!progress.retry;
  // Sure of the mode: no choosing needed, so just the story, as big as it
  // gets (Import in the header). The band comes back while it imports or
  // if that fails.
  /** The preview expanded: just the story, as big as it gets. A sure
   * mode opens this way (nothing to choose); ✕ brings back the step. */
  const [expanded, setExpanded] = useState(() => !!guess?.sure);
  const bare = expanded && !progress;

  return (
    <ImportScreen
      step={step}
      steps={steps}
      onStep={importing ? undefined : onStep}
      title={story.title}
      heading="Choose Mode"
      lead="Tap the preview to read on. You can edit individual scenes later."
      stage
      bare={bare}
      back={{
        label: backLabel,
        icon: <ChevronLeftIcon />,
        onClick: onBack,
        disabled: importing,
      }}
      actions={
        <>
          {screenSwitch}
          <Button
            size="compact"
            onClick={onImport}
            disabled={importing || drafted}
          >
            {importing ? busyLabel : actionLabel}
          </Button>
        </>
      }
      controls={
        progress?.kind === "failed" ? (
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
        ) : importing ? (
          <p
            aria-live="polite"
            className="flex min-h-[42px] items-center type-ui-body text-ink"
          >
            {progress.done < progress.total
              ? `Adding photo ${progress.done + 1} of ${progress.total}…`
              : "Saving…"}
          </p>
        ) : (
          <div className="flex flex-col gap-2 sm:max-w-sm">
            {/* The title to correct (the title page follows it live),
                and what came in. */}
            {onTitle && (
              <input
                aria-label="Title"
                className={inputClasses}
                value={title ?? ""}
                maxLength={200}
                onChange={(event) => onTitle(event.target.value)}
              />
            )}
            {counts && <p className="type-label text-ink-muted">{counts}</p>}
            {/* Slide · Scroll, the same switch as Text Match's. */}
            <Segmented<StoryMode>
              label="Mode"
              hideLabel
              tone="mode"
              value={story.mode}
              options={MODE_OPTIONS}
              onChange={onMode}
            />
          </div>
        )
      }
    >
      <StagePreview
        story={story}
        at={at}
        onMove={(next) => setPlace({ key, at: next })}
        screen={screen}
        overlay={
          bare ? (
            <>
              {/* PREVIEW top left (a label), close top right (back to Choose
                  Mode). */}
              {/* A label, not a button: plain text on the photo (the
                  reader's text shadow), no chip, lined up with the ✕. */}
              <span className="pointer-events-none absolute top-3 left-4 flex h-11 items-center type-label text-ink-soft text-shadow-beat">
                PREVIEW
              </span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Close preview"
                className="absolute top-3 right-3 flex size-11 cursor-pointer items-center justify-center rounded-sm bg-bg/50 text-ink backdrop-blur-sm transition-colors hover:bg-bg/70 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <CloseIcon />
              </button>
            </>
          ) : (
            !progress && (
              // Expand: just the story, as big as it gets.
              <button
                type="button"
                onClick={() => setExpanded(true)}
                aria-label="Expand preview"
                className="absolute top-3 right-3 flex size-11 cursor-pointer items-center justify-center rounded-sm bg-bg/50 text-ink backdrop-blur-sm transition-colors hover:bg-bg/70 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <ExpandIcon />
              </button>
            )
          )
        }
      />
    </ImportScreen>
  );
}
