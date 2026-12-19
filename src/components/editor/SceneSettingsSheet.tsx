"use client";

import { PhotoSize } from "@/components/ui/PhotoSize";
import { InlineText } from "@/components/story/InlineText";
import Image from "next/image";
import { useState } from "react";
import { Scrim } from "@/components/scene/Scrim";
import {
  DesktopIcon,
  FocalIcon,
  PhoneIcon,
  PhotoIcon,
} from "@/components/ui/icons";
import { PositionGrid } from "@/components/ui/PositionGrid";
import { RemoveButton } from "@/components/ui/RemoveButton";
import { Segmented, type SegmentedOption } from "@/components/ui/Segmented";
import { useSheetInline } from "@/components/ui/Sheet";
import { Sheet } from "@/components/ui/Sheet";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { focalPosition } from "@/lib/story/focal";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import type { ScrimStrength } from "@/lib/story/scrim";
import { DarknessSlider } from "./DarknessSlider";
import { SHORT_SCENE_WORDS, wordsLabel } from "@/lib/story/words";
import { BREATHER_OPTIONS, COLUMN_OPTIONS, PACE_OPTIONS } from "./options";
import type {
  BeatFont,
  BreatherLength,
  FocalPoint,
  Horizontal,
  Pace,
  SceneSettings,
  StoryMode,
  TextPosition,
  Vertical,
  Screen,
} from "@/lib/story/types";
import { desktopLineAlign } from "@/lib/story/types";

const SCREEN_OPTIONS: SegmentedOption<Screen>[] = [
  { value: "phone", label: "Phone", icon: <PhoneIcon /> },
  { value: "desktop", label: "Desktop", icon: <DesktopIcon /> },
];

/** The photo tools beside the preview's screen switch: icon buttons. */
const photoTool =
  "flex size-11 cursor-pointer items-center justify-center rounded-md text-ink hover:bg-control focus-visible:outline-2 focus-visible:outline-accent";

/** The preview's text placement, for the screen it shows. */
const PREVIEW_V: Record<Vertical, string> = {
  top: "items-start",
  center: "items-center",
  bottom: "items-end",
};
const PREVIEW_H: Record<Horizontal, string> = {
  left: "justify-start",
  center: "justify-center",
  right: "justify-end",
};
const ALIGN_CLASS: Record<Horizontal, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};
/** The desktop column's share of the width, as in the reader. */
const COLUMN_WIDTH: Record<Horizontal, string> = {
  left: "w-[42%]",
  center: "w-3/5",
  right: "w-[42%]",
};

/**
 * A scene's settings, showing only the current StoryMode's controls
 * (DESIGN-SYSTEM.md → Two StoryModes). Overrides start unselected, so the
 * story's setting applies until the writer picks one for this scene.
 */
