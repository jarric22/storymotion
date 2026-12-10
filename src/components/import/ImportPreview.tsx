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
import type { Pairing } from "@/lib/import/scenes";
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
 * device frame, opening on scene 1. Slide · Scroll starts on the suggested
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
  const [at, setAt] = useState<StoryPlace>({ scene: 0, beat: 0 });
  // A change of mode or pairing starts again on scene 1.
  const restart = () => setAt({ scene: 0, beat: 0 });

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
              restart();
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
                restart();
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
            onMove={setAt}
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
