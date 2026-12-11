"use client";

import type { ReactNode } from "react";
import { ColorBars } from "@/components/ui/ColorBars";

/** The import's steps, after the intro. */
export const IMPORT_STEPS = ["PHOTOS", "MATCH", "MODE"] as const;

const iconButton =
  "flex size-11 shrink-0 items-center justify-center rounded-md text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent disabled:text-ink-faint disabled:hover:bg-transparent";

/**
 * A full-screen step of the import (DESIGN-SYSTEM.md → New story): the
 * editor's header (colour bars, a back or close button, the steps over the
 * story's title, actions on the right), then the step's own body.
 */
export function ImportScreen({
  step,
  title,
  back,
  actions,
  children,
}: {
  /** Which of IMPORT_STEPS this is (1–3), or 0 for the intro. */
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
            {/* NEW STORY · SCENES · MATCH · MODE, this step in ink. */}
            <p className="truncate type-label-small text-ink-faint">
              NEW STORY
              {IMPORT_STEPS.map((name, i) => (
                <span
                  key={name}
                  aria-current={i + 1 === step ? "step" : undefined}
                  className={i + 1 === step ? "text-ink" : undefined}
                >
                  {" "}
                  · {name}
                </span>
              ))}
            </p>
            <h1 className="truncate type-display-header">
              {title || "Untitled"}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-3">{actions}</div>
        </div>
      </header>
      {children}
    </div>
  );
}
