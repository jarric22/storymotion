"use client";

import Image from "next/image";
import { useState } from "react";
import { Scrim } from "@/components/scene/Scrim";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { focalPosition } from "@/lib/story/focal";
import type { ScrimStrength } from "@/lib/story/scrim";
import { DarknessSlider } from "./DarknessSlider";
import { SHORT_SCENE_WORDS, wordsLabel } from "@/lib/story/words";
import { DESKTOP_OPTIONS, PACE_OPTIONS, PHONE_OPTIONS } from "./options";
import type {
  BeatFont,
  DesktopTextPosition,
  FocalPoint,
  Pace,
  PhoneTextPosition,
  SceneSettings,
  StoryMode,
  TextAlign,
  TextPosition,
} from "@/lib/story/types";

/** The preview's text placement: phone band, or desktop column (md+). */
const PREVIEW_PHONE: Record<PhoneTextPosition, string> = {
  bottom: "items-end",
  center: "items-center",
  top: "items-start",
};
const PREVIEW_DESKTOP: Record<DesktopTextPosition, string> = {
  left: "md:items-center md:justify-start",
  center: "md:items-center md:justify-center",
  right: "md:items-center md:justify-end",
};
const ALIGN_CLASS: Record<TextAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

/**
 * A scene's settings, showing only the current StoryMode's controls
 * (PRD → Editor: scenes and beats). Overrides start unselected, so the
 * story's setting applies until the writer picks one for this scene.
 */
