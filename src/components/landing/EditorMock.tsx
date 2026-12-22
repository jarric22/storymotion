import Image from "next/image";
import {
  ChevronLeftIcon,
  DesktopIcon,
  FocalIcon,
  HandleIcon,
  PanelIcon,
  PhoneIcon,
  PhotoIcon,
  PlayIcon,
  PlusIcon,
  SettingsIcon,
} from "@/components/ui/icons";
import { ColorBars } from "@/components/ui/ColorBars";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import type { FeaturedScene, FeaturedStory } from "@/lib/story/featured";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";

/** The editor is drawn at a laptop's size (CSS px), then scaled. */
export const EDITOR = { w: 1280, h: 800 };

function Photo({
  scene,
  sizes,
  className = "",
}: {
  scene: FeaturedScene;
  sizes: string;
  className?: string;
}) {
  return (
    <span className={`relative block overflow-hidden ${className}`}>
      <Image
        src={mediaUrl(scene.storagePath)}
        alt=""
        fill
        sizes={sizes}
        className="object-cover"
        style={{
          objectPosition: focalPosition({ x: scene.focalX, y: scene.focalY }),
        }}
      />
    </span>
  );
}

/**
 * The desktop editor, as a picture (DESIGN-SYSTEM.md → Landing → How it
 * works): the phone story open on its first scene, drawn at 1280 × 800 and
 * scaled to `width`. The header (back, title, scenes · SAVED, the screen
 * and panel buttons, Publish), the Script (title page, song, SC 01 picked
 * with its beat, SC 02 with its beats), the preview (the scene on a
 * desktop screen) and the scene's settings. Decorative: nothing in it
 * works.
 */
