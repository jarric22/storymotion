"use client";

import { type ReactNode, useId } from "react";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  /** Shown in place of the label (which stays, for screen readers). */
  icon?: ReactNode;
}

interface Common<T extends string> {
  label: string;
  options: SegmentedOption<T>[];
  /** A line under the control, e.g. what applies when nothing is chosen. */
  hint?: string;
  tone?: "setting" | "mode";
  /**
   * Words only, no track: the choice in `ink`, the rest `ink-muted`, in the
   * `label` style. The label is for screen readers. For a light switch that
   * sits beside what it changes, like the scene preview's Phone · Desktop.
   */
  quiet?: boolean;
  /** Keep the label for screen readers only (a switch whose place says it). */
  hideLabel?: boolean;
}

type Props<T extends string> = Common<T> &
  (
    | { allowNone?: false; value: T; onChange: (value: T) => void }
    | {
        /**
         * An override: nothing selected by default (the default applies).
         * Tap an option to choose it, tap it again to clear it.
         */
        allowNone: true;
        value: T | undefined;
        onChange: (value: T | undefined) => void;
      }
  );

/**
 * Mutually exclusive options on a `surface` track (DESIGN-SYSTEM.md →
 * Segmented). A required choice uses radio buttons (arrow keys, screen
 * readers); an override uses toggle buttons so the choice can be cleared.
 * `tone="mode"` (ink fill) switches what the screen does; `"setting"`
 * (control fill) picks a setting.
 */
export function Segmented<T extends string>(props: Props<T>) {
  const {
    label,
    options,
    hint,
    tone = "setting",
    quiet = false,
    hideLabel = false,
  } = props;
  const name = useId();
  const hintId = `${name}-hint`;
  const selected =
    tone === "mode" ? "bg-ink text-on-ink" : "bg-control text-ink";
  const segment = (checked: boolean, icon: boolean) =>
    quiet
      ? `relative flex cursor-pointer items-center rounded-sm type-label transition-colors ${icon ? "size-11 justify-center rounded-md" : "min-h-8"} ${checked ? `text-ink ${icon ? "bg-control" : ""}` : "text-ink-muted hover:text-ink"}`
      : `relative flex min-h-9 flex-1 cursor-pointer items-center justify-center rounded-sm px-2 text-center type-ui-small transition-colors ${checked ? selected : "text-ink-muted hover:text-ink"}`;

  // Quiet: the icon alone (its label for screen readers). On a track:
  // the icon beside its label.
  const content = (option: SegmentedOption<T>) =>
    !option.icon ? (
      option.label
    ) : quiet ? (
      <>
        {option.icon}
        <span className="sr-only">{option.label}</span>
      </>
    ) : (
      <span className="flex items-center gap-2">
        {option.icon}
        {option.label}
      </span>
    );

  return (
    <fieldset className="min-w-0" aria-describedby={hint ? hintId : undefined}>
      <legend
        className={
          quiet || hideLabel ? "sr-only" : "mb-2 type-label text-ink-muted"
        }
      >
        {label}
      </legend>
      <div
        className={
          quiet
            ? `flex ${options.some((o) => o.icon) ? "" : "gap-4"}`
            : "flex rounded-sm bg-surface-alt p-[3px]"
        }
      >
        {options.map((option) => {
          const checked = option.value === props.value;
          if (props.allowNone) {
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={checked}
                onClick={() =>
                  props.onChange(checked ? undefined : option.value)
                }
                className={`${segment(checked, !!option.icon)} focus-visible:outline-2 focus-visible:outline-accent`}
              >
                {content(option)}
              </button>
            );
          }
          return (
            <label
              key={option.value}
              className={`${segment(checked, !!option.icon)} has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => props.onChange(option.value)}
                className="sr-only"
              />
              {content(option)}
            </label>
          );
        })}
      </div>
      {hint && (
        <p id={hintId} className="mt-1.5 type-ui-small text-ink-muted">
          {hint}
        </p>
      )}
    </fieldset>
  );
}
