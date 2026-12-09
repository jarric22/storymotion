"use client";

import Image from "next/image";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import {
  ALIGN_OPTIONS,
  DESKTOP_OPTIONS,
  MODE_OPTIONS,
  PACE_OPTIONS,
  PHONE_OPTIONS,
} from "./options";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import type { StoryDraft } from "@/lib/story/draft";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import type {
  BeatFont,
  DesktopTextPosition,
  Media,
  Pace,
  PhoneTextPosition,
  StoryMode,
  StorySettings,
  TextAlign,
} from "@/lib/story/types";

const FONT_ORDER = Object.keys(BEAT_FONTS) as BeatFont[];
// Load every beat font while the picker is open, so each shows in its face.
const ALL_FONT_VARIABLES = FONT_ORDER.map((f) => BEAT_FONTS[f].variable).join(
  " "
);

const inputClasses =
  "h-11 w-full rounded-md border border-border-strong bg-surface-alt px-3 type-ui-body text-ink focus:border-accent focus:outline-none";

/**
 * Story settings: title, reading style, how text appears, font, text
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
          label="Reading style"
          value={draft.mode}
          options={MODE_OPTIONS}
          hint={`${
            draft.mode === "slide"
              ? "Slide reads like a poem: lines arrive one at a time as the reader taps."
              : "Scroll reads like an essay: paragraphs scroll over the photos."
          } Switching keeps everything.`}
          onChange={(mode) => onChange({ mode })}
        />

        {draft.mode === "slide" && (
          <Segmented<Pace>
            label="Text appears"
            value={settings.pace}
            options={PACE_OPTIONS}
            hint="Typed out letter by letter, or each line fades in whole."
            onChange={(pace) => setSettings({ pace })}
          />
        )}

        <fieldset>
          <legend className="mb-1 type-label text-ink-muted">Font</legend>
          <p className="mb-2 type-ui-small text-ink-muted">
            For the story&apos;s text. The title keeps its own typeface, and the
            script here always uses the same plain font.
          </p>
          <div className="flex flex-col gap-1.5">
            {FONT_ORDER.map((font) => {
              const style = BEAT_FONTS[font];
              const checked = settings.beatFont === font;
              return (
                <label
                  key={font}
                  className={`flex cursor-pointer flex-col gap-0.5 rounded-sm px-3 py-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${checked ? "bg-control ring-1 ring-accent ring-inset" : "bg-surface-alt hover:bg-control"}`}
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
                  <span className="type-ui-small text-ink-muted">
                    {style.bestFor}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <Segmented<PhoneTextPosition>
          label="Text position · phone"
          value={settings.textPosition.phone}
          options={PHONE_OPTIONS}
          onChange={(phone) =>
            setSettings({ textPosition: { ...settings.textPosition, phone } })
          }
        />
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
