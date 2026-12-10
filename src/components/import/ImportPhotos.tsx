"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Image from "next/image";
import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ChevronLeftIcon, HandleIcon, PlusIcon } from "@/components/ui/icons";
import { RemoveButton } from "@/components/ui/RemoveButton";
import { Sheet } from "@/components/ui/Sheet";
import type { ImportPhoto } from "@/lib/import/docx";
import {
  entryPhoto,
  longSide,
  type PhotoEntry,
  SHARP_PX,
} from "@/lib/import/plan";
import { ImportScreen } from "./ImportScreen";

const pad = (n: number) => String(n).padStart(2, "0");
const sizeLabel = (p: ImportPhoto) => `${p.width} × ${p.height}`;
/** A small chip over a tile's photo: `bg`/80, `label-small`. */
const chip =
  "rounded-sm bg-bg/80 px-1.5 py-0.5 type-label-small backdrop-blur-sm";

/**
 * The import's second full-screen step (DESIGN-SYSTEM.md → New story →
 * Photos): just the photos, in story order, as a grid of tiles. Small ones
 * are flagged. Add photos takes many files at once: the ones that are the
 * originals of the document's photos swap in automatically (ORIGINAL), the
 * rest come in as NEW photo-only scenes, dragged into place. A tile opens
 * its photo: compare a swap (and undo it), replace a photo by hand, or
 * remove an added one. Words come next.
 */
export function ImportPhotos({
  title,
  entries,
  onEntries,
  docPhotos,
  skipped,
  notice,
  adding,
  onAdd,
  onReplace,
  onUnmatch,
  onRemove,
  onBack,
  onNext,
}: {
  title: string;
  entries: PhotoEntry[];
  onEntries: (entries: PhotoEntry[]) => void;
  docPhotos: ImportPhoto[];
  /** Images in the document the browser couldn't read. */
  skipped: number;
  /** What the last Add photos did, e.g. "3 SWAPPED · 2 NEW". */
  notice: string | null;
  adding: boolean;
  onAdd: (files: File[]) => void;
  onReplace: (key: string, file: File) => void;
  onUnmatch: (key: string) => void;
  onRemove: (key: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = entries.findIndex((e) => e.key === active.id);
    const to = entries.findIndex((e) => e.key === over.id);
    if (from < 0 || to < 0) return;
    onEntries(arrayMove(entries, from, to));
  };

  const small = entries.filter(
    (e) => longSide(entryPhoto(e, docPhotos)) < SHARP_PX
  ).length;
  const open = entries.find((e) => e.key === openKey);
  const openIndex = open ? entries.indexOf(open) : -1;

  return (
    <ImportScreen
      eyebrow="NEW STORY · 2 OF 3 · PHOTOS"
      title={title}
      back={{
        label: "Back to how it reads",
        icon: <ChevronLeftIcon />,
        onClick: onBack,
      }}
      actions={
        <Button onClick={onNext} disabled={adding}>
          Next
        </Button>
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
          <div className="flex flex-col gap-2">
            <label
              className={`${buttonClasses("secondary", "tool")} w-full gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent sm:max-w-xs ${adding ? "cursor-progress opacity-50" : "cursor-pointer"}`}
            >
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                disabled={adding}
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = "";
                  if (files.length) onAdd(files);
                }}
              />
              <PlusIcon />
              <span aria-live="polite">
                {adding ? "Matching…" : "Add photos"}
              </span>
            </label>
            {/* The counts, and what the last add did. SMALL: under
                SHARP_PX on the long side, soft full screen on desktop. */}
            <p className="type-label text-ink-muted">
              {entries.length} {entries.length === 1 ? "PHOTO" : "PHOTOS"}
              {small > 0 && (
                <span
                  className="text-attention"
                  title="Under 1600px: may look soft on desktop"
                >
                  {" "}
                  · {small} SMALL
                </span>
              )}
              {skipped > 0 && (
                <span title="Images in the document that couldn't be read">
                  {" "}
                  · {skipped} LEFT OUT
                </span>
              )}
            </p>
            {notice && (
              <p aria-live="polite" className="type-label text-ink">
                {notice}
              </p>
            )}
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onDragEnd}
          >
            <SortableContext
              items={entries.map((e) => e.key)}
              strategy={rectSortingStrategy}
            >
              <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {entries.map((entry, i) => (
                  <PhotoTile
                    key={entry.key}
                    entry={entry}
                    number={i + 1}
                    photo={entryPhoto(entry, docPhotos)}
                    onOpen={() => setOpenKey(entry.key)}
                  />
                ))}
              </ol>
            </SortableContext>
          </DndContext>
        </div>
      </div>

      {open && (
        <PhotoSheet
          entry={open}
          number={openIndex + 1}
          docPhotos={docPhotos}
          onClose={() => setOpenKey(null)}
          onReplace={(file) => onReplace(open.key, file)}
          onUnmatch={() => {
            onUnmatch(open.key);
            setOpenKey(null);
          }}
          onRemove={() => {
            onRemove(open.key);
            setOpenKey(null);
          }}
        />
      )}
    </ImportScreen>
  );
}

