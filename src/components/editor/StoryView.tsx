"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { SceneStage } from "@/components/scene/SceneStage";
import { SectionPage } from "@/components/story/SectionPage";
import { SoundtrackCard } from "@/components/story/SoundtrackCard";
import { StoryCover } from "@/components/story/StoryCover";
import { ChevronLeftIcon, PlayIcon, SettingsIcon } from "@/components/ui/icons";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { getMedia } from "@/lib/story/media";
import {
  scrollBlockClasses,
  scrollColumnClasses,
  textBlockClasses,
  textFrameClasses,
} from "@/lib/story/text-layout";
import {
  type Beat,
  sceneKind,
  sceneTextPosition,
  type Story,
} from "@/lib/story/types";

/**
 * Where the Story view is: the title page (`scene` -1), or a page in the
 * sequence and, in Slide, a beat on it.
 */
export interface StoryPlace {
  scene: number;
  beat: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The next page (Slide: beat by beat; Scroll: scene by scene). */
function step(story: Story, at: StoryPlace, by: 1 | -1): StoryPlace {
  const slide = story.mode === "slide";
  const beats = (i: number) =>
    slide ? Math.max(1, story.scenes[i]?.beats.length ?? 1) : 1;
  if (by === 1) {
    if (at.scene >= 0 && at.beat < beats(at.scene) - 1) {
      return { scene: at.scene, beat: at.beat + 1 };
    }
    return at.scene < story.scenes.length - 1
      ? { scene: at.scene + 1, beat: 0 }
      : at;
  }
  if (at.scene < 0) return at;
  if (at.beat > 0) return { scene: at.scene, beat: at.beat - 1 };
  if (at.scene === 0) return { scene: -1, beat: 0 };
  return { scene: at.scene - 1, beat: beats(at.scene - 1) - 1 };
}

/**
 * The editor's Story view (DESIGN-SYSTEM.md → Story view): the reader with
 * a quiet edit layer. The real stage (photos, darkening, dissolves) moves a
 * page at a time, never on its own; tapping the words edits them in place,
 * in the story's font. Title, section and song pages open their sheets.
 * Splitting, merging and new scenes stay in the Script.
 */
export function StoryView({
  story,
  at,
  onMove,
  onBeatText,
  onOpenTitle,
  onOpenPage,
  onPlay,
}: {
  /** The story as drafted. */
  story: Story;
  at: StoryPlace;
  onMove: (at: StoryPlace) => void;
  onBeatText: (beatId: string, text: string) => void;
  onOpenTitle: () => void;
  /** Settings for a page in the sequence (scene, section or song). */
  onOpenPage: (sceneId: string) => void;
  /** Preview from here (`null`: from the title page). */
  onPlay: (from: StoryPlace | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const onTitle = at.scene < 0;
  const scene = onTitle ? null : story.scenes[at.scene];
  const kind = scene ? sceneKind(scene) : null;
  const slide = story.mode === "slide";
  const font = story.settings.beatFont;
  const beat =
    scene && slide ? (scene.beats[at.beat] as Beat | undefined) : undefined;

  const go = (by: 1 | -1) => {
    setEditing(false);
    onMove(step(story, at, by));
  };

  // ← → move between pages, unless the words are being edited.
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight") goRef.current(1);
      else if (e.key === "ArrowLeft") goRef.current(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // A swipe moves a page too.
  const swipeFrom = useRef<number | null>(null);

  const label = onTitle
    ? "TITLE PAGE"
    : kind === "song"
      ? "SONG"
      : kind === "section"
        ? "SECTION"
        : `SC ${pad(
            story.scenes
              .slice(0, at.scene + 1)
              .filter((s) => sceneKind(s) === "scene").length
          )}${
            !scene?.beats.length
              ? " · BREATHER"
              : slide
                ? ` · BT ${at.beat + 1}/${scene.beats.length}`
                : ""
          }`;

  const openSettings = () => {
    if (scene) onOpenPage(scene.id);
    else onOpenTitle();
  };
  const position = scene ? sceneTextPosition(story, scene) : null;
  const coverIsFirstPhoto = story.scenes[0]?.mediaId === story.coverMediaId;
  const firstSong =
    !!scene &&
    story.scenes.slice(0, at.scene).every((s) => sceneKind(s) !== "scene");

  return (
    <div
      className={`${BEAT_FONTS[font].variable} fixed inset-x-0 bottom-0 overflow-hidden bg-bg-sunken select-none`}
      style={{ top: "var(--sheet-top, 0px)" }}
      onTouchStart={(e) => {
        swipeFrom.current = editing ? null : e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const from = swipeFrom.current;
        swipeFrom.current = null;
        if (from === null) return;
        const dx = e.changedTouches[0].clientX - from;
        if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
      }}
    >
      <SceneStage
        story={story}
        index={Math.max(0, at.scene)}
        hideScrim={onTitle || kind === "section"}
      >
        {/* The title page, its own darkening and title. */}
        <StoryCover
          story={story}
          visible={onTitle}
          coverMedia={
            coverIsFirstPhoto ? undefined : getMedia(story, story.coverMediaId)
          }
          reducedMotion={false}
          prompt={false}
        />
        {scene && kind === "section" && (
          <SectionPage story={story} scene={scene} visible />
        )}
        {/* Slide: the beat on screen, editable in place. */}
        {scene && kind === "scene" && slide && beat && position && (
          <EditableBeat
            key={beat.id}
            beat={beat}
            font={font}
            position={position}
            editing={editing}
            onEdit={() => setEditing(true)}
            onDone={() => setEditing(false)}
            onText={(text) => onBeatText(beat.id, text)}
          />
        )}
        {/* Scroll: the scene's paragraphs, each editable, in its column. */}
        {scene && kind === "scene" && !slide && position && (
          <div className="absolute inset-0 overflow-y-auto pt-16 pb-28">
            <div className={scrollColumnClasses(position)}>
              <div className={scrollBlockClasses(position)}>
                {scene.beats.map((b) => (
                  <EditableParagraph
                    key={b.id}
                    beat={b}
                    familyClass={BEAT_FONTS[font].family}
                    onFocus={() => setEditing(true)}
                    onBlur={() => setEditing(false)}
                    onText={(text) => onBeatText(b.id, text)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </SceneStage>

      {scene && kind === "song" && scene.settings.song && (
        <div className="pointer-events-none absolute inset-0">
          <SoundtrackCard
            song={scene.settings.song}
            visible
            ready={false}
            preferred={null}
            onPutItOn={() => {}}
            onChangeApp={() => {}}
            onBegin={() => {}}
            first={firstSong}
          />
        </div>
      )}

      {/* Title, section and song pages: tapping them opens their sheet. */}
      {(onTitle || kind === "section" || kind === "song") && (
        <button
          type="button"
          onClick={openSettings}
          aria-label={`${label.toLowerCase()} settings`}
          className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
        />
      )}

      {/* Slide: edge zones, narrow, so the words in the middle stay
          tappable. (Scroll's paragraphs run edge to edge: bar or swipe.) */}
      {slide && (
        <>
          <button
            type="button"
            aria-label="Previous page"
            onClick={() => go(-1)}
            className="absolute inset-y-0 left-0 z-20 w-[15%] cursor-w-resize focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
          />
          <button
            type="button"
            aria-label="Next page"
            onClick={() => go(1)}
            className="absolute inset-y-0 right-0 z-20 w-[15%] cursor-e-resize focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
          />
        </>
      )}

      {/* Where you are, and what you can do here. */}
      <div className="absolute inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        <div className="flex w-full max-w-md items-center gap-1 rounded-md border border-control bg-surface/90 p-1 shadow-float backdrop-blur-sm">
          <button
            type="button"
            aria-label="Previous page"
            onClick={() => go(-1)}
            className="flex size-11 items-center justify-center rounded-sm text-ink hover:bg-control focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ChevronLeftIcon />
          </button>
          <p className="min-w-0 flex-1 truncate text-center type-label text-ink">
            {label}
          </p>
          <button
            type="button"
            aria-label="Next page"
            onClick={() => go(1)}
            className="flex size-11 items-center justify-center rounded-sm text-ink hover:bg-control focus-visible:outline-2 focus-visible:outline-accent [&_svg]:rotate-180"
          >
            <ChevronLeftIcon />
          </button>
          <button
            type="button"
            aria-label="Settings for this page"
            onClick={openSettings}
            className="flex size-11 items-center justify-center rounded-sm text-ink hover:bg-control focus-visible:outline-2 focus-visible:outline-accent"
          >
            <SettingsIcon />
          </button>
          <button
            type="button"
            aria-label="Preview from here"
            onClick={() => onPlay(onTitle ? null : at)}
            className="flex size-11 items-center justify-center rounded-sm text-ink hover:bg-control focus-visible:outline-2 focus-visible:outline-accent"
          >
            <PlayIcon />
          </button>
        </div>
      </div>
    </div>
  );
}

/** Grow a textarea with its text, like the words it replaces. */
function useAutoHeight(
  ref: React.RefObject<HTMLTextAreaElement | null>,
  text: string,
  active = true
) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !active) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [ref, text, active]);
}

/**
 * Slide: a beat as the reader shows it (same font, size, position and
 * darkening), which becomes a textarea when tapped (DESIGN-SYSTEM.md →
 * EditableBeat). Shown whole: no typing animation while editing.
 */
function EditableBeat({
  beat,
  font,
  position,
  editing,
  onEdit,
  onDone,
  onText,
}: {
  beat: Beat;
  font: Story["settings"]["beatFont"];
  position: ReturnType<typeof sceneTextPosition>;
  editing: boolean;
  onEdit: () => void;
  onDone: () => void;
  onText: (text: string) => void;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  useAutoHeight(field, beat.text, editing);
  useEffect(() => {
    if (!editing) return;
    const el = field.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [editing]);

  const heading = beat.settings.style === "heading";
  const { className, wideClassName } = heading
    ? {
        className: "type-display-section",
        wideClassName: "md:type-display-section-wide",
      }
    : BEAT_FONTS[font];
  const textClasses = `${textBlockClasses(position)} ${className} ${wideClassName} text-ink text-shadow-beat`;

  return (
    <div className={`${textFrameClasses(position)} pointer-events-none`}>
      {editing ? (
        <textarea
          ref={field}
          aria-label="Beat text"
          value={beat.text}
          rows={1}
          onChange={(e) => onText(e.target.value)}
          onBlur={onDone}
          onKeyDown={(e) => {
            if (e.key === "Escape") field.current?.blur();
          }}
          className={`${textClasses} pointer-events-auto resize-none overflow-hidden rounded-sm bg-transparent outline-1 outline-offset-4 outline-accent select-text`}
        />
      ) : (
        <p
          role="button"
          tabIndex={0}
          aria-label={`Edit beat: ${beat.text}`}
          onClick={onEdit}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onEdit();
            }
          }}
          className={`${textClasses} pointer-events-auto cursor-text whitespace-pre-line focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-accent`}
        >
          {beat.text || " "}
        </p>
      )}
    </div>
  );
}

/** Scroll: one paragraph of the essay, editable in place. */
function EditableParagraph({
  beat,
  familyClass,
  onFocus,
  onBlur,
  onText,
}: {
  beat: Beat;
  familyClass: string;
  onFocus: () => void;
  onBlur: () => void;
  onText: (text: string) => void;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  useAutoHeight(field, beat.text);
  const heading = beat.settings.style === "heading";
  return (
    <textarea
      ref={field}
      aria-label={heading ? "Heading" : "Paragraph"}
      value={beat.text}
      rows={1}
      onChange={(e) => onText(e.target.value)}
      onFocus={onFocus}
      onBlur={onBlur}
      className={`mb-6 block w-full resize-none overflow-hidden rounded-sm bg-transparent text-ink text-shadow-beat outline-offset-4 select-text focus:outline-1 focus:outline-accent ${
        heading
          ? "type-display-section md:type-display-section-wide"
          : `${familyClass} type-essay md:type-essay-wide`
      }`}
    />
  );
}
