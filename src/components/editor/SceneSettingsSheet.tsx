"use client";

import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { SHORT_SCENE_WORDS, wordsLabel } from "@/lib/story/words";
import {
  DESKTOP_OPTIONS,
  labelOf,
  overrideHint,
  PACE_OPTIONS,
  PHONE_OPTIONS,
} from "./options";
import type {
  DesktopTextPosition,
  Pace,
  PhoneTextPosition,
  SceneSettings,
  SceneTransition,
  StoryMode,
  StorySettings,
} from "@/lib/story/types";

/**
 * A scene's settings, showing only the current StoryMode's controls
 * (PRD → Editor: scenes and beats). Overrides start unselected, so the
 * story's setting applies until the writer picks one for this scene.
 */
export function SceneSettingsSheet({
  open,
  onClose,
  mode,
  story,
  sceneNumber,
  beatCount,
  words,
  shortForDesktop = false,
  settings,
  canRemove,
  onChange,
  onRemove,
}: {
  open: boolean;
  onClose: () => void;
  mode: StoryMode;
  /** The story's own settings, which apply when nothing is overridden. */
  story: StorySettings;
  sceneNumber: number;
  beatCount: number;
  /** Words in the scene, shown for Scroll. */
  words: number;
  /** Scroll: too short for its photo to fully land on desktop. */
  shortForDesktop?: boolean;
  settings: SceneSettings;
  canRemove: boolean;
  onChange: (settings: SceneSettings) => void;
  onRemove: () => void;
}) {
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

  const darkening = Math.round((settings.scrimAdjust ?? 0) * 100);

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
        <Segmented<SceneTransition>
          label="Transition"
          value={settings.transition ?? "dissolve"}
          options={[
            { value: "dissolve", label: "Dissolve" },
            { value: "dip-to-black", label: "Dip to black" },
          ]}
          hint="How this scene's photo arrives. Dip to black suits a chapter break or a jump in time."
          onChange={(transition) =>
            set({
              transition: transition === "dissolve" ? undefined : transition,
            })
          }
        />

        <div>
          <label
            htmlFor="scene-darkening"
            className="mb-2 flex justify-between type-label text-ink-muted"
          >
            <span>Darken photo</span>
            <span className="text-ink">
              {darkening ? `+${darkening}%` : "None"}
            </span>
          </label>
          <input
            id="scene-darkening"
            type="range"
            min={0}
            max={50}
            step={5}
            value={darkening}
            onChange={(event) => {
              const value = Number(event.target.value) / 100;
              set({ scrimAdjust: value || undefined });
            }}
            className="w-full accent-accent"
          />
          <p className="mt-1.5 type-ui-small text-ink-muted">
            For a bright photo. Text is always kept readable; this only adds
            more shade behind it.
          </p>
        </div>

        {/* Scroll text on a phone always reads in the lower band. */}
        {mode === "slide" && (
          <Segmented<PhoneTextPosition>
            label="Position override · phone"
            allowNone
            value={settings.textPosition?.phone}
            options={PHONE_OPTIONS}
            hint={overrideHint(
              settings.textPosition?.phone,
              labelOf(PHONE_OPTIONS, story.textPosition.phone),
              "This scene"
            )}
            onChange={(phone) => setPosition({ phone })}
          />
        )}
        <Segmented<DesktopTextPosition>
          label="Position override · desktop"
          allowNone
          value={settings.textPosition?.desktop}
          options={DESKTOP_OPTIONS}
          hint={overrideHint(
            settings.textPosition?.desktop,
            labelOf(DESKTOP_OPTIONS, story.textPosition.desktop),
            "This scene"
          )}
          onChange={(desktop) => setPosition({ desktop })}
        />

        {mode === "slide" && (
          <Segmented<Pace>
            label="Pace · override"
            allowNone
            value={settings.pace}
            options={PACE_OPTIONS}
            hint={overrideHint(
              settings.pace,
              labelOf(PACE_OPTIONS, story.pace),
              "This scene"
            )}
            onChange={(pace) => set({ pace })}
          />
        )}

        <div className="border-t border-control pt-5">
          <Button
            variant="secondary"
            className="w-full"
            disabled={!canRemove}
            onClick={onRemove}
          >
            Remove scene
          </Button>
          <p className="mt-2 type-ui-small text-ink-muted">
            {!canRemove
              ? "A story needs at least one scene."
              : beatCount
                ? `The photo leaves the story's script; its ${beatCount === 1 ? "beat moves" : `${beatCount} beats move`} to the scene ${sceneNumber === 1 ? "below" : "above"}.`
                : "The photo leaves the story's script."}
          </p>
        </div>
      </div>
    </Sheet>
  );
}
