"use client";

import { useDroppable } from "@dnd-kit/core";
import type { Mark } from "@/lib/story/inline";
import { MarkedField } from "./MarkedField";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { HandleIcon } from "@/components/ui/icons";
import { SceneRow } from "@/components/ui/SceneRow";
import { mediaUrl } from "@/lib/story/media";
import { sceneWords, wordsLabel } from "@/lib/story/words";
import {
  type Beat,
  type FocalPoint,
  type Media,
  type Scene,
  sceneKind,
  type StoryMode,
} from "@/lib/story/types";

const handleClasses =
  "flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-ink-faint hover:text-ink focus-visible:outline-2 focus-visible:outline-accent active:cursor-grabbing";

/**
 * One item in the script: a scene (its SceneRow header, drag to reorder,
 * tap for settings, and its beats indented on a hairline), or a section or
 * song page (just its row: SECTION or SONG and its title). The script always
 * uses `script-beat`, never the story's font (DESIGN-SYSTEM.md → SceneRow).
 */
export function ScriptScene({
  scene,
  mode,
  number,
  media,
  focal,
  attention,
  attentionDescription,
  selected,
  activeBeatId,
  registerField,
  onOpenSettings,
  onBeatFocus,
  onBeatChange,
  onCursor,
  fontMarks,
  onWrite,
  onRemoveBeat,
  addBelowBeat,
  addAfter,
}: {
  scene: Scene;
  mode: StoryMode;
  number: number;
  media: Media;
  focal: FocalPoint;
  attention?: string;
  attentionDescription?: string;
  selected: boolean;
  activeBeatId: string | null;
  registerField: (beatId: string, el: HTMLTextAreaElement | null) => void;
  onOpenSettings: () => void;
  onBeatFocus: (beatId: string) => void;
  onBeatChange: (beatId: string, text: string) => void;
  onCursor: (beatId: string, at: number, end: number, text?: string) => void;
  /** Which marks the story's font can show (a heading takes none). */
  fontMarks: Record<Mark, boolean>;
  /** An empty scene: start writing its first beat. */
  onWrite: () => void;
  /** A blank beat backspaced: remove it. */
  onRemoveBeat: (beatId: string) => void;
  /** The "+" under the selected beat (not the last): adds between beats. */
  addBelowBeat?: { beatId: string; node: ReactNode };
  /** The "+" under the item (AddAfter). */
  addAfter: ReactNode;
}) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `scene:${scene.id}` });
  const count = scene.beats.length;
  const kind = sceneKind(scene);
  const song = scene.settings.song;
  const name =
    kind === "song"
      ? "Song"
      : kind === "section"
        ? "Section"
        : `Scene ${number}`;

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
      }}
      className={`flex flex-col gap-0.5 ${isDragging ? "relative z-10 opacity-80" : ""}`}
    >
      <SceneRow
        number={number}
        label={kind === "scene" ? undefined : name.toUpperCase()}
        opens={kind === "scene" ? "Scene settings" : `${name} settings`}
        // A song shows its cover art; a page without one, its photo.
        photoSrc={
          song?.artworkPath
            ? mediaUrl(song.artworkPath)
            : mediaUrl(media.storagePath)
        }
        photoAlt={media.alt}
        focal={song?.artworkPath ? { x: 0.5, y: 0.5 } : focal}
        note={
          kind === "song"
            ? song
              ? `${song.title} · ${song.artist}`
              : "no song yet"
            : kind === "section"
              ? [scene.settings.section?.label, scene.settings.section?.title]
                  .filter(Boolean)
                  .join(" · ") || "untitled"
              : // Slide counts beats (taps); Scroll counts words.
                !count
                ? "breather"
                : mode === "slide"
                  ? `${count} BT`
                  : wordsLabel(sceneWords(scene))
        }
        attention={attention}
        attentionDescription={attentionDescription}
        selected={selected}
        onOpen={onOpenSettings}
        handle={
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Move ${name.toLowerCase()}`}
            className={handleClasses}
          >
            <HandleIcon />
          </button>
        }
      />
      {kind === "scene" && (
        <SortableContext
          items={scene.beats.map((b) => `beat:${b.id}`)}
          strategy={verticalListSortingStrategy}
        >
          {count ? (
            <ol>
              {scene.beats.map((beat, index) => (
                <ScriptBeat
                  key={beat.id}
                  addBelow={
                    addBelowBeat?.beatId === beat.id
                      ? addBelowBeat.node
                      : undefined
                  }
                  beat={beat}
                  label={`Scene ${number}, beat ${index + 1}`}
                  active={beat.id === activeBeatId}
                  registerField={registerField}
                  onFocus={() => onBeatFocus(beat.id)}
                  onChange={(text) => onBeatChange(beat.id, text)}
                  onCursor={(at, end, text) => onCursor(beat.id, at, end, text)}
                  marks={
                    beat.settings.style === "heading"
                      ? { bold: false, italic: false }
                      : fontMarks
                  }
                  onRemove={() => onRemoveBeat(beat.id)}
                />
              ))}
            </ol>
          ) : (
            <EmptyScene sceneId={scene.id} onWrite={onWrite} />
          )}
        </SortableContext>
      )}
      {addAfter}
    </li>
  );
}

/**
 * A scene with no text: reads like a blank beat ("Write a beat"); tap to
 * write its first one, or leave it and the photo holds on its own (a
 * breather). Still takes a dragged beat.
 */
function EmptyScene({
  sceneId,
  onWrite,
}: {
  sceneId: string;
  onWrite: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `drop:${sceneId}` });
  return (
    <button
      type="button"
      ref={setNodeRef}
      onClick={onWrite}
      // Looks like the beat field it turns into: the same iOS size too.
      data-field-text
      className={`ml-[22px] cursor-text border-l py-2 pl-3.5 text-left type-script-beat focus-visible:outline-2 focus-visible:outline-accent ${isOver ? "border-accent text-accent" : "border-control text-ink-faint"}`}
    >
      Write a beat
    </button>
  );
}

function ScriptBeat({
  beat,
  addBelow,
  label,
  active,
  registerField,
  onFocus,
  onChange,
  onCursor,
  onRemove,
  marks,
}: {
  beat: Beat;
  /** The "+" under it, while it's selected (AddAfter). */
  addBelow?: ReactNode;
  label: string;
  active: boolean;
  registerField: (beatId: string, el: HTMLTextAreaElement | null) => void;
  onFocus: () => void;
  onChange: (text: string) => void;
  /** The selection moved (a caret: `end` is `at`); with the new text
   * when it just changed (the draft hasn't caught up yet). */
  onCursor: (at: number, end: number, text?: string) => void;
  onRemove: () => void;
  /** Which marks this beat may take (the font's; none for a heading). */
  marks: Record<Mark, boolean>;
}) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `beat:${beat.id}` });
  const field = useRef<HTMLTextAreaElement | null>(null);

  // Grow with the text, so the script reads like a page, not boxes.
  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [beat.text]);
  // ...and again when its width changes. Hidden (the phone's Story view
  // keeps the Script on the page, hidden), a beat edited there measures 0
  // tall, so it's measured again as the Script comes back (0 wide, then
  // full width); a turned phone rewraps it too. Width only: its own height
  // changing isn't a reason.
  useEffect(() => {
    const el = field.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      if (!width) return;
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const heading = beat.settings.style === "heading";

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
      }}
      className={`ml-[22px] flex flex-col ${isDragging ? "relative z-10 bg-surface opacity-90" : ""}`}
    >
      <div className="flex items-stretch">
        <div
          className={`min-w-0 flex-1 py-1 pl-3.5 ${active ? "border-l-2 border-accent" : "border-l border-control"}`}
        >
          {heading && (
            <span className="block pt-1 type-label text-ink-muted">
              Heading
            </span>
          )}
          {/* Bold and italic markers show faintly (`MarkedField`). */}
          <MarkedField
            ref={(el) => {
              field.current = el;
              registerField(beat.id, el);
            }}
            aria-label={label}
            value={beat.text}
            rows={1}
            placeholder="Write a beat"
            onFocus={onFocus}
            onChange={(event) => {
              onChange(event.target.value);
              onCursor(
                event.target.selectionStart,
                event.target.selectionEnd,
                event.target.value
              );
            }}
            onSelect={(event) =>
              onCursor(
                event.currentTarget.selectionStart,
                event.currentTarget.selectionEnd
              )
            }
            onKeyDown={(event) => {
              // Backspace in a blank beat removes it, as in any editor.
              if (event.key === "Backspace" && beat.text === "") {
                event.preventDefault();
                onRemove();
              }
            }}
            marks={marks}
            onFormatted={(text, start, end) => {
              onChange(text);
              onCursor(start, end, text);
            }}
            fieldClassName={`py-1 type-script-beat ${heading ? "font-semibold" : ""}`}
            colorClassName={active ? "text-ink" : "text-ink-soft"}
            textareaClassName="resize-none overflow-hidden bg-transparent outline-none placeholder:text-ink-faint"
          />
        </div>
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Move ${label.toLowerCase()}`}
          className={`${handleClasses} self-start`}
        >
          <HandleIcon />
        </button>
      </div>
      {/* Between this beat and the next: the scene's line runs on past it. */}
      {addBelow && <div className="border-l border-control">{addBelow}</div>}
    </li>
  );
}
