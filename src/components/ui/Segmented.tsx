"use client";

import { useId } from "react";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

/**
 * Mutually exclusive options on a `surface` track (DESIGN-SYSTEM.md →
 * Segmented). Radio buttons underneath, so arrow keys and screen readers
 * work. `tone="mode"` (ink fill) is for switching what the screen does;
 * `"setting"` (control fill) picks a setting.
 */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  tone = "setting",
}: {
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  tone?: "setting" | "mode";
}) {
  const name = useId();
  const selected =
    tone === "mode" ? "bg-ink text-on-ink" : "bg-control text-ink";
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 type-label text-ink-muted">{label}</legend>
      <div className="flex rounded-sm bg-surface-alt p-[3px]">
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={`relative flex min-h-9 flex-1 cursor-pointer items-center justify-center rounded-sm px-2 text-center type-ui-small transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${checked ? selected : "text-ink-muted hover:text-ink"}`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
