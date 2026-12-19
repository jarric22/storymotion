"use client";

import { TuningMark } from "@/components/ui/TuningMark";
import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import Image from "next/image";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ChevronLeftIcon, CloseIcon, PlusIcon } from "@/components/ui/icons";
import { useFileDrop } from "@/hooks/useFileDrop";
import type { Placement } from "@/lib/import/scratch";
import type { ImportBlock } from "@/lib/import/scenes";
import type { ImportPhoto } from "@/lib/import/source";
import { pad } from "./ImportPhotos";
import { IMPORT_COLUMN, ImportScreen, SCRATCH_STEPS } from "./ImportScreen";
import { InlineText } from "@/components/story/InlineText";
import { plainText } from "@/lib/story/inline";

/** A small chip over a photo: `bg`/80, `label-small`. */
const chip =
  "rounded-sm bg-bg/80 px-1.5 py-0.5 type-label-small backdrop-blur-sm";

const TRAY = "tray";
const gapId = (gap: number) => `gap-${gap}`;

/**
 * Bring it all in's Place step (DESIGN-SYSTEM.md → New story → Bring
 * it all in): the words as beats, the photos in a tray below. Drag a
 * photo into the space before a beat and a scene starts there with that
 * photo; drag it back to the tray to take it out. Or tap a photo, then
 * Place here. The space above the first beat needs one (the first scene,
 * and the cover). Photos left in the tray join the story in no scene. A
 * line can be removed here (✕); photos stay with their words, and one whose
 * line went is marked MOVED.
 */
