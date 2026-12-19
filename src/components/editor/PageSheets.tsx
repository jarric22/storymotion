"use client";

import { PhotoSize } from "@/components/ui/PhotoSize";
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { RemoveButton } from "@/components/ui/RemoveButton";
import { FocalIcon, PlusIcon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/Sheet";
import type { StoryDraft } from "@/lib/story/draft";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import {
  type CoverPosition,
  coverPosition,
  DEFAULT_COVER_POSITION,
  type FocalPoint,
  type Media,
  type SceneSettings,
  type Song,
} from "@/lib/story/types";
import { inputClasses } from "./field";
import { type SongFound, SongSetting } from "./SongSetting";
import { TitlePositionPicker } from "./TitlePositionPicker";

/** A page's photo, full width, with Swap photo under it. */
function PagePhoto({
  photo,
  onSwapPhoto,
}: {
  photo: { src: string; alt: string; focal: FocalPoint };
  onSwapPhoto: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="relative aspect-[16/10] w-full overflow-hidden rounded-sm bg-bg-sunken">
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="(max-width: 448px) 100vw, 448px"
          className="object-cover"
          style={{ objectPosition: focalPosition(photo.focal) }}
        />
      </span>
      <Button variant="secondary" size="compact" onClick={onSwapPhoto}>
        Swap photo
      </Button>
    </div>
  );
}

/** "Remove section" / "Remove song" (trash-can confirmation). */
function RemovePage({
  what,
  canRemove = true,
  onRemove,
}: {
  what: string;
  /** False for a Live story's last page (readers need one). */
  canRemove?: boolean;
  onRemove: () => void;
}) {
  return (
    <div className="border-t border-control pt-5">
      <RemoveButton
        label={`Remove ${what}`}
        disabled={!canRemove}
        onRemove={onRemove}
      />
    </div>
  );
}

/**
 * The story's own title page: first in the script, always there. Its cover
 * photo and where the title sits. The title and byline themselves are
 * story-wide, in story settings.
 */
export function TitlePageSheet({
  open,
  onClose,
  draft,
  media,
  focalOf,
  onChange,
  onFocal,
  onAddCover,
}: {
  open: boolean;
  onClose: () => void;
  draft: StoryDraft;
  media: Media[];
  focalOf: (m: Media) => FocalPoint;
  onChange: (patch: Partial<StoryDraft>) => void;
  /** Set the cover photo's focal point. */
  onFocal: () => void;
  /** No photos yet: pick or upload the cover (the photo sheet). */
  onAddCover: () => void;
}) {
  const cover = coverPosition(draft);
  const coverMedia = media.find((m) => m.id === draft.coverMediaId);
  const setCover = (patch: Partial<CoverPosition>) =>
    onChange({
      settings: {
        ...draft.settings,
        cover: { textPosition: { ...cover, ...patch } },
      },
    });
  return (
    <Sheet open={open} onClose={onClose} title="Title page">
      <div className="flex flex-col gap-5">
        <fieldset>
          <legend className="sr-only">Cover photo</legend>
          {/* The label, with the cover's focal point beside it. */}
          <div className="-mr-2 mb-1 flex items-center justify-between">
            <span className="flex items-center gap-3">
              <span aria-hidden className="type-label text-ink-muted">
                Cover photo
              </span>
              {/* The cover's size, and whether it holds up full screen. */}
              {coverMedia && (
                <PhotoSize
                  width={coverMedia.width}
                  height={coverMedia.height}
                />
              )}
            </span>
            {coverMedia && (
              <button
                type="button"
                onClick={onFocal}
                aria-label="Cover photo's focal point"
                title="Focal point"
                className="flex size-11 cursor-pointer items-center justify-center rounded-md text-ink hover:bg-control focus-visible:outline-2 focus-visible:outline-accent"
              >
                <FocalIcon />
              </button>
            )}
          </div>
          {/* No photos yet (Write it here): add the cover here, or let the
              first scene's photo be it. */}
          {!media.length && (
            <div className="flex flex-col gap-2">
              <Button
                variant="secondary"
                size="tool"
                onClick={onAddCover}
                className="w-full gap-2"
              >
                <PlusIcon />
                Add a cover photo
              </Button>
              <p className="type-ui-small text-ink-muted">
                Or your first scene&apos;s photo becomes the cover.
              </p>
            </div>
          )}
          <div className="grid grid-cols-5 gap-2 empty:hidden">
            {media.map((m) => {
              const checked = draft.coverMediaId === m.id;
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
                    style={{ objectPosition: focalPosition(focalOf(m)) }}
                  />
                </label>
              );
            })}
          </div>
        </fieldset>
        <TitlePositionPicker value={cover} onChange={setCover} />
      </div>
    </Sheet>
  );
}

/** A section page: its label and title, its photo, where the title sits. */
export function SectionSheet({
  open,
  onClose,
  settings,
  photo,
  onChange,
  onSwapPhoto,
  canRemove,
  onRemove,
}: {
  open: boolean;
  onClose: () => void;
  settings: SceneSettings;
  photo: { src: string; alt: string; focal: FocalPoint };
  onChange: (settings: SceneSettings) => void;
  onSwapPhoto: () => void;
  /** False for a Live story's last page. */
  canRemove?: boolean;
  onRemove: () => void;
}) {
  const section = settings.section ?? { title: "" };
  const position = { ...DEFAULT_COVER_POSITION, ...settings.titlePosition };
  return (
    <Sheet open={open} onClose={onClose} title="Section">
      <div className="flex flex-col gap-5">
        <label className="flex flex-col gap-1.5 type-label text-ink-muted">
          Label
          <input
            className={inputClasses}
            value={section.label ?? ""}
            maxLength={100}
            placeholder="Part 2"
            onChange={(event) =>
              onChange({
                ...settings,
                section: { ...section, label: event.target.value || undefined },
              })
            }
          />
        </label>
        <label className="flex flex-col gap-1.5 type-label text-ink-muted">
          Title
          <input
            className={inputClasses}
            value={section.title}
            maxLength={300}
            autoFocus={!section.title}
            onChange={(event) =>
              onChange({
                ...settings,
                section: { ...section, title: event.target.value },
              })
            }
          />
        </label>
        <PagePhoto photo={photo} onSwapPhoto={onSwapPhoto} />
        <TitlePositionPicker
          value={position}
          onChange={(patch) =>
            onChange({ ...settings, titlePosition: { ...position, ...patch } })
          }
        />
        <RemovePage what="section" canRemove={canRemove} onRemove={onRemove} />
      </div>
    </Sheet>
  );
}

/**
 * A song page: its song (found from a link). It sits on the photo before
 * it, so there's no photo to choose.
 */
export function SongSheet({
  open,
  onClose,
  storyId,
  song,
  found,
  onSong,
  canRemove,
  onRemove,
}: {
  open: boolean;
  onClose: () => void;
  /** False for a Live story's last page. */
  canRemove?: boolean;
  storyId: string;
  song: Song | undefined;
  /** What the lookup that just made this page said. */
  found?: SongFound;
  /** Applied to the latest draft (a lookup can take seconds). */
  onSong: (song: Song, found?: SongFound) => void;
  /** Left out while the song is still being found (nothing to remove). */
  onRemove?: () => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Song">
      <div className="flex flex-col gap-5">
        <SongSetting
          storyId={storyId}
          song={song}
          found={found}
          onChange={onSong}
        />
        {onRemove && (
          <RemovePage what="song" canRemove={canRemove} onRemove={onRemove} />
        )}
      </div>
    </Sheet>
  );
}
