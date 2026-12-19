"use client";

import type { ReactNode } from "react";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";

export interface ToolbarAction {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  /** For toggles, e.g. HEADING; shown in `accent` while on. */
  pressed?: boolean;
}

/**
 * The floating bar of beat tools at the bottom of the phone editor
 * (DESIGN-SYSTEM.md → Toolbar): icon over a `label-small` caption.
 * Buttons don't take focus on press, so the beat keeps its cursor. With the
 * on-screen keyboard open it rides just above it (`useKeyboardInset`), so
 * Split, Bold and the rest stay in reach while typing or selecting.
 */
export function Toolbar({
  label,
  actions,
  placement = "inset-x-3 mx-auto max-w-md",
}: {
  label: string;
  actions: ToolbarAction[];
  /** Where it floats along the bottom (default: centred, phone width). */
  placement?: string;
}) {
  const keyboard = useKeyboardInset();
  return (
    <div
      role="toolbar"
      aria-label={label}
      className={`fixed ${placement} bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 flex rounded-md border border-control bg-surface/95 shadow-float`}
      // Above the keyboard, 8px clear of it.
      style={keyboard === null ? undefined : { bottom: keyboard + 8 }}
    >
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          disabled={action.disabled}
          aria-pressed={action.pressed}
          onPointerDown={(event) => event.preventDefault()}
          onClick={action.onClick}
          className="flex h-12 flex-1 flex-col items-center justify-center gap-0.5 text-ink transition-colors hover:text-accent aria-pressed:text-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent disabled:text-ink-faint"
        >
          {action.icon}
          <span className="type-label-small">{action.label}</span>
        </button>
      ))}
    </div>
  );
}
