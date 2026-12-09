"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useLayoutEffect, useRef } from "react";
import { HandleIcon, PlusIcon } from "@/components/ui/icons";
import { SceneRow } from "@/components/ui/SceneRow";
import { mediaUrl } from "@/lib/story/media";
import { sceneWords, wordsLabel } from "@/lib/story/words";
import type {
  Beat,
  FocalPoint,
  Media,
  Scene,
  StoryMode,
} from "@/lib/story/types";

const handleClasses =
  "flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-ink-faint hover:text-ink focus-visible:outline-2 focus-visible:outline-accent active:cursor-grabbing";

/**
 * One scene in the script: its SceneRow header (drag to reorder, tap for
 * settings) and its beats indented on a hairline (DESIGN-SYSTEM.md →
 * SceneRow). The script always uses `script-beat`, never the story's font.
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
  onWrite,
  onRemoveBeat,
  onAddAfter,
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
  onCursor: (beatId: string, at: number) => void;
  /** An empty scene: start writing its first beat. */
  onWrite: () => void;
  /** A blank beat backspaced: remove it. */
  onRemoveBeat: (beatId: string) => void;
  /** The "+" under the scene: a new, empty scene right after it. */
  onAddAfter: () => void;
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
        photoSrc={mediaUrl(media.storagePath)}
        photoAlt={media.alt}
        focal={focal}
        // Slide counts beats (taps); Scroll counts words.
        note={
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
            aria-label={`Move scene ${number}`}
            className={handleClasses}
          >
            <HandleIcon />
          </button>
        }
      />
      <SortableContext
        items={scene.beats.map((b) => `beat:${b.id}`)}
        strategy={verticalListSortingStrategy}
      >
        {count ? (
          <ol>
            {scene.beats.map((beat, index) => (
              <ScriptBeat
                key={beat.id}
                beat={beat}
                label={`Scene ${number}, beat ${index + 1}`}
                active={beat.id === activeBeatId}
                registerField={registerField}
                onFocus={() => onBeatFocus(beat.id)}
                onChange={(text) => onBeatChange(beat.id, text)}
                onCursor={(at) => onCursor(beat.id, at)}
                onRemove={() => onRemoveBeat(beat.id)}
              />
            ))}
          </ol>
        ) : (
          <EmptyScene sceneId={scene.id} onWrite={onWrite} />
        )}
      </SortableContext>
      <div className="flex justify-center py-1">
        <button
          type="button"
          onClick={onAddAfter}
          aria-label={`New scene after scene ${number}`}
          className="flex size-7 cursor-pointer items-center justify-center rounded-full border border-control text-ink-faint transition-colors hover:border-border-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-accent [&_svg]:size-4"
        >
          <PlusIcon />
        </button>
      </div>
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
      className={`ml-[22px] cursor-text border-l py-2 pl-3.5 text-left type-script-beat focus-visible:outline-2 focus-visible:outline-accent ${isOver ? "border-accent text-accent" : "border-control text-ink-faint"}`}
    >
      Write a beat
    </button>
  );
}

function ScriptBeat({
  beat,
  label,
  active,
  registerField,
  onFocus,
  onChange,
  onCursor,
  onRemove,
}: {
  beat: Beat;
  label: string;
  active: boolean;
  registerField: (beatId: string, el: HTMLTextAreaElement | null) => void;
  onFocus: () => void;
  onChange: (text: string) => void;
  onCursor: (at: number) => void;
  onRemove: () => void;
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

  const heading = beat.settings.style === "heading";

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
      }}
      className={`ml-[22px] flex items-stretch ${isDragging ? "relative z-10 bg-surface opacity-90" : ""}`}
    >
      <div
        className={`min-w-0 flex-1 py-1 pl-3.5 ${active ? "border-l-2 border-accent" : "border-l border-control"}`}
      >
        {heading && (
          <span className="block pt-1 type-label-small text-ink-muted">
            Heading
          </span>
        )}
        <textarea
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
            onCursor(event.target.selectionStart);
          }}
          onSelect={(event) => onCursor(event.currentTarget.selectionStart)}
          onKeyDown={(event) => {
            // Backspace in a blank beat removes it, as in any editor.
            if (event.key === "Backspace" && beat.text === "") {
              event.preventDefault();
              onRemove();
            }
          }}
          className={`block w-full resize-none overflow-hidden bg-transparent py-1 type-script-beat outline-none placeholder:text-ink-faint ${active ? "text-ink" : "text-ink-soft"} ${heading ? "font-semibold" : ""}`}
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
    </li>
  );
}
