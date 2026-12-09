"use client";

import Image from "next/image";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import {
  ALIGN_OPTIONS,
  DESKTOP_OPTIONS,
  MODE_OPTIONS,
  PACE_OPTIONS,
  labelOf,
  overrideHint,
  PHONE_OPTIONS,
} from "./options";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import type { StoryDraft } from "@/lib/story/draft";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import {
  type BeatFont,
  type DesktopTextPosition,
  type Media,
  type Pace,
  type PhoneTextPosition,
  type StoryMode,
  type StorySettings,
  type TextAlign,
  type TextPosition,
  storyTextPosition,
} from "@/lib/story/types";

const FONT_ORDER = Object.keys(BEAT_FONTS) as BeatFont[];
// Load every beat font while the picker is open, so each shows in its face.
const ALL_FONT_VARIABLES = FONT_ORDER.map((f) => BEAT_FONTS[f].variable).join(
  " "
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
  const storyPosition = storyTextPosition(draft);
  const cover = settings.cover?.textPosition ?? {};
  /** Set or clear one of the title page's position overrides. */
  const setCover = (patch: Partial<TextPosition>) => {
    const next: Partial<TextPosition> = { ...cover, ...patch };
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

        {/* Scroll text on a phone always reads in the lower band. */}
        {draft.mode === "slide" && (
          <Segmented<PhoneTextPosition>
            label="Text position · phone"
            value={settings.textPosition.phone}
            options={PHONE_OPTIONS}
            onChange={(phone) =>
              setSettings({ textPosition: { ...settings.textPosition, phone } })
            }
          />
        )}
        <Segmented<DesktopTextPosition>
          label="Text position · desktop"
          value={settings.textPosition.desktop}
          options={DESKTOP_OPTIONS}
          hint="Where the text sits on screen. A scene can override it in its own settings."
          onChange={(desktop) =>
            setSettings({ textPosition: { ...settings.textPosition, desktop } })
          }
        />
        <Segmented<TextAlign>
          label="Align text"
          value={settings.textAlign}
          options={ALIGN_OPTIONS}
          onChange={(textAlign) => setSettings({ textAlign })}
        />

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
          <Segmented<PhoneTextPosition>
            label="Text position override · phone"
            allowNone
            value={cover.phone}
            options={PHONE_OPTIONS}
            hint={overrideHint(
              cover.phone,
              labelOf(PHONE_OPTIONS, storyPosition.phone),
              "The title page"
            )}
            onChange={(phone) => setCover({ phone })}
          />
          <Segmented<DesktopTextPosition>
            label="Text position override · desktop"
            allowNone
            value={cover.desktop}
            options={DESKTOP_OPTIONS}
            hint={overrideHint(
              cover.desktop,
              labelOf(DESKTOP_OPTIONS, storyPosition.desktop),
              "The title page"
            )}
            onChange={(desktop) => setCover({ desktop })}
          />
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
