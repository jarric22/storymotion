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
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Image from "next/image";
import { useState } from "react";
import { inputClasses } from "@/components/editor/field";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ChevronLeftIcon, HandleIcon, PlusIcon } from "@/components/ui/icons";
import { RemoveButton } from "@/components/ui/RemoveButton";
import { SceneRow } from "@/components/ui/SceneRow";
import { Sheet } from "@/components/ui/Sheet";
import type { ImportPhoto } from "@/lib/import/docx";
import {
  entryBeats,
  entryPhoto,
  longSide,
  type PhotoEntry,
  SHARP_PX,
} from "@/lib/import/plan";
import type { ImportScene } from "@/lib/import/scenes";
import { DEFAULT_FOCAL } from "@/lib/story/types";
import { ImportScreen } from "./ImportScreen";

const handleClasses =
  "flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-ink-faint hover:text-ink focus-visible:outline-2 focus-visible:outline-accent active:cursor-grabbing";

const pad = (n: number) => String(n).padStart(2, "0");
const sizeLabel = (p: ImportPhoto) => `${p.width} × ${p.height}`;

/** The import's progress, shown in place of the list while it runs. */
export type ImportProgress =
  | { kind: "importing"; done: number; total: number }
  | { kind: "failed"; message: string; storyId?: string };

/**
 * The import's second full-screen step (DESIGN-SYSTEM.md → New story →
 * Photos): every photo in story order, as scene rows. Small ones are
 * flagged. Add photos takes many files at once: the ones that are the
 * originals of the document's photos swap in automatically (ORIGINAL), the
 * rest come in as NEW photo-only scenes, dragged into place. A row opens
 * its photo: compare a swap (and undo it), replace a photo by hand, or
 * remove an added one.
 */
export function ImportPhotos({
  title,
  onTitle,
  entries,
  onEntries,
  docPhotos,
  scenes,
  beatCount,
  skipped,
  notice,
  adding,
  onAdd,
  onReplace,
  onUnmatch,
  onRemove,
  progress,
  onBack,
  onImport,
  onOpenDraft,
  onRetry,
}: {
  title: string;
  onTitle: (title: string) => void;
  entries: PhotoEntry[];
  onEntries: (entries: PhotoEntry[]) => void;
  docPhotos: ImportPhoto[];
  scenes: ImportScene[];
  beatCount: number;
  /** Images in the document the browser couldn't read. */
  skipped: number;
  /** What the last Add photos did, e.g. "3 SWAPPED · 2 NEW". */
  notice: string | null;
  adding: boolean;
  onAdd: (files: File[]) => void;
  onReplace: (key: string, file: File) => void;
  onUnmatch: (key: string) => void;
  onRemove: (key: string) => void;
  progress: ImportProgress | null;
  onBack: () => void;
  onImport: () => void;
  onOpenDraft: (storyId: string) => void;
  onRetry: () => void;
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
  const importing = progress?.kind === "importing";
  const open = entries.find((e) => e.key === openKey);
  const openIndex = open ? entries.indexOf(open) : -1;

  return (
    <ImportScreen
      eyebrow="NEW STORY · PHOTOS"
      title={title}
      back={{
        label: "Back to how it reads",
        icon: <ChevronLeftIcon />,
        onClick: onBack,
        disabled: importing,
      }}
      actions={
        <Button onClick={onImport} disabled={importing || adding}>
          {importing ? "Importing…" : "Import"}
        </Button>
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-6">
          {progress?.kind === "importing" && (
            <p aria-live="polite" className="type-ui-body text-ink">
              {progress.done < progress.total
                ? `Adding photo ${progress.done + 1} of ${progress.total}…`
                : "Saving…"}
            </p>
          )}
          {progress?.kind === "failed" && (
            <div className="flex flex-col gap-3">
              <p role="alert" className="type-ui-body text-ink">
                {progress.message}
              </p>
              {progress.storyId ? (
                <Button onClick={() => onOpenDraft(progress.storyId!)}>
                  Open the draft
                </Button>
              ) : (
                <Button variant="secondary" onClick={onRetry}>
                  Back
                </Button>
              )}
            </div>
          )}

          <label className="flex flex-col gap-1.5 type-label text-ink-muted">
            Title
            <input
              className={inputClasses}
              value={title}
              maxLength={200}
              disabled={importing}
              onChange={(event) => onTitle(event.target.value)}
            />
          </label>

          <div className="flex flex-col gap-2">
            <label
              className={`${buttonClasses("secondary", "tool")} w-full gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${adding || importing ? "cursor-progress opacity-50" : "cursor-pointer"}`}
            >
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                disabled={adding || importing}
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
              {entries.length} {entries.length === 1 ? "PHOTO" : "PHOTOS"} ·{" "}
              {beatCount} {beatCount === 1 ? "BEAT" : "BEATS"}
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
              strategy={verticalListSortingStrategy}
            >
              <ol className="flex flex-col gap-3">
                {entries.map((entry, i) => (
                  <PhotoRow
                    key={entry.key}
                    entry={entry}
                    number={i + 1}
                    photo={entryPhoto(entry, docPhotos)}
                    words={entryBeats(entry, scenes)
                      .map((b) => b.text)
                      .join(" ")}
                    disabled={importing}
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

/** One photo in the list: a scene row, its words under it. */
function PhotoRow({
  entry,
  number,
  photo,
  words,
  disabled,
  onOpen,
}: {
  entry: PhotoEntry;
  number: number;
  photo: ImportPhoto;
  words: string;
  disabled: boolean;
  onOpen: () => void;
}) {
  // Only added photos move: the document's stay with their words.
  const movable = entry.kind === "added" && !disabled;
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
    // Every row is a place to drop; only added photos are picked up.
    disabled: { draggable: !movable, droppable: false },
  });
  const isSmall = longSide(photo) < SHARP_PX;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex flex-col gap-1 ${isDragging ? "relative z-10 opacity-80" : ""}`}
    >
      <SceneRow
        number={number}
        opens="Photo details"
        photoSrc={photo.url}
        photoAlt=""
        focal={DEFAULT_FOCAL}
        note={
          entry.kind === "added"
            ? "NEW"
            : entry.original
              ? "ORIGINAL"
              : undefined
        }
        attention={isSmall ? `SMALL · ${longSide(photo)}PX` : undefined}
        attentionDescription={isSmall ? "may look soft on desktop" : undefined}
        onOpen={onOpen}
        handle={
          movable ? (
            <button
              type="button"
              ref={setActivatorNodeRef}
              {...attributes}
              {...listeners}
              aria-label={`Move scene ${number}`}
              className={handleClasses}
            >
              <HandleIcon />
            </button>
          ) : undefined
        }
      />
      {words && (
        <p className="line-clamp-2 px-2 type-ui-small text-ink-muted">
          {words}
        </p>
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
