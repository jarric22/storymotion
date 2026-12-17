"use client";

import { useId } from "react";
import type { Horizontal, Placement, Vertical } from "@/lib/story/types";

const ROWS: Vertical[] = ["top", "center", "bottom"];
const COLS: Horizontal[] = ["left", "center", "right"];

const WORD = { top: "Top", bottom: "Bottom", left: "left", right: "right" };

/** "Top left", "Center", "Bottom", "Right"… for screen readers. */
export function cellLabel({ v, h }: Placement): string {
  if (v === "center" && h === "center") return "Center";
  if (v === "center") return h === "left" ? "Left" : "Right";
  if (h === "center") return WORD[v];
  return `${WORD[v]} ${WORD[h]}`;
}

const LINES_ALIGN: Record<Horizontal, string> = {
  left: "items-start",
  center: "items-center",
  right: "items-end",
};

/** A tiny block of "text lines", aligned like the text would be. */
function Lines({ h, faint }: { h: Horizontal; faint?: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex w-3/4 flex-col gap-[3px] ${LINES_ALIGN[h]} ${faint ? "text-ink-faint" : "text-accent"}`}
    >
      <span className="h-[3px] w-full rounded-full bg-current" />
      <span className="h-[3px] w-3/4 rounded-full bg-current" />
      <span className="h-[3px] w-1/2 rounded-full bg-current" />
    </span>
  );
}

type Props = {
  /** The screen, which sets the outline's shape. */
  screen: "phone" | "desktop";
  /** Shown under the outline, e.g. "Phone". */
  label: string;
  /** Limit the choice to these cells; the rest of the screen stays blank. */
  cells?: Placement[];
  /** How a cell's lines align, when not to its own side (the title page). */
  lineAlign?: (cell: Placement) => Horizontal;
  /** Smaller, for a narrow panel with a pointer (the desktop editor). */
  compact?: boolean;
} & (
  | {
      allowNone?: false;
      value: Placement;
      onChange: (value: Placement) => void;
      fallback?: undefined;
    }
  | {
      /**
       * An override: nothing chosen until a cell is tapped (the fallback
       * applies, drawn faintly); tapping the chosen cell clears it.
       */
      allowNone: true;
      value: Placement | undefined;
      onChange: (value: Placement | undefined) => void;
      fallback: Placement;
    }
);

/**
 * Where text sits on a screen: a 3 × 3 grid drawn in the screen's shape
 * (DESIGN-SYSTEM.md → PositionGrid). The chosen cell shows a little block of
 * text lines in `accent`. `cells` narrows it to a few places (the title
 * page). A required choice uses radio buttons (arrow keys,
 * screen readers); an override uses toggle buttons so it can be cleared.
 */
export function PositionGrid(props: Props) {
  const { screen, label, cells, lineAlign, compact = false } = props;
  const name = useId();
  const frame =
    screen === "phone"
      ? `aspect-[9/16] rounded-[10px] ${compact ? "w-16" : "w-24"}`
      : `aspect-[16/10] rounded-md ${compact ? "w-32" : "w-48"}`;

  return (
    <fieldset className="flex flex-col items-center gap-1.5">
      <legend className="sr-only">{label}</legend>
      <div
        className={`grid grid-cols-3 grid-rows-3 gap-0.5 border border-border-strong bg-surface-alt p-1 ${frame}`}
      >
        {ROWS.flatMap((v) =>
          COLS.map((h) => {
            const cell = { v, h };
            if (cells && !cells.some((c) => c.v === v && c.h === h)) {
              return <span key={`${v}-${h}`} aria-hidden />;
            }
            const chosen = props.value?.v === v && props.value?.h === h;
            const inherited =
              props.allowNone &&
              !props.value &&
              props.fallback.v === v &&
              props.fallback.h === h;
            const content = chosen ? (
              <Lines h={lineAlign?.(cell) ?? h} />
            ) : inherited ? (
              <Lines h={lineAlign?.(cell) ?? h} faint />
            ) : (
              <span aria-hidden className="size-1 rounded-full bg-draft" />
            );
            // `relative` holds a hidden radio, so choosing never scrolls
            // the page to it.
            const base = `relative flex items-center justify-center rounded-sm transition-colors ${chosen ? "bg-control" : "hover:bg-control/60"}`;
            if (props.allowNone) {
              return (
                <button
                  key={`${v}-${h}`}
                  type="button"
                  aria-pressed={chosen}
                  aria-label={`${label}: ${cellLabel(cell)}${inherited ? " (story's)" : ""}`}
                  onClick={() => props.onChange(chosen ? undefined : cell)}
                  className={`${base} focus-visible:outline-2 focus-visible:outline-accent`}
                >
                  {content}
                </button>
              );
            }
            return (
              <label
                key={`${v}-${h}`}
                className={`${base} cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent`}
              >
                <input
                  type="radio"
                  name={name}
                  className="sr-only"
                  checked={chosen}
                  onChange={() => props.onChange(cell)}
                  aria-label={`${label}: ${cellLabel(cell)}`}
                />
                {content}
              </label>
            );
          })
        )}
      </div>
      <span aria-hidden className="type-label text-ink-muted">
        {label}
      </span>
    </fieldset>
  );
}