export function SceneSettingsSheet({
  open,
  onClose,
  mode,
  sceneNumber,
  beatCount,
  words,
  photo,
  scrim,
  textPosition,
  sample,
  font,
  align,
  onSwapPhoto,
  onFocal,
  autoDarkness,
  minDarkness,
  shortForDesktop = false,
  settings,
  canRemove,
  onChange,
  onRemove,
}: {
  open: boolean;
  onClose: () => void;
  mode: StoryMode;
  sceneNumber: number;
  beatCount: number;
  /** Words in the scene, shown for Scroll. */
  words: number;
  /** The scene's photo, as shown at the top of the sheet. */
  photo: { src: string; alt: string; focal: FocalPoint };
  /** The darkening as the reader will draw it, for a live preview. */
  scrim: ScrimStrength;
  /** Where the scene's text sits, which shapes the darkening. */
  textPosition: TextPosition;
  /** The scene's first beat, shown over the preview; none for a breather. */
  sample?: { text: string; heading: boolean };
  font: BeatFont;
  align: TextAlign;
  onSwapPhoto: () => void;
  onFocal: () => void;
  /** The photo's automatic darkness behind the text, 0–100. */
  autoDarkness: number;
  /** The lightest allowed (the contrast floor once measured), 0–100. */
  minDarkness: number;
  /** Scroll: too short for its photo to fully land on desktop. */
  shortForDesktop?: boolean;
  settings: SceneSettings;
  canRemove: boolean;
  onChange: (settings: SceneSettings) => void;
  onRemove: () => void;
}) {
  // Removing a scene asks once, in the sheet.
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  const set = (patch: Partial<SceneSettings>) =>
    onChange({ ...settings, ...patch });

  const setPosition = (
    patch: Partial<{ phone?: PhoneTextPosition; desktop?: DesktopTextPosition }>
  ) => {
    const next = { ...settings.textPosition, ...patch };
    for (const key of ["phone", "desktop"] as const) {
      if (next[key] === undefined) delete next[key];
    }
    set({ textPosition: Object.keys(next).length ? next : undefined });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`Scene ${sceneNumber}`}
      eyebrow={[
        `SC ${String(sceneNumber).padStart(2, "0")}`,
        !beatCount
          ? "BREATHER"
          : mode === "slide"
            ? `${beatCount} BT`
            : wordsLabel(words),
        mode === "slide" ? "SLIDE" : "SCROLL",
      ]
        .filter(Boolean)
        .join(" · ")}
    >
      <div className="flex flex-col gap-5">
        {shortForDesktop && (
          <p className="flex gap-2 rounded-md bg-surface-alt p-3 type-ui-small text-ink">
            <span
              aria-hidden
              className="mt-1.5 size-2 shrink-0 rounded-full bg-attention"
            />
            <span>
              Short for desktop. On a computer the essay reads without breaks,
              so a scene needs about {SHORT_SCENE_WORDS} words for its photo to
              fully appear before the next one. Add words, merge it with a
              neighbour, or start the next scene with a heading. Phones are fine
              either way.
            </span>
          </p>
        )}
        {/* The photo full width and square, so wide and tall photos show
            alike, with its two buttons side by side underneath. */}
        <div className="flex flex-col gap-2">
          <span className="relative aspect-square w-full overflow-hidden rounded-sm bg-bg-sunken">
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(max-width: 448px) 100vw, 448px"
              className="object-cover"
              style={{ objectPosition: focalPosition(photo.focal) }}
            />
            {/* Live: follows the darkness slider as it moves. */}
            <Scrim strength={scrim} position={textPosition} />
            {/* The scene's first beat, to judge readability over the shade. */}
            {sample && (
              <span
                className={`absolute inset-0 flex p-4 ${PREVIEW_PHONE[textPosition.phone]} ${PREVIEW_DESKTOP[textPosition.desktop]}`}
              >
                <span
                  className={`line-clamp-3 text-ink text-shadow-beat md:w-3/5 ${ALIGN_CLASS[align]} ${
                    sample.heading
                      ? "font-display text-[19px] leading-tight"
                      : `${BEAT_FONTS[font].variable} ${BEAT_FONTS[font].family} text-[15px] leading-snug`
                  }`}
                >
                  {sample.text}
                </span>
              </span>
            )}
          </span>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" size="compact" onClick={onSwapPhoto}>
              Swap photo
            </Button>
            <Button variant="secondary" size="compact" onClick={onFocal}>
              Focal point
            </Button>
          </div>
        </div>

        <DarknessSlider
          value={
            settings.scrim === undefined
              ? undefined
              : Math.round(settings.scrim * 100)
          }
          auto={autoDarkness}
          min={minDarkness}
          onChange={(value) =>
            set({ scrim: value === undefined ? undefined : value / 100 })
          }
        />

        {/* Scroll text on a phone always reads in the lower band. */}
        {mode === "slide" && (
          <Segmented<PhoneTextPosition>
            label="Text position override · phone"
            allowNone
            value={settings.textPosition?.phone}
            options={PHONE_OPTIONS}
            onChange={(phone) => setPosition({ phone })}
          />
        )}
        <Segmented<DesktopTextPosition>
          label="Text position override · desktop"
          allowNone
          value={settings.textPosition?.desktop}
          options={DESKTOP_OPTIONS}
          onChange={(desktop) => setPosition({ desktop })}
        />

        {mode === "slide" && (
          <Segmented<Pace>
            label="Pace · override"
            allowNone
            value={settings.pace}
            options={PACE_OPTIONS}
            onChange={(pace) => set({ pace })}
          />
        )}

        <div className="border-t border-control pt-5">
          {confirmingRemove ? (
            <div role="group" aria-label="Remove this scene?">
              {beatCount > 0 && (
                <p className="mb-3 type-ui-small text-ink-muted">
                  Its text moves to scene{" "}
                  {sceneNumber === 1 ? 2 : sceneNumber - 1}.
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setConfirmingRemove(false)}
                  autoFocus
                >
                  Cancel
                </Button>
                <Button onClick={onRemove}>Remove scene {sceneNumber}</Button>
              </div>
            </div>
          ) : (
            <Button
              variant="secondary"
              className="w-full"
              disabled={!canRemove}
              onClick={() => setConfirmingRemove(true)}
            >
              Remove scene
            </Button>
          )}
        </div>
      </div>
    </Sheet>
  );
}
