"use client";

import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import {
  DESKTOP_OPTIONS,
  labelOf,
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

/** Says what applies: the story's setting, or this scene's override. */
const overrideHint = (override: string | undefined, storyValue: string) =>
  override
    ? `This scene only. Tap it again to go back to the story's (${storyValue}).`
    : `Not set: the story's setting applies (${storyValue}).`;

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
      eyebrow={`SC ${String(sceneNumber).padStart(2, "0")} · ${beatCount ? `${beatCount} BT` : "BREATHER"} · ${mode === "slide" ? "SLIDE" : "SCROLL"}`}
    >
      <div className="flex flex-col gap-5">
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

        <Segmented<PhoneTextPosition>
          label="Position override · phone"
          allowNone
          value={settings.textPosition?.phone}
          options={PHONE_OPTIONS}
          hint={overrideHint(
            settings.textPosition?.phone,
            labelOf(PHONE_OPTIONS, story.textPosition.phone)
          )}
          onChange={(phone) => setPosition({ phone })}
        />
        <Segmented<DesktopTextPosition>
          label="Position override · desktop"
          allowNone
          value={settings.textPosition?.desktop}
          options={DESKTOP_OPTIONS}
          hint={overrideHint(
            settings.textPosition?.desktop,
            labelOf(DESKTOP_OPTIONS, story.textPosition.desktop)
          )}
          onChange={(desktop) => setPosition({ desktop })}
        />

        {mode === "slide" ? (
          <Segmented<Pace>
            label="Text appears · override"
            allowNone
            value={settings.pace}
            options={PACE_OPTIONS}
            hint={overrideHint(
              settings.pace,
              labelOf(PACE_OPTIONS, story.pace).toLowerCase()
            )}
            onChange={(pace) => set({ pace })}
          />
        ) : (
          <Segmented<"full" | "half">
            label="Photo size on phone"
            value={settings.scroll?.phoneImage ?? "full"}
            options={[
              { value: "full", label: "Full screen" },
              { value: "half", label: "Top half" },
            ]}
            hint="Top half suits a wide photo: it sits above the text and fades into the page."
            onChange={(phoneImage) =>
              set({
                scroll: phoneImage === "full" ? undefined : { phoneImage },
              })
            }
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
