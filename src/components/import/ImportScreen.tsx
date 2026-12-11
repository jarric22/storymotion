"use client";

import type { ReactNode } from "react";
import { ColorBars } from "@/components/ui/ColorBars";

/** The import's steps, the intro first. */
export const IMPORT_STEPS = [
  "TITLE",
  "PHOTO CHECK",
  "TEXT MATCH",
  "MODE",
] as const;

const iconButton =
  "flex size-11 shrink-0 items-center justify-center rounded-md text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent disabled:text-ink-faint disabled:hover:bg-transparent";

/**
 * A full-screen step of the import (DESIGN-SYSTEM.md → New story): the
 * editor's header (colour bars, a back or close button, NEW STORY over the
 * story's title, actions on the right), the steps as progress, centred at
 * the top of the page, then the step's own body.
 */
export function ImportScreen({
  step,
  title,
  back,
  actions,
  children,
}: {
  /** Which of IMPORT_STEPS this is (0: the intro). */
  step: number;
  title: string;
  back: {
    label: string;
    icon: ReactNode;
    onClick: () => void;
    disabled?: boolean;
  };
  actions: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-bg">
      <header className="shrink-0 border-b border-border bg-bg pt-[env(safe-area-inset-top)]">
        <ColorBars />
        <div className="flex items-center gap-1 px-3 py-2">
          <button
            type="button"
            onClick={back.onClick}
            disabled={back.disabled}
            aria-label={back.label}
            className={`-ml-0.5 ${iconButton}`}
          >
            {back.icon}
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate type-label-small text-ink-muted">
              NEW STORY
            </p>
            <h1 className="truncate type-display-header">
              {title || "Untitled"}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-3">{actions}</div>
        </div>
      </header>
      {/* The steps as progress: a bar each, filled up to this one, and
          its name; this step's name in ink. */}
      <nav
        aria-label="Import steps"
        className="flex shrink-0 justify-center px-4 pt-4 pb-1"
      >
        <ol className="flex w-full max-w-lg gap-2">
          {IMPORT_STEPS.map((name, i) => (
            <li
              key={name}
              aria-current={i === step ? "step" : undefined}
              className="flex flex-1 flex-col gap-1.5"
            >
              <span
                aria-hidden
                className={`h-0.5 rounded-full ${i <= step ? "bg-ink" : "bg-control"}`}
              />
              <span
                className={`text-center type-label-small ${i === step ? "text-ink" : "text-ink-faint"}`}
              >
                {name}
              </span>
            </li>
          ))}
        </ol>
      </nav>
      {children}
    </div>
  );
}