export function ScratchPlace({
  title,
  words,
  photos,
  placed,
  onPlace,
  onRemoveBeat,
  adding,
  notice,
  onAdd,
  onStep,
  onBack,
  onNext,
}: {
  title: string;
  /** The beats, in order (text blocks). */
  words: ImportBlock[];
  /** Every photo picked, in the order picked. */
  photos: ImportPhoto[];
  placed: Placement[];
  /** Place a photo before beat `gap`, or back in the tray (null). */
  onPlace: (photo: ImportPhoto, gap: number | null) => void;
  /** Delete a beat (its line). */
  onRemoveBeat: (index: number) => void;
  /** More photos are being read. */
  adding: boolean;
  /** What the last add couldn't do, e.g. "1 COULDN'T BE READ…". */
  notice: string | null;
  /** More photos, dropped or picked here: they join the tray. */
  onAdd: (files: File[]) => void;
  onStep: (step: number) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [dragging, setDragging] = useState<ImportPhoto | null>(null);
  /** Photos dropped anywhere on the step (finding you need another while
   * placing): they join the tray, as on Photos. */
  const fileDrop = useFileDrop({
    accepting: !adding,
    onFiles: (files) => {
      if (files.length) onAdd(files);
    },
  });
  const busy = adding || fileDrop.reading;
  /** Tapped, to place with Place here (no drag needed). */
  const [selected, setSelected] = useState<ImportPhoto | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  const byUrl = new Map(photos.map((p) => [p.url, p]));
  // Story order (by gap, ties in the order placed), for scene numbers.
  const ordered = [...placed].sort((a, b) => a.gap - b.gap);
  const sceneOf = new Map(ordered.map((p, i) => [p.photo, i + 1]));
  // Photos added here (placing showed one missing) lead the tray, newest
  // first: they're about to be placed. The batch from Photos keeps its
  // order after them.
  const [firstBatch] = useState(() => new Set(photos));
  const unplaced = photos.filter((p) => !sceneOf.has(p));
  const tray = [
    ...unplaced.filter((p) => !firstBatch.has(p)).reverse(),
    ...unplaced.filter((p) => firstBatch.has(p)),
  ];
  const at = (gap: number) => ordered.filter((p) => p.gap === gap);
  const started = at(0).length > 0;
  const choosing = !!dragging || !!selected;

  const place = (photo: ImportPhoto, gap: number | null) => {
    onPlace(photo, gap);
    setSelected(null);
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDragging(null);
    const photo = byUrl.get(String(active.id));
    if (!photo || !over) return;
    const target = String(over.id);
    place(photo, target === TRAY ? null : Number(target.slice(4)));
  };

  const gap = (n: number) => (
    <Gap
      key={gapId(n)}
      gap={n}
      first={n === 0}
      choosing={choosing}
      onPlaceHere={selected ? () => place(selected, n) : undefined}
    >
      {at(n).map(({ photo, moved }) => (
        <PhotoChip
          key={photo.url}
          photo={photo}
          label={`SC ${pad(sceneOf.get(photo) ?? 0)}`}
          moved={moved}
          selected={selected === photo}
          onSelect={() => setSelected(selected === photo ? null : photo)}
          onRemove={() => place(photo, null)}
        />
      ))}
    </Gap>
  );

  return (
    <div className="contents" {...fileDrop.props}>
      {fileDrop.dragging && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-3 z-[60] flex items-center justify-center rounded-md border-2 border-dashed border-accent bg-bg-sunken/85"
        >
          <p className="type-display-page text-ink">Drop your photos</p>
        </div>
      )}
      <ImportScreen
        step={2}
        steps={SCRATCH_STEPS}
        onStep={onStep}
        title={title}
        heading="Place Photos"
        lead="Drag each photo to where its scene starts, or tap a photo, then Place here. One goes above your first line."
        back={{
          label: "Back to Text",
          icon: <ChevronLeftIcon />,
          onClick: onBack,
        }}
        actions={
          <Button size="compact" onClick={onNext} disabled={!started}>
            Next
          </Button>
        }
        controls={
          <p className="type-label text-ink-muted">
            {placed.length} OF {photos.length} PLACED
            {tray.length > 0 && placed.length > 0
              ? " · THE REST WAIT IN THE EDITOR"
              : ""}
            {notice ? ` · ${notice}` : ""}
          </p>
        }
      >
        <DndContext
          sensors={sensors}
          onDragStart={({ active }) => {
            setSelected(null);
            setDragging(byUrl.get(String(active.id)) ?? null);
          }}
          onDragCancel={() => setDragging(null)}
          onDragEnd={onDragEnd}
        >
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ol className={`${IMPORT_COLUMN} flex flex-col pt-2 pb-8`}>
              {words.map((word, n) => (
                <li key={n} className="flex flex-col">
                  {gap(n)}
                  <div className="flex items-start gap-1 rounded-sm bg-surface py-1 pr-1 pl-3">
                    <p className="line-clamp-3 min-w-0 flex-1 py-1 whitespace-pre-line type-ui-small text-ink-muted">
                      {word.kind === "text" ? (
                        <InlineText text={word.text} />
                      ) : null}
                    </p>
                    {/* Trim a line here (a chapter break, an old caption):
                      photos stay with their words. */}
                    <button
                      type="button"
                      onClick={() => onRemoveBeat(n)}
                      aria-label={`Remove "${word.kind === "text" ? plainText(word.text).slice(0, 40) : ""}"`}
                      title="Remove this line"
                      className="flex size-8 shrink-0 items-center justify-center rounded-sm text-ink-faint hover:bg-control hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <CloseIcon />
                    </button>
                  </div>
                </li>
              ))}
              <li>{gap(words.length)}</li>
            </ol>
          </div>

          <Tray choosing={!!dragging}>
            {tray.length ? (
              tray.map((photo) => (
                <PhotoChip
                  key={photo.url}
                  photo={photo}
                  selected={selected === photo}
                  onSelect={() =>
                    setSelected(selected === photo ? null : photo)
                  }
                />
              ))
            ) : (
              <p className="type-label text-ink-faint">EVERY PHOTO IS PLACED</p>
            )}
            {/* More photos, from here (phones too): they join the tray. */}
            <label
              className={`flex aspect-[4/3] w-28 shrink-0 flex-col items-center justify-center gap-1 rounded-sm border border-dashed border-border-strong text-ink-muted transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${busy ? "cursor-progress opacity-50" : "cursor-pointer hover:border-ink-faint hover:text-ink"}`}
            >
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                aria-label="Add photos"
                disabled={busy}
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = "";
                  if (files.length) onAdd(files);
                }}
              />
              {busy ? <TuningMark /> : <PlusIcon />}
              <span aria-live="polite" className="type-label-small">
                {busy ? "ADDING…" : "ADD"}
              </span>
            </label>
          </Tray>

          <DragOverlay>
            {dragging && (
              <span className="relative block aspect-[4/3] w-28 overflow-hidden rounded-sm shadow-float">
                <Image
                  src={dragging.url}
                  alt=""
                  fill
                  sizes="112px"
                  unoptimized
                  className="object-cover"
                />
              </span>
            )}
          </DragOverlay>
        </DndContext>
      </ImportScreen>
    </div>
  );
}

