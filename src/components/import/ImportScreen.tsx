"use client";

import type { ReactNode } from "react";
import { ColorBars } from "@/components/ui/ColorBars";

const iconButton =
  "flex size-11 shrink-0 items-center justify-center rounded-md text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent disabled:text-ink-faint disabled:hover:bg-transparent";

/**
 * A full-screen step of the import (DESIGN-SYSTEM.md → New story): the
 * editor's header (colour bars, a back or close button, an eyebrow over the
 * story's title, actions on the right), then the step's own body.
 */
export function ImportScreen({
  eyebrow,
  title,
  back,
  actions,
  children,
}: {
  eyebrow: string;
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
              {eyebrow}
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
