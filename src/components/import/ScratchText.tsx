"use client";

import { Button } from "@/components/ui/Button";
import { ArrowRightIcon, ChevronLeftIcon } from "@/components/ui/icons";
import { IMPORT_COLUMN, ImportScreen, SCRATCH_STEPS } from "./ImportScreen";
import type { ImportProgress } from "./ImportWords";

/**
 * Start from scratch's Text step (DESIGN-SYSTEM.md → New story → Start from
 * scratch): the story's words, typed or pasted, one paragraph per beat
 * (`textToBlocks`). With words, Next goes to Mode. Left empty, the step is
 * skipped: Create story builds it here as Slide, with no Mode step.
 */
export function ScratchText({
  title,
  text,
  beats,
  progress,
  onText,
  onStep,
  onBack,
  onNext,
  onCreate,
  onRetrySave,
  onRetry,
}: {
  title: string;
  text: string;
  /** How many beats the words make. */
  beats: number;
  progress: ImportProgress | null;
  onText: (text: string) => void;
  onStep: (step: number) => void;
  onBack: () => void;
  onNext: () => void;
  /** No words: build the story now. */
  onCreate: () => void;
  onRetrySave: () => void;
  onRetry: () => void;
}) {
  const empty = beats === 0;
  const importing = progress?.kind === "importing";
  const drafted = progress?.kind === "failed" && !!progress.retry;

  return (
    <ImportScreen
      step={2}
      steps={SCRATCH_STEPS}
      onStep={importing ? undefined : onStep}
      title={title}
      heading="Text"
      lead="Write or paste your story. Each paragraph becomes a beat. No words yet? Create the story and write in the editor."
      back={{
        label: "Back to Photos",
        icon: <ChevronLeftIcon />,
        onClick: onBack,
        disabled: importing,
      }}
      actions={
        empty ? (
          <Button
            size="compact"
            onClick={onCreate}
            disabled={importing || drafted}
          >
            {importing ? "Creating…" : "Create story"}
          </Button>
        ) : (
          <Button size="compact" className="gap-1.5" onClick={onNext}>
            Next
            <ArrowRightIcon />
          </Button>
        )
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
          <p aria-live="polite" className="type-ui-body text-ink">
            {progress.done < progress.total
              ? `Adding photo ${progress.done + 1} of ${progress.total}…`
              : "Saving…"}
          </p>
        ) : (
          <p className="type-label text-ink-muted">
            {empty
              ? "NO WORDS · SLIDE"
              : `${beats} ${beats === 1 ? "BEAT" : "BEATS"}`}
          </p>
        )
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className={`${IMPORT_COLUMN} pt-2 pb-8`}>
          <textarea
            aria-label="Your story"
            placeholder="Write or paste your story here."
            // The shared input's look, growing with its words.
            className="field-sizing-content min-h-64 w-full resize-none rounded-md border border-border-strong bg-surface-alt px-3 py-3 type-ui-body text-ink focus:border-accent focus:outline-none"
            value={text}
            disabled={importing}
            onChange={(event) => onText(event.target.value)}
          />
        </div>
      </div>
    </ImportScreen>
  );
}
