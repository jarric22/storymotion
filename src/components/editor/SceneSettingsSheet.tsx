"use client";

import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import type {
  DesktopTextPosition,
  Pace,
  PhoneTextPosition,
  SceneSettings,
  SceneTransition,
  StoryMode,
} from "@/lib/story/types";

type Inherit = "story";

/**
 * A scene's settings, showing only the current StoryMode's controls
 * (PRD → Editor: scenes and beats). "Story" means use the story's setting.
 */
export function SceneSettingsSheet({
  open,
  onClose,
  mode,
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
          label="Arrives with"
          value={settings.transition ?? "dissolve"}
          options={[
            { value: "dissolve", label: "Dissolve" },
            { value: "dip-to-black", label: "Dip to black" },
          ]}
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
            <span>Extra darkening</span>
            <span className="text-ink">{darkening}%</span>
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
          <p className="mt-1 type-ui-small text-ink-muted">
            For a bright photo. Text always stays readable; this only darkens
            more.
          </p>
        </div>

        <Segmented<PhoneTextPosition | Inherit>
          label="Text on phone"
          value={settings.textPosition?.phone ?? "story"}
          options={[
            { value: "story", label: "Story" },
            { value: "bottom", label: "Bottom" },
            { value: "center", label: "Center" },
            { value: "top", label: "Top" },
          ]}
          onChange={(phone) =>
            setPosition({ phone: phone === "story" ? undefined : phone })
          }
        />
        <Segmented<DesktopTextPosition | Inherit>
          label="Text on desktop"
          value={settings.textPosition?.desktop ?? "story"}
          options={[
            { value: "story", label: "Story" },
            { value: "left", label: "Left" },
            { value: "center", label: "Center" },
            { value: "right", label: "Right" },
          ]}
          onChange={(desktop) =>
            setPosition({ desktop: desktop === "story" ? undefined : desktop })
          }
        />

        {mode === "slide" ? (
          <Segmented<Pace | Inherit>
            label="Pace"
            value={settings.pace ?? "story"}
            options={[
              { value: "story", label: "Story" },
              { value: "typer", label: "Typer" },
              { value: "fade", label: "Fade" },
            ]}
            onChange={(pace) =>
              set({ pace: pace === "story" ? undefined : pace })
            }
          />
        ) : (
          <Segmented<"full" | "half">
            label="Photo on phone"
            value={settings.scroll?.phoneImage ?? "full"}
            options={[
              { value: "full", label: "Full screen" },
              { value: "half", label: "Top half" },
            ]}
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
