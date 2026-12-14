"use client";

import type { ReactNode } from "react";
import { ColorBars } from "@/components/ui/ColorBars";

/** The import's steps, all of them (a given import shows only those with
 * a question to ask: NewStory's `flow`). */
export const IMPORT_STEPS = [
  "PHOTO CHECK",
  "TEXT MATCH",
  "CHOOSE MODE",
] as const;

/** Start from scratch's steps: what's brought, then where the photos go. */
export const SCRATCH_STEPS = [
  "TITLE",
  "PHOTOS",
  "TEXT",
  "PLACE",
  "MODE",
] as const;

/** The column every step's band and list share. */
export const IMPORT_COLUMN = "mx-auto w-full max-w-2xl px-4";

const iconButton =
  "flex size-11 shrink-0 items-center justify-center rounded-md text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent disabled:text-ink-faint disabled:hover:bg-transparent";

/**
 * A full-screen step of the import (DESIGN-SYSTEM.md → New story). Every
 * step has the same parts, top to bottom:
 * 1. the editor's header: colour bars, a back or close button, NEW STORY
 *    over the story's title, the step's action on the right
 * 2. the steps as progress, centred; tap one to go there
 * 3. the band: the step's heading and one line, then its controls, in the
 *    shared column
 * 4. the body: the stage (Choose Mode) or a scrolling list (Photo Check,
 *    Text Match), in the same column
 */
export function ImportScreen({
  step,
  steps = IMPORT_STEPS,
  onStep,
  title,
  heading,
  lead,
  controls,
  back,
  actions,
  stage = false,
  bare = false,
  eyebrow = "NEW STORY",
  children,
}: {
  /** Which of `steps` this is (0: the first). */
  step: number;
  /** The steps' names, in order: the import's, or Start from scratch's. */
  steps?: readonly string[];
  /** Go to a step; left out while the steps can't be left (importing). */
  onStep?: (step: number) => void;
  /** The story's title, in the header. */
  title: string;
  /** The step's heading, e.g. "Photo Check". */
  heading: string;
  /** One line under it: what the step is for. */
  lead: ReactNode;
  /** The step's controls, under the line. */
  controls?: ReactNode;
  /** Left out when the body has its own close (the bare preview). */
  back?: {
    label: string;
    icon: ReactNode;
    onClick: () => void;
    disabled?: boolean;
  };
  actions: ReactNode;
  /** The body is the stage: the band gets a border above it. */
  stage?: boolean;
  /** Just the header and the body (the stage as big as it gets): no steps,
   * no band. The heading stays for screen readers. */
  bare?: boolean;
  /** Over the title in the header: NEW STORY, or PREVIEW. */
  eyebrow?: string;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-bg">
      <header className="shrink-0 border-b border-border bg-bg pt-[env(safe-area-inset-top)]">
        <ColorBars />
        <div className="flex items-center gap-1 px-3 py-2">
          {back && (
            <button
              type="button"
              onClick={back.onClick}
              disabled={back.disabled}
              aria-label={back.label}
              className={`-ml-0.5 ${iconButton}`}
            >
              {back.icon}
            </button>
          )}
          <div className={`min-w-0 flex-1 ${back ? "" : "pl-1"}`}>
            <p className="truncate type-label-small text-ink-muted">
              {eyebrow}
            </p>
            <p className="truncate descender-room type-display-title">
              {title || "Untitled"}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">{actions}</div>
        </div>
      </header>

      {bare && <h1 className="sr-only">{heading}</h1>}
      <div
        hidden={bare}
        className={`shrink-0 pb-4 ${stage ? "border-b border-border" : ""}`}
      >
        {/* The steps as progress: a bar each, filled up to this one, and
            its name (this step's in ink). Each goes to its step. */}
        <nav
          aria-label="Import steps"
          // One step alone isn't progress: no bar.
          hidden={steps.length < 2}
          className={`${IMPORT_COLUMN} pt-4`}
        >
          <ol className="flex gap-2">
            {steps.map((name, i) => (
              <li key={name} className="flex-1">
                <button
                  type="button"
                  onClick={() => onStep?.(i)}
                  disabled={!onStep || i === step}
                  aria-current={i === step ? "step" : undefined}
                  className="group flex min-h-11 w-full flex-col justify-center gap-1.5 rounded-sm enabled:cursor-pointer focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span
                    aria-hidden
                    className={`h-0.5 w-full rounded-full ${i <= step ? "bg-ink" : "bg-control"}`}
                  />
                  <span
                    className={`w-full text-center type-label-small ${i === step ? "text-ink" : "text-ink-faint group-enabled:group-hover:text-ink-muted"}`}
                  >
                    {name}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className={`${IMPORT_COLUMN} flex flex-col gap-4 pt-3`}>
          <div className="flex flex-col gap-1">
            <h1 className="type-display-page">{heading}</h1>
            <p className="type-ui-body text-ink-muted">{lead}</p>
          </div>
          {controls}
        </div>
      </div>

      {children}
    </div>
  );
}
