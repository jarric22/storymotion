"use client";

import { useState } from "react";
import { DeviceFrame } from "@/components/editor/DeviceFrame";
import { type StoryPlace, StoryView } from "@/components/editor/StoryView";
import { Button } from "@/components/ui/Button";
import {
  CloseIcon,
  DesktopIcon,
  PhoneIcon,
  ScrollIcon,
  SlideIcon,
  WordsAfterIcon,
  WordsBeforeIcon,
} from "@/components/ui/icons";
import { Segmented } from "@/components/ui/Segmented";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useIsWide } from "@/hooks/useIsWide";
import { type Pairing, PROSE_WORDS, wordCount } from "@/lib/import/scenes";
import type { Screen, Story, StoryMode } from "@/lib/story/types";
import { ImportScreen } from "./ImportScreen";

const MODE_OPTIONS = [
  { value: "slide" as const, label: "Slide", icon: <SlideIcon /> },
  { value: "scroll" as const, label: "Scroll", icon: <ScrollIcon /> },
];
/** Where a photo's words sit in the document: before it, or after. */
const PAIRING_OPTIONS = [
  {
    value: "before" as const,
    label: "Before photo",
    icon: <WordsBeforeIcon />,
  },
  { value: "after" as const, label: "After photo", icon: <WordsAfterIcon /> },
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
 * The import's first full-screen step (DESIGN-SYSTEM.md → New story →
 * How it reads): the story as readers will see it, on the real stage in a
 * device frame, opening on the first real paragraph. Slide · Scroll starts on the suggested
 * mode; the Words switch re-pairs words and photos live. Taps move through
 * it as in the reader, nothing is editable.
 */
export function ImportPreview({
  story,
  pairing,
  onMode,
  onPairing,
  onCancel,
  onNext,
}: {
  story: Story;
  /** Null when the document had no photos (all its words are one scene). */
  pairing: Pairing | null;
  onMode: (mode: StoryMode) => void;
  onPairing: (pairing: Pairing) => void;
  onCancel: () => void;
  onNext: () => void;
}) {
  const isWide = useIsWide();
  const isDesktop = useIsDesktop();
  const [chosenScreen, setScreen] = useState<Screen | null>(null);
  // The device in use, until the switch (wide screens) picks the other.
  const screen: Screen = chosenScreen ?? (isDesktop ? "desktop" : "phone");
  // A change of mode or pairing starts again at the first real paragraph
  // of the story as it now reads.
  const key = `${story.mode}:${pairing}`;
  const [place, setPlace] = useState(() => ({ key, at: firstWriting(story) }));
  if (place.key !== key) setPlace({ key, at: firstWriting(story) });
  const at = place.key === key ? place.at : firstWriting(story);

  return (
    <ImportScreen
      eyebrow="NEW STORY · HOW IT READS"
      title={story.title}
      back={{ label: "Cancel import", icon: <CloseIcon />, onClick: onCancel }}
      actions={
        <>
          {isWide && (
            <Segmented<Screen>
              label="Preview on"
              quiet
              value={screen}
              options={SCREEN_OPTIONS}
              onChange={setScreen}
            />
          )}
          <Button onClick={onNext}>Next</Button>
        </>
      }
    >
      <div className="flex shrink-0 justify-center gap-3 border-b border-border px-4 py-3">
        <div className="w-full max-w-60">
          <Segmented<StoryMode>
            label="Mode"
            tone="mode"
            value={story.mode}
            options={MODE_OPTIONS}
            onChange={(mode) => {
              onMode(mode);
            }}
          />
        </div>
        {pairing && (
          <div className="w-full max-w-72">
            <Segmented<Pairing>
              label="Words"
              value={pairing}
              options={PAIRING_OPTIONS}
              onChange={(next) => {
                onPairing(next);
              }}
            />
          </div>
        )}
      </div>
      <div className="min-h-0 flex-1 bg-bg-sunken p-4 lg:p-6">
        <DeviceFrame screen={screen}>
          <StoryView
            story={story}
            at={at}
            onMove={(next) => setPlace({ key, at: next })}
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
    </ImportScreen>
  );
}
