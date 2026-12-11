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
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  ChevronLeftIcon,
  HandleIcon,
  PlusIcon,
  WordsAfterIcon,
  WordsBeforeIcon,
} from "@/components/ui/icons";
import { RemoveButton } from "@/components/ui/RemoveButton";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import type { PlannedScene } from "@/lib/import/plan";
import type { ImportBeat, Pairing } from "@/lib/import/scenes";
import { pad, SheetPhoto, sizeLabel, wordsGoTo } from "./ImportPhotos";
import { ImportScreen } from "./ImportScreen";

/** Where a photo's words sit in the document: before it, or after. */
const PAIRING_OPTIONS = [
  {
    value: "before" as const,
    label: "Before photo",
    icon: <WordsBeforeIcon />,
  },
  { value: "after" as const, label: "After photo", icon: <WordsAfterIcon /> },
];
/** A scene with more beats than this shows its first two, then its last. */
const SHOWN_BEATS = 4;

/** The import's progress, shown on the Mode step while it runs. */
export type ImportProgress =
  | { kind: "importing"; done: number; total: number }
  | { kind: "failed"; message: string; storyId?: string };

/**
 * The import's second step, Match (DESIGN-SYSTEM.md → New story → Match):
 * the story's structure, where the words show. Before photo · After photo
 * first (it re-pairs the document's photos live), then every scene as a
 * card, dragged into order by its handle. A + under each card adds photos
 * there as breathers; a new photo's card can Take words from the scene
 * before it, from the beat the writer picks.
 */
export function ImportWords({
  title,
  planned,
  pairing,
  onPairing,
  onReorder,
  onAddAt,
  onTake,
  onGiveBack,
  onRemove,
  onBack,
  onNext,
}: {
  title: string;
  planned: PlannedScene[];
  /** Null when the document had no photos (all its words are one scene). */
  pairing: Pairing | null;
  onPairing: (pairing: Pairing) => void;
  /** The scenes' keys in their new order. */
  onReorder: (keys: string[]) => void;
  /** Photos to add after this scene (-1: before the first). */
  onAddAt: (after: number, files: File[]) => void;
  /** An added photo takes these beats (by their place in the document). */
  onTake: (key: string, ats: number[]) => void;
  onGiveBack: (key: string) => void;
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
  const keys = planned.map((s) => s.entry.key);
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = keys.indexOf(String(active.id));
    const to = keys.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(keys, from, to));
  };
  const beatCount = planned.reduce((n, s) => n + s.beats.length, 0);
  const openIndex = planned.findIndex((s) => s.entry.key === openKey);
  const open = openIndex >= 0 ? planned[openIndex] : null;

  return (
    <ImportScreen
      step={2}
      title={title}
      back={{
        label: "Back to photos",
        icon: <ChevronLeftIcon />,
        onClick: onBack,
      }}
      actions={<Button onClick={onNext}>Next</Button>}
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-6">
          {pairing && (
            <div className="sm:max-w-sm">
              <Segmented<Pairing>
                label="Words"
                value={pairing}
                options={PAIRING_OPTIONS}
                onChange={onPairing}
              />
            </div>
          )}
          <p className="type-label text-ink-muted">
            {planned.length} {planned.length === 1 ? "SCENE" : "SCENES"} ·{" "}
            {beatCount} {beatCount === 1 ? "BEAT" : "BEATS"}
          </p>

          <div className="flex flex-col">
            <AddPhotos
              label="Add photos before SC 01"
              onFiles={(files) => onAddAt(-1, files)}
            />
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={onDragEnd}
            >
              <SortableContext
                items={keys}
                strategy={verticalListSortingStrategy}
              >
                <ol className="flex flex-col">
                  {planned.map((scene, i) => (
                    <SceneCard
                      key={scene.entry.key}
                      scene={scene}
                      number={i + 1}
                      onOpen={() => setOpenKey(scene.entry.key)}
                      addAfter={
                        <AddPhotos
                          label={`Add photos after SC ${pad(i + 1)}`}
                          onFiles={(files) => onAddAt(i, files)}
                        />
                      }
                    />
                  ))}
                </ol>
              </SortableContext>
            </DndContext>
          </div>
        </div>
      </div>

      {open && (
        <SceneSheet
          scene={open}
          number={openIndex + 1}
          before={openIndex > 0 ? planned[openIndex - 1] : null}
          wordsTo={wordsGoTo(planned, openIndex)}
          canRemove={planned.length > 1}
          onClose={() => setOpenKey(null)}
          onTake={(ats) => {
            onTake(open.entry.key, ats);
            setOpenKey(null);
          }}
          onGiveBack={() => onGiveBack(open.entry.key)}
          onRemove={() => {
            onRemove(open.entry.key);
            setOpenKey(null);
          }}
        />
      )}
    </ImportScreen>
  );
}

/**
 * The small round + between cards (as the Script's AddAfter): photos from
 * the camera roll or a folder, added there as breathers.
 */
function AddPhotos({
  label,
  onFiles,
}: {
  label: string;
  onFiles: (files: File[]) => void;
}) {
  return (
    <div className="flex justify-center py-1.5">
      <label
        aria-label={label}
        className="flex size-7 cursor-pointer items-center justify-center rounded-full border border-control text-ink-faint transition-colors hover:text-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent"
      >
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            if (files.length) onFiles(files);
          }}
        />
        <PlusIcon />
      </label>
    </div>
  );
}

