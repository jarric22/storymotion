"use client";

import { PositionGrid } from "@/components/ui/PositionGrid";
import { Segmented } from "@/components/ui/Segmented";
import { inputClasses } from "./field";
import { Sheet } from "@/components/ui/Sheet";
import {
  AUTO_PLAY_OPTIONS,
  COLUMN_OPTIONS,
  MODE_OPTIONS,
  PACE_OPTIONS,
} from "./options";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import type { StoryDraft } from "@/lib/story/draft";
import {
  autoPlays,
  desktopLineAlign,
  type BeatFont,
  type Horizontal,
  type Pace,
  type StoryMode,
  type StorySettings,
} from "@/lib/story/types";

const FONT_ORDER = Object.keys(BEAT_FONTS) as BeatFont[];
// Load every beat font while the picker is open, so each shows in its face.
const ALL_FONT_VARIABLES = FONT_ORDER.map((f) => BEAT_FONTS[f].variable).join(
  " "
);

/**
 * Story settings: the story-wide choices (title, byline, StoryMode, pace,
 * auto-play, text position, font). The title page and songs are pages in
 * the script, each with its own sheet.
 */
export function StorySettingsSheet({
  open,
  onClose,
  draft,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  draft: StoryDraft;
  onChange: (patch: Partial<StoryDraft>) => void;
}) {
  const settings = draft.settings;
  const setSettings = (patch: Partial<StorySettings>) =>
    onChange({ settings: { ...settings, ...patch } });

  return (
    <Sheet open={open} onClose={onClose} title="Story settings">
      <div className={`flex flex-col gap-5 ${ALL_FONT_VARIABLES}`}>
        <label className="flex flex-col gap-1.5 type-label text-ink-muted">
          Title
          <input
            className={inputClasses}
            value={draft.title}
            maxLength={200}
            onChange={(event) => onChange({ title: event.target.value })}
          />
        </label>
        <label className="flex flex-col gap-1.5 type-label text-ink-muted">
          Byline
          <input
            className={inputClasses}
            value={draft.byline}
            maxLength={200}
            onChange={(event) => onChange({ byline: event.target.value })}
          />
        </label>

        <Segmented<StoryMode>
          label="StoryMode"
          value={draft.mode}
          options={MODE_OPTIONS}
          // Each mode starts at its own auto-play default (Slide on,
          // Scroll off): a choice made for one isn't carried to the other.
          onChange={(mode) =>
            onChange({ mode, settings: { ...settings, autoPlay: undefined } })
          }
        />

        {draft.mode === "slide" && (
          <Segmented<Pace>
            label="Pace"
            value={settings.pace}
            options={PACE_OPTIONS}
            onChange={(pace) => setSettings({ pace })}
          />
        )}

        {/* Auto-play: Slide at either pace (lines typed or faded in), on
            unless turned off; Scroll (the essay drifts up), off unless
            turned on. */}
        <Segmented<"on" | "off">
          label="Auto-play"
          value={autoPlays(draft) ? "on" : "off"}
          options={AUTO_PLAY_OPTIONS}
          onChange={(v) => setSettings({ autoPlay: v === "on" })}
        />

        {draft.mode === "slide" ? (
          <div>
            <p className="mb-2 type-label text-ink-muted">Text position</p>
            <div className="flex flex-wrap items-end justify-center gap-6">
              <PositionGrid
                screen="phone"
                label="Phone"
                value={settings.textPosition.phone}
                onChange={(phone) =>
                  setSettings({
                    textPosition: { ...settings.textPosition, phone },
                  })
                }
              />
              <PositionGrid
                screen="desktop"
                label="Desktop"
                lineAlign={(cell) => desktopLineAlign(cell.h)}
                value={settings.textPosition.desktop}
                onChange={(desktop) =>
                  setSettings({
                    textPosition: { ...settings.textPosition, desktop },
                  })
                }
              />
            </div>
          </div>
        ) : (
          // Scroll: text flows down the screen, left-aligned; only the
          // desktop column's side is a choice.
          <Segmented<Horizontal>
            label="Text column · desktop"
            value={settings.textPosition.desktop.h}
            options={COLUMN_OPTIONS}
            onChange={(h) =>
              setSettings({
                textPosition: {
                  ...settings.textPosition,
                  desktop: { ...settings.textPosition.desktop, h },
                },
              })
            }
          />
        )}

        <fieldset>
          <legend className="mb-2 type-label text-ink-muted">Font</legend>
          <div className="flex flex-col gap-1.5">
            {FONT_ORDER.map((font) => {
              const style = BEAT_FONTS[font];
              const checked = settings.beatFont === font;
              return (
                // `relative` holds its hidden radio, so picking a font
                // never scrolls the page to where the radio would be.
                <label
                  key={font}
                  className={`relative flex cursor-pointer items-center rounded-sm px-3 py-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${checked ? "bg-control ring-1 ring-accent ring-inset" : "bg-surface-alt hover:bg-control"}`}
                >
                  <input
                    type="radio"
                    name="beat-font"
                    className="sr-only"
                    checked={checked}
                    onChange={() => setSettings({ beatFont: font })}
                  />
                  {/* In the font's own beat style, shown at 75% so every
                      font looks the same size. */}
                  <span className={`${style.family} ${style.className}`}>
                    <span className="block type-font-sample text-ink">
                      {style.label}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>
    </Sheet>
  );
}
