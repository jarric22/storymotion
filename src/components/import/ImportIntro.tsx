"use client";

import { inputClasses } from "@/components/editor/field";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { ArrowRightIcon, CloseIcon } from "@/components/ui/icons";
import type { Story } from "@/lib/story/types";
import { StagePreview, useScreenSwitch } from "./ImportPreview";
import { ImportScreen } from "./ImportScreen";

const TITLE_PAGE = { scene: -1, beat: 0 };

/**
 * The import's first step, Begin Import (DESIGN-SYSTEM.md → New story →
 * Begin Import):
 * the story's title page as readers will first see it (the first photo,
 * the title, the byline), the title to correct, and what the file holds.
 * Start goes on.
 */
export function ImportIntro({
  story,
  onTitle,
  counts,
  onStep,
  onCancel,
  onStart,
}: {
  story: Story;
  onTitle: (title: string) => void;
  /** What was found, e.g. "12 PHOTOS · 48 BEATS". */
  counts: ReactNode;
  onStep: (step: number) => void;
  onCancel: () => void;
  onStart: () => void;
}) {
  const [screen, screenSwitch] = useScreenSwitch();
  return (
    <ImportScreen
      step={0}
      onStep={onStep}
      title={story.title}
      heading="Begin Import"
      lead="Select a title, then start the initial import of photos and text. Editing the story comes later."
      stage
      back={{ label: "Cancel import", icon: <CloseIcon />, onClick: onCancel }}
      actions={
        <>
          {screenSwitch}
          <Button size="compact" className="gap-1.5" onClick={onStart}>
            Start
            <ArrowRightIcon />
          </Button>
        </>
      }
      controls={
        <div className="flex flex-col gap-2 sm:max-w-sm">
          <input
            aria-label="Title"
            className={inputClasses}
            value={story.title}
            maxLength={200}
            onChange={(event) => onTitle(event.target.value)}
          />
          <p className="type-label text-ink-muted">{counts}</p>
        </div>
      }
    >
      <StagePreview story={story} at={TITLE_PAGE} screen={screen} />
    </ImportScreen>
  );
}