/** A scene's words, three lines each; a heading in `ink`, semibold. */
function Beat({ beat }: { beat: ImportBeat }) {
  return (
    <p
      className={`line-clamp-3 type-ui-small ${beat.heading ? "font-semibold text-ink" : "text-ink-muted"}`}
    >
      {beat.text}
    </p>
  );
}

/**
 * A scene as it will import: its photo (4:3, 128px; 160px from `sm`)
 * beside its words, and its drag handle. Up to SHOWN_BEATS beats in full;
 * a longer scene shows its first two and its last, with the count between,
 * so its edges show. A new photo's card opens its sheet.
 */
function SceneCard({
  scene,
  number,
  onOpen,
  addAfter,
}: {
  scene: PlannedScene;
  number: number;
  onOpen: () => void;
  addAfter: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: scene.entry.key });
  const { beats } = scene;
  const added = scene.entry.kind === "added";
  const long = beats.length > SHOWN_BEATS;
  const label = `SC ${pad(number)}`;
  const note = [
    added && "NEW",
    beats.length
      ? `${beats.length} ${beats.length === 1 ? "BEAT" : "BEATS"}`
      : "PHOTO ONLY",
  ]
    .filter(Boolean)
    .join(" · ");

  const body = (
    <>
      <span className="relative aspect-[4/3] w-32 shrink-0 overflow-hidden rounded-sm bg-bg-sunken sm:w-40">
        <Image
          src={scene.photo.url}
          alt=""
          fill
          sizes="160px"
          unoptimized
          className="object-cover"
        />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5 py-0.5 text-left">
        <span className="type-label text-ink">
          {label} <span className="text-ink-muted">· {note}</span>
        </span>
        {long ? (
          <>
            <Beat beat={beats[0]} />
            <Beat beat={beats[1]} />
            <span className="type-label-small text-ink-faint">
              · · · {beats.length - 3} MORE · · ·
            </span>
            <Beat beat={beats[beats.length - 1]} />
          </>
        ) : (
          beats.map((b) => <Beat key={b.at} beat={b} />)
        )}
      </span>
    </>
  );

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex flex-col ${isDragging ? "relative z-10 opacity-80" : ""}`}
    >
      <div className="flex items-start gap-1 rounded-sm bg-surface p-2">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`${label}, ${note}. Scene photo`}
          className="flex min-w-0 flex-1 gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-accent"
        >
          {body}
        </button>
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Move ${label.toLowerCase()}`}
          className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-ink-faint hover:text-ink focus-visible:outline-2 focus-visible:outline-accent active:cursor-grabbing"
        >
          <HandleIcon />
        </button>
      </div>
      {addAfter}
    </li>
  );
}

/**
 * A scene's sheet: its photo, and for a new photo Take words (tap the beat
 * in the scene before where this scene should start: that beat and the
 * rest of that scene come here) or Give words back. Remove photo, saying
 * where the words go: a document photo's join the scene before (after,
 * when it's first); a new photo's taken words go back.
 */
function SceneSheet({
  scene,
  number,
  before,
  wordsTo,
  canRemove,
  onClose,
  onTake,
  onGiveBack,
  onRemove,
}: {
  scene: PlannedScene;
  number: number;
  before: PlannedScene | null;
  wordsTo: number | null;
  canRemove: boolean;
  onClose: () => void;
  onTake: (ats: number[]) => void;
  onGiveBack: () => void;
  onRemove: () => void;
}) {
  const label = `SC ${pad(number)}`;
  const added = scene.entry.kind === "added" ? scene.entry : null;
  return (
    <Sheet
      open
      onClose={onClose}
      title={added ? "New photo" : "Scene photo"}
      eyebrow={label}
    >
      <div className="flex flex-col gap-4">
        <SheetPhoto photo={scene.photo} caption={sizeLabel(scene.photo)} />
        {added?.claims?.length ? (
          <Button variant="secondary" onClick={onGiveBack}>
            Give words back
          </Button>
        ) : (
          added &&
          before &&
          before.beats.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="type-label text-ink-muted">
                Take words from SC {pad(number - 1)}: start here
              </p>
              <ol className="flex flex-col gap-1">
                {before.beats.map((beat, i) => (
                  <li key={beat.at}>
                    <button
                      type="button"
                      onClick={() =>
                        onTake(before.beats.slice(i).map((b) => b.at))
                      }
                      className="w-full rounded-sm bg-surface-alt px-3 py-2 text-left hover:bg-control focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <Beat beat={beat} />
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )
        )}
        {canRemove && (
          <RemoveButton
            label="Remove photo"
            confirmLabel={`Remove ${label}`}
            note={
              !scene.beats.length
                ? undefined
                : added
                  ? "Its words go back where they came from."
                  : wordsTo !== null
                    ? `Its words join SC ${pad(wordsTo + 1)}.`
                    : undefined
            }
            onRemove={onRemove}
          />
        )}
      </div>
    </Sheet>
  );
}