export function EditorMock({
  story,
  width,
}: {
  story: FeaturedStory;
  width: number;
}) {
  const scale = width / EDITOR.w;
  const [first, second] = story.scenes;
  const font = BEAT_FONTS[story.beatFont];
  if (!first) return null;

  return (
    <div
      aria-hidden
      className="relative overflow-hidden"
      style={{ width, height: EDITOR.h * scale }}
    >
      <div
        className={`${font.variable} absolute top-0 left-0 flex origin-top-left flex-col bg-bg text-ink`}
        style={{
          width: EDITOR.w,
          height: EDITOR.h,
          transform: `scale(${scale})`,
        }}
      >
        <ColorBars />
        {/* The header. */}
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-border px-5">
          <span className="text-ink-soft [&_svg]:size-5">
            <ChevronLeftIcon />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate type-display-header">{story.title}</p>
            <p className="type-label-small text-ink-muted">
              {story.scenes.length} SCENES ·{" "}
              <span className="text-saved">SAVED</span>
            </p>
          </div>
          <span className="flex items-center gap-1 text-ink-soft [&_svg]:size-5">
            <span className="p-2">
              <PhoneIcon />
            </span>
            <span className="rounded-sm bg-control p-2 text-ink">
              <DesktopIcon />
            </span>
            <span className="p-2 text-accent">
              <PanelIcon />
            </span>
            <span className="p-2">
              <SettingsIcon />
            </span>
            <span className="p-2">
              <PlayIcon />
            </span>
          </span>
          <span className="rounded-sm bg-ink px-4 py-2 type-ui-button text-on-ink">
            Publish
          </span>
        </div>

        <div className="flex min-h-0 flex-1">
          {/* The Script. */}
          <div className="flex w-[360px] shrink-0 flex-col gap-2 overflow-hidden border-r border-border px-4 pt-3">
            <ScriptRow scene={first} label="TITLE PAGE" detail={story.title} />
            {story.song && (
              <div className="flex items-center gap-3 rounded-sm bg-surface p-2">
                <span className="relative size-10 shrink-0 overflow-hidden rounded-sm bg-control">
                  {story.song.artworkPath && (
                    <Image
                      src={mediaUrl(story.song.artworkPath)}
                      alt=""
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  )}
                </span>
                <p className="truncate type-label text-ink-muted">
                  <span className="text-ink">SONG</span> ·{" "}
                  {story.song.title.toUpperCase()}
                </p>
              </div>
            )}
            <Plus />
            <ScriptRow
              scene={first}
              label={`SC 01 · ${first.lines.length} BT`}
              picked
              handle
            />
            <Beats lines={first.lines.slice(0, 1)} />
            <Plus />
            {second && (
              <>
                <ScriptRow
                  scene={second}
                  label={`SC 02 · ${second.lines.length} BT`}
                  handle
                />
                <Beats lines={second.lines.slice(0, 2)} />
              </>
            )}
          </div>

          {/* The preview: the scene on a desktop screen. */}
          <div className="flex min-w-0 flex-1 items-center justify-center bg-bg-sunken p-6">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md shadow-float">
              <div className="absolute inset-0">
                <Photo scene={first} sizes="560px" className="size-full" />
              </div>
              <div className="absolute inset-0 bg-linear-to-r from-scrim/80 via-scrim/40 to-transparent" />
              <p
                className={`absolute top-1/2 left-8 max-w-[45%] -translate-y-1/2 ${font.family} text-[17px] leading-[1.45] text-ink text-shadow-beat`}
              >
                {first.lines[0]}
              </p>
            </div>
          </div>

          {/* The scene's settings. */}
          <div className="flex w-[300px] shrink-0 flex-col gap-5 border-l border-border px-5 pt-5">
            <div>
              <p className="type-display-title">Scene 1</p>
              <p className="mt-1 type-label text-ink-muted">
                SC 01 · {first.lines.length} BT · SLIDE
              </p>
            </div>
            <span className="flex gap-4 text-ink-soft [&_svg]:size-5">
              <PhotoIcon />
              <FocalIcon />
            </span>
            <div>
              <p className="flex justify-between type-label text-ink-muted">
                DARKEN PHOTO <span className="text-ink">78</span>
              </p>
              <span className="relative mt-3 block h-1.5 rounded-full bg-control">
                <span className="absolute inset-y-0 left-0 w-[78%] rounded-full bg-accent" />
                <span className="absolute top-1/2 left-[78%] size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent" />
              </span>
            </div>
            <div>
              <p className="type-label text-ink-muted">TEXT POSITION</p>
              <div className="mt-3 flex items-end gap-4">
                <PositionPicker wide={false} />
                <PositionPicker wide />
              </div>
            </div>
            <div>
              <p className="type-label text-ink-muted">PACE</p>
              <div className="mt-3 grid grid-cols-2 rounded-sm bg-surface p-1 type-ui-small">
                <span className="rounded-sm bg-control py-2 text-center">
                  Typer
                </span>
                <span className="py-2 text-center text-ink-muted">Beat</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScriptRow({
  scene,
  label,
  detail,
  picked = false,
  handle = false,
}: {
  scene: FeaturedScene;
  label: string;
  detail?: string;
  picked?: boolean;
  handle?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-3 rounded-sm bg-surface p-2 ${picked ? "outline-2 outline-accent" : ""}`}
    >
      <Photo
        scene={scene}
        sizes="56px"
        className="h-10 w-14 shrink-0 rounded-sm"
      />
      <p className="min-w-0 flex-1 truncate type-label">
        {detail ? (
          <>
            {label}{" "}
            <span className="text-ink-muted">· {detail.toUpperCase()}</span>
          </>
        ) : (
          label
        )}
      </p>
      {handle && (
        <span className="text-ink-faint [&_svg]:size-4">
          <HandleIcon />
        </span>
      )}
    </div>
  );
}

function Beats({ lines }: { lines: string[] }) {
  return (
    <div className="ml-3 flex flex-col gap-3 border-l border-border py-1 pl-4">
      {lines.map((line, i) => (
        <p key={i} className="line-clamp-3 type-script-beat text-ink-soft">
          {line}
        </p>
      ))}
    </div>
  );
}

function Plus() {
  return (
    <span className="mx-auto flex size-7 items-center justify-center rounded-full border border-control text-ink-faint [&_svg]:size-3.5">
      <PlusIcon />
    </span>
  );
}

/** A position picker: a screen's shape with nine dots, the middle left
 * one picked. */
function PositionPicker({ wide }: { wide: boolean }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <span
        className={`grid grid-cols-3 place-items-center rounded-md border border-border-strong ${wide ? "h-16 w-24" : "h-24 w-14"}`}
      >
        {Array.from({ length: 9 }, (_, i) => (
          <span
            key={i}
            className={
              i === 3
                ? "h-1 w-3 rounded-full bg-accent"
                : "size-1 rounded-full bg-ink-faint"
            }
          />
        ))}
      </span>
      <span className="type-label-small text-ink-muted">
        {wide ? "DESKTOP" : "PHONE"}
      </span>
    </div>
  );
}