/**
 * One photo in the grid: 4:3, its scene number, ORIGINAL or NEW, and SMALL
 * (with its size) in `attention`. Tap to open it. Only NEW tiles move, by
 * their handle: the document's photos stay with their words.
 */
function PhotoTile({
  entry,
  number,
  photo,
  onOpen,
}: {
  entry: PhotoEntry;
  number: number;
  photo: ImportPhoto;
  onOpen: () => void;
}) {
  const movable = entry.kind === "added";
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: entry.key,
    // Every tile is a place to drop; only added photos are picked up.
    disabled: { draggable: !movable, droppable: false },
  });
  const isSmall = longSide(photo) < SHARP_PX;
  const tag =
    entry.kind === "added" ? "NEW" : entry.original ? "ORIGINAL" : null;
  const label = `SC ${pad(number)}`;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`relative ${isDragging ? "z-10 opacity-80" : ""}`}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${[label, tag, isSmall && `small, ${longSide(photo)}px`].filter(Boolean).join(", ")}. Photo details`}
        className="relative block aspect-[4/3] w-full overflow-hidden rounded-sm bg-bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Image
          src={photo.url}
          alt=""
          fill
          sizes="(min-width: 640px) 240px, 50vw"
          unoptimized
          className="object-cover"
        />
        <span className="absolute top-1.5 left-1.5 flex flex-wrap gap-1">
          <span className={`${chip} text-ink`}>{label}</span>
          {tag && <span className={`${chip} text-ink-muted`}>{tag}</span>}
        </span>
        {isSmall && (
          <span
            className={`absolute bottom-1.5 left-1.5 ${chip} text-attention`}
          >
            SMALL · {longSide(photo)}PX
          </span>
        )}
      </button>
      {movable && (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Move scene ${number}`}
          className="absolute top-1 right-1 flex size-9 cursor-grab touch-none items-center justify-center rounded-sm bg-bg/80 text-ink backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-accent active:cursor-grabbing"
        >
          <HandleIcon />
        </button>
      )}
    </li>
  );
}

/** A photo, large, in a sheet: full width, at its own shape. */
function Photo({ photo, caption }: { photo: ImportPhoto; caption: string }) {
  return (
    <figure className="flex min-w-0 flex-1 flex-col gap-1.5">
      <Image
        src={photo.url}
        alt=""
        width={photo.width}
        height={photo.height}
        unoptimized
        className="h-auto w-full rounded-sm bg-bg-sunken"
      />
      <figcaption className="type-label text-ink-muted">{caption}</figcaption>
    </figure>
  );
}

/**
 * A photo's sheet: a swap side by side (Not a match puts the original back
 * as a new photo after it); the document's own photo with Replace photo; an
 * added photo with Remove photo.
 */
function PhotoSheet({
  entry,
  number,
  docPhotos,
  onClose,
  onReplace,
  onUnmatch,
  onRemove,
}: {
  entry: PhotoEntry;
  number: number;
  docPhotos: ImportPhoto[];
  onClose: () => void;
  onReplace: (file: File) => void;
  onUnmatch: () => void;
  onRemove: () => void;
}) {
  const label = `SC ${pad(number)}`;
  return (
    <Sheet
      open
      onClose={onClose}
      title={entry.kind === "added" ? "New photo" : "Photo"}
      eyebrow={label}
    >
      {entry.kind === "added" ? (
        <div className="flex flex-col gap-4">
          <Photo photo={entry.photo} caption={sizeLabel(entry.photo)} />
          <RemoveButton
            label="Remove photo"
            confirmLabel={`Remove ${label}`}
            onRemove={onRemove}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex gap-3">
            <Photo
              photo={docPhotos[entry.index]}
              caption={`IN WORD · ${sizeLabel(docPhotos[entry.index])}`}
            />
            {entry.original && (
              <Photo
                photo={entry.original}
                caption={`ORIGINAL · ${sizeLabel(entry.original)}`}
              />
            )}
          </div>
          {entry.original ? (
            <Button variant="secondary" onClick={onUnmatch}>
              Not a match
            </Button>
          ) : (
            <label
              className={`${buttonClasses("secondary", "tool")} w-full cursor-pointer gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent`}
            >
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) onReplace(file);
                }}
              />
              Replace photo
            </label>
          )}
        </div>
      )}
    </Sheet>
  );
}