export function SceneSettingsSheet({
  open,
  onClose,
  mode,
  autoPlay,
  sceneNumber,
  beatCount,
  words,
  photo,
  scrim,
  textPosition,
  storyPosition,
  sample,
  font,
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
  /** The story auto-plays (Slide, either pace): breathers get a length. */
  autoPlay: boolean;
  sceneNumber: number;
  beatCount: number;
  /** Words in the scene, shown for Scroll. */
  words: number;
  /** The scene's photo, as shown at the top of the sheet. */
  photo: {
    src: string;
    alt: string;
    focal: FocalPoint;
    /** Its stored size: shown with a dot saying whether it may look soft. */
    width: number;
    height: number;
  };
  /** The darkening as the reader will draw it, for a live preview. */
  scrim: ScrimStrength;
  /** Where the scene's text sits, which shapes the darkening. */
  textPosition: TextPosition;
  /** The story's own text position: what applies without an override. */
  storyPosition: TextPosition;
  /** The scene's first beat, shown over the preview; none for a breather. */
  sample?: { text: string; heading: boolean };
  font: BeatFont;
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
  // The preview shows one screen: the one in use, until the writer picks
  // (or changes a screen's position, which shows that screen).
  const inline = useSheetInline();
  const isDesktop = useIsDesktop();
  const [pickedScreen, setPickedScreen] = useState<Screen>();
  const screen: Screen = pickedScreen ?? (isDesktop ? "desktop" : "phone");
  const cell = textPosition[screen];

  const set = (patch: Partial<SceneSettings>) =>
    onChange({ ...settings, ...patch });

  /** Set or clear one screen's override (a whole grid cell). */
  const setPosition = (patch: Partial<TextPosition>) => {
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
        {/* One row: the preview's screen on the left, the photo's tools
            on the right; then the photo as that screen shows it. */}
        <div className="flex flex-col gap-2">
          <div
            className={`-mx-2 flex items-center ${inline ? "" : "justify-between"}`}
          >
            {/* Inline (the desktop editor): the big preview shows it. */}
            {!inline && (
              <Segmented<Screen>
                label="Preview"
                quiet
                value={screen}
                options={SCREEN_OPTIONS}
                onChange={setPickedScreen}
              />
            )}
            <div className="flex">
              <button
                type="button"
                aria-label="Swap photo"
                title="Swap photo"
                onClick={onSwapPhoto}
                className={photoTool}
              >
                <PhotoIcon />
              </button>
              <button
                type="button"
                aria-label="Focal point"
                title="Focal point"
                onClick={onFocal}
                className={photoTool}
              >
                <FocalIcon />
              </button>
            </div>
          </div>
          {!inline && (
            <>
              {/* Shaped like the screen it shows: a phone (9:16, narrower and
              centred) or a laptop (16:10, full width). Cropped around the
              focal point, as the reader crops it. */}
              <span
                className={`relative self-center overflow-hidden rounded-sm bg-bg-sunken ${screen === "phone" ? "aspect-[9/16] w-3/5" : "aspect-[16/10] w-full"}`}
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(max-width: 448px) 100vw, 448px"
                  className="object-cover"
                  style={{ objectPosition: focalPosition(photo.focal) }}
                />
                {/* Live: follows the darkness slider as it moves. */}
                <Scrim
                  strength={scrim}
                  position={textPosition}
                  screen={screen}
                />
                {/* The scene's first beat, to judge readability over the shade. */}
                {sample && (
                  <span
                    className={`absolute inset-0 flex p-4 ${PREVIEW_V[cell.v]} ${PREVIEW_H[screen === "desktop" ? cell.h : "center"]}`}
                  >
                    <span
                      className={`line-clamp-3 descender-room text-ink text-shadow-beat ${screen === "desktop" ? COLUMN_WIDTH[cell.h] : "w-full"} ${mode === "scroll" ? "text-left" : ALIGN_CLASS[cell.h]} ${
                        sample.heading
                          ? "type-display-header"
                          : `${BEAT_FONTS[font].variable} ${BEAT_FONTS[font].family} type-beat-preview`
                      }`}
                    >
                      <InlineText
                        text={sample.text}
                        italic={!sample.heading && BEAT_FONTS[font].italic}
                        bold={!sample.heading && BEAT_FONTS[font].bold}
                      />
                    </span>
                  </span>
                )}
              </span>
            </>
          )}
          {/* Its size, and whether it holds up full screen. */}
          {photo.width > 0 && photo.height > 0 && (
            <PhotoSize width={photo.width} height={photo.height} />
          )}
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

        {mode === "slide" ? (
          <div>
            <p className="mb-2 type-label text-ink-muted">
              Text position override
            </p>
            <div className="flex flex-wrap items-end justify-center gap-6">
              <PositionGrid
                screen="phone"
                label="Phone"
                compact={inline}
                allowNone
                value={settings.textPosition?.phone}
                fallback={storyPosition.phone}
                onChange={(phone) => {
                  setPosition({ phone });
                  setPickedScreen("phone");
                }}
              />
              <PositionGrid
                screen="desktop"
                label="Desktop"
                lineAlign={(cell) => desktopLineAlign(cell.h)}
                compact={inline}
                allowNone
                value={settings.textPosition?.desktop}
                fallback={storyPosition.desktop}
                onChange={(desktop) => {
                  setPosition({ desktop });
                  setPickedScreen("desktop");
                }}
              />
            </div>
          </div>
        ) : (
          // Scroll: only the desktop column's side is a choice.
          <Segmented<Horizontal>
            label="Text column override · desktop"
            allowNone
            value={settings.textPosition?.desktop?.h}
            options={COLUMN_OPTIONS}
            onChange={(h) => {
              // Keep a vertical placement set in Slide, in case the story
              // switches back.
              setPosition({
                desktop: h
                  ? { v: settings.textPosition?.desktop?.v ?? "center", h }
                  : undefined,
              });
              setPickedScreen("desktop");
            }}
          />
        )}

        {autoPlay && beatCount === 0 && (
          <Segmented<BreatherLength>
            label="Breather length"
            value={settings.breather ?? "medium"}
            options={BREATHER_OPTIONS}
            onChange={(breather) => set({ breather })}
          />
        )}

        {/* A scene can type or fade on its own, auto-play or not. */}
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
          <RemoveButton
            label="Remove scene"
            confirmLabel={`Remove scene ${sceneNumber}`}
            note={
              beatCount > 0
                ? `Its text moves to scene ${sceneNumber === 1 ? 2 : sceneNumber - 1}.`
                : undefined
            }
            disabled={!canRemove}
            onRemove={onRemove}
          />
        </div>
      </div>
    </Sheet>
  );
}
