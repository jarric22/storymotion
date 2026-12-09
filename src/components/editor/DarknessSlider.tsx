"use client";

import { useId } from "react";

/** Within this many steps of the default, the slider snaps back to it. */
const SNAP = 2;
/** The browser's slider thumb, for lining the tick up with its centre. */
const THUMB_PX = 16;

/**
 * How dark the photo is behind the text, 0–100, with a tick at the
 * automatic value for this photo. Left on the default, the scene follows the
 * automatic darkness (which adapts once brightness is measured at import);
 * moved, it holds the writer's own. Never below `min`, the contrast floor.
 */
export function DarknessSlider({
  value,
  auto,
  min = 0,
  onChange,
}: {
  /** The writer's darkness, 0–100, or undefined for the automatic one. */
  value: number | undefined;
  /** The automatic darkness for this photo, 0–100. */
  auto: number;
  /** The lightest allowed, 0–100. */
  min?: number;
  onChange: (value: number | undefined) => void;
}) {
  const id = useId();
  const shown = value ?? auto;
  const isDefault = value === undefined;
  const tick = auto / 100;

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 flex justify-between type-label text-ink-muted"
      >
        <span>Darken photo</span>
        <span className="text-ink">
          {shown}
          {isDefault ? " · Default" : ""}
        </span>
      </label>
      <div className="relative pb-5">
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          step={1}
          value={shown}
          aria-valuetext={`${shown}${isDefault ? ", default" : ""}`}
          onChange={(event) => {
            const next = Math.max(min, Number(event.target.value));
            onChange(Math.abs(next - auto) <= SNAP ? undefined : next);
          }}
          className="w-full accent-accent"
        />
        {/* The default, lined up with the thumb's centre at that value. */}
        <span
          aria-hidden
          className="absolute top-6 flex -translate-x-1/2 flex-col items-center gap-0.5"
          style={{
            left: `calc(${tick * 100}% + ${(0.5 - tick) * THUMB_PX}px)`,
          }}
        >
          <span className="h-2 w-px bg-ink-muted" />
          <span className="type-label-small text-ink-muted">Default</span>
        </span>
      </div>
      <p className="mt-1.5 type-ui-small text-ink-muted">
        How much shade sits behind the text. Darker for a bright photo, lighter
        for a dark one. Check the text stays easy to read.
      </p>
    </div>
  );
}
