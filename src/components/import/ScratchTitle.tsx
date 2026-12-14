"use client";

import { inputClasses } from "@/components/editor/field";
import { Button } from "@/components/ui/Button";
import { ArrowRightIcon, CloseIcon } from "@/components/ui/icons";
import { ImportScreen, SCRATCH_STEPS } from "./ImportScreen";

/**
 * Start from scratch's first step, Title (DESIGN-SYSTEM.md → New story →
 * Start from scratch): the story's name. No stage yet: there's no photo.
 * Start goes on to Photos.
 */
export function ScratchTitle({
  title,
  onTitle,
  onStep,
  onCancel,
  onStart,
}: {
  title: string;
  onTitle: (title: string) => void;
  onStep: (step: number) => void;
  onCancel: () => void;
  onStart: () => void;
}) {
  return (
    <ImportScreen
      step={0}
      steps={SCRATCH_STEPS}
      onStep={onStep}
      title={title}
      heading="Start from Scratch"
      lead="Name your story. You'll add photos and words next."
      stage
      back={{ label: "Cancel", icon: <CloseIcon />, onClick: onCancel }}
      actions={
        <Button size="compact" className="gap-1.5" onClick={onStart}>
          Start
          <ArrowRightIcon />
        </Button>
      }
      controls={
        <form
          className="sm:max-w-sm"
          onSubmit={(event) => {
            event.preventDefault();
            onStart();
          }}
        >
          <input
            aria-label="Title"
            placeholder="Untitled"
            autoFocus
            className={inputClasses}
            value={title}
            maxLength={200}
            onChange={(event) => onTitle(event.target.value)}
          />
        </form>
      }
    >
      <div className="min-h-0 flex-1 bg-bg-sunken" />
    </ImportScreen>
  );
}