/**
 * The space before a beat (or after the last): its placed photos, and a
 * place to drop one. Empty, it's a thin line until a photo is being
 * dragged or chosen; the first is always shown ("Drag a photo here").
 */
function Gap({
  gap,
  first,
  choosing,
  onPlaceHere,
  children,
}: {
  gap: number;
  first: boolean;
  choosing: boolean;
  onPlaceHere?: () => void;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: gapId(gap) });
  const empty = !Array.isArray(children) || children.length === 0;
  const open = choosing || (first && empty);
  return (
    <div
      ref={setNodeRef}
      className={`flex flex-wrap items-center gap-2 rounded-sm transition-colors ${
        open
          ? `my-2 min-h-14 border border-dashed p-2 ${isOver ? "border-accent bg-accent/10" : "border-border-strong"}`
          : empty
            ? "min-h-3"
            : "my-2"
      }`}
    >
      {children}
      {onPlaceHere ? (
        <Button variant="secondary" onClick={onPlaceHere}>
          Place here
        </Button>
      ) : (
        open &&
        empty && (
          <span className="type-label text-ink-faint">
            {first ? "DRAG A PHOTO HERE TO START" : "DROP TO START A SCENE"}
          </span>
        )
      )}
    </div>
  );
}

/** The tray along the bottom: photos not placed; drop one here to take it
 * out of the story's scenes. */
function Tray({
  choosing,
  children,
}: {
  choosing: boolean;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: TRAY });
  return (
    <div
      ref={setNodeRef}
      className={`shrink-0 border-t border-border pb-[env(safe-area-inset-bottom)] transition-colors ${isOver ? "bg-accent/10" : choosing ? "bg-surface" : "bg-bg"}`}
    >
      <div className={`${IMPORT_COLUMN} flex flex-col gap-2 py-3`}>
        <p className="type-label text-ink-muted">PHOTOS</p>
        <div className="flex min-h-[84px] items-center gap-2 overflow-x-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * A photo to drag (or tap to choose): 4:3, 112px. Placed, it shows its
 * scene number and a ✕ that puts it back in the tray.
 */
function PhotoChip({
  photo,
  label,
  moved = false,
  selected,
  onSelect,
  onRemove,
}: {
  photo: ImportPhoto;
  label?: string;
  /** Its line was deleted, so it moved to the next: worth a look. */
  moved?: boolean;
  selected: boolean;
  onSelect: () => void;
  onRemove?: () => void;
}) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: photo.url,
  });
  return (
    <span className={`relative shrink-0 ${isDragging ? "opacity-30" : ""}`}>
      <button
        ref={setNodeRef}
        type="button"
        {...listeners}
        {...attributes}
        onClick={onSelect}
        aria-pressed={selected}
        // The browser's own image drag would take over the gesture.
        onDragStart={(event) => event.preventDefault()}
        aria-label={`${label ?? "Photo"}${moved ? ", moved" : ""}. Drag to place, or tap to choose`}
        className={`relative block aspect-[4/3] w-28 touch-none overflow-hidden rounded-sm bg-bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${selected ? "outline-2 outline-offset-2 outline-accent" : ""}`}
      >
        <Image
          src={photo.url}
          alt=""
          fill
          sizes="112px"
          unoptimized
          draggable={false}
          className="object-cover"
        />
        {label && (
          <span className={`absolute top-1 left-1 ${chip} text-ink`}>
            {label}
          </span>
        )}
        {moved && (
          <span className={`absolute bottom-1 left-1 ${chip} text-attention`}>
            MOVED
          </span>
        )}
      </button>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Take ${label} out`}
          className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-bg/80 text-ink backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-accent"
        >
          <CloseIcon />
        </button>
      )}
    </span>
  );
}
