"use client";

import Image from "next/image";
import { PositionGrid } from "@/components/ui/PositionGrid";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { COLUMN_OPTIONS, MODE_OPTIONS, PACE_OPTIONS } from "./options";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import type { StoryDraft } from "@/lib/story/draft";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import {
  type BeatFont,
  type CoverPosition,
  type Horizontal,
  type Media,
  type Pace,
  type StoryMode,
  type StorySettings,
  coverDesktopCell,
  coverPhoneCell,
  coverTextPosition,
} from "@/lib/story/types";

const FONT_ORDER = Object.keys(BEAT_FONTS) as BeatFont[];
// Load every beat font while the picker is open, so each shows in its face.
const ALL_FONT_VARIABLES = FONT_ORDER.map((f) => BEAT_FONTS[f].variable).join(
  " "
);

/** The title page's places: three bands on phones, three columns on desktop. */
const COVER_PHONE_CELLS = (["top", "center", "bottom"] as const).map(
  coverPhoneCell
);
const COVER_DESKTOP_CELLS = (["left", "center", "right"] as const).map(
  coverDesktopCell
);

const inputClasses =
  "h-11 w-full rounded-md border border-border-strong bg-surface-alt px-3 type-ui-body text-ink focus:border-accent focus:outline-none";

/**
 * Story settings: title, StoryMode, pace, font, text
 * position and alignment, cover.
 * The soundtrack shows here read-only until song editing lands.
 */
export function StorySettingsSheet({
  open,
  onClose,
  draft,
  media,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  draft: StoryDraft;
  media: Media[];
  onChange: (patch: Partial<StoryDraft>) => void;
}) {
  const settings = draft.settings;
  const setSettings = (patch: Partial<StorySettings>) =>
    onChange({ settings: { ...settings, ...patch } });
  const scoring = settings.scoring;
  const cover = settings.cover?.textPosition ?? {};
  // What the title page shows with no override: the story's band and column.
  const coverDefault = coverTextPosition({
    mode: draft.mode,
    settings: { ...settings, cover: undefined },
  });
  /** Set or clear one of the title page's position overrides. */
  const setCover = (patch: Partial<CoverPosition>) => {
    const next: Partial<CoverPosition> = { ...cover, ...patch };
    for (const key of ["phone", "desktop"] as const) {
      if (next[key] === undefined) delete next[key];
    }
    const rest = { ...settings };
    delete rest.cover;
    onChange({
      settings: Object.keys(next).length
        ? { ...rest, cover: { textPosition: next } }
        : rest,
    });
  };
  const focal = new Map(draft.focal.map((f) => [f.mediaId, f]));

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
          onChange={(mode) => onChange({ mode })}
        />

        {draft.mode === "slide" && (
          <Segmented<Pace>
            label="Pace"
            value={settings.pace}
            options={PACE_OPTIONS}
            onChange={(pace) => setSettings({ pace })}
          />
        )}

        <fieldset>
          <legend className="mb-2 type-label text-ink-muted">Font</legend>
          <div className="flex flex-col gap-1.5">
            {FONT_ORDER.map((font) => {
              const style = BEAT_FONTS[font];
              const checked = settings.beatFont === font;
              return (
                <label
                  key={font}
                  className={`flex cursor-pointer items-center rounded-sm px-3 py-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${checked ? "bg-control ring-1 ring-accent ring-inset" : "bg-surface-alt hover:bg-control"}`}
                >
                  <input
                    type="radio"
                    name="beat-font"
                    className="sr-only"
                    checked={checked}
                    onChange={() => setSettings({ beatFont: font })}
                  />
                  <span
                    className={`${style.family} text-[22px] leading-tight text-ink`}
                  >
                    {style.label}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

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

        <section className="flex flex-col gap-5 border-t border-control pt-5">
          <h3 className="type-ui-button">Title page</h3>
          <fieldset>
            <legend className="mb-2 type-label text-ink-muted">
              Cover photo
            </legend>
            <div className="grid grid-cols-5 gap-2">
              {media.map((m) => {
                const checked = draft.coverMediaId === m.id;
                const f = focal.get(m.id) ?? m.focal;
                return (
                  <label
                    key={m.id}
                    className={`relative aspect-[3/4] cursor-pointer overflow-hidden rounded-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${checked ? "ring-2 ring-accent" : ""}`}
                  >
                    <input
                      type="radio"
                      name="cover"
                      className="sr-only"
                      checked={checked}
                      onChange={() => onChange({ coverMediaId: m.id })}
                      aria-label={m.alt}
                    />
                    <Image
                      src={mediaUrl(m.storagePath)}
                      alt=""
                      fill
                      sizes="72px"
                      className="object-cover"
                      style={{ objectPosition: focalPosition(f) }}
                    />
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div>
            <p className="mb-2 type-label text-ink-muted">
              Text position override
            </p>
            <div className="flex flex-wrap items-end justify-center gap-6">
              <PositionGrid
                screen="phone"
                label="Phone"
                allowNone
                cells={COVER_PHONE_CELLS}
                value={cover.phone && coverPhoneCell(cover.phone)}
                fallback={coverDefault.phone}
                onChange={(cell) => setCover({ phone: cell?.v })}
              />
              <PositionGrid
                screen="desktop"
                label="Desktop"
                allowNone
                cells={COVER_DESKTOP_CELLS}
                value={cover.desktop && coverDesktopCell(cover.desktop)}
                fallback={coverDefault.desktop}
                onChange={(cell) => setCover({ desktop: cell?.h })}
              />
            </div>
          </div>
        </section>

        <div>
          <p className="mb-1.5 type-label text-ink-muted">Soundtrack</p>
          <p className="type-ui-body text-ink">
            {scoring.kind === "song"
              ? `${scoring.title} · ${scoring.artist}`
              : "Silent"}
          </p>
          <p className="mt-1 type-ui-small text-ink-muted">
            Changing the song is coming next.
          </p>
        </div>
      </div>
    </Sheet>
  );
}
