"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { InlineText } from "@/components/story/InlineText";
import { MarkedField } from "./MarkedField";
import { plainText } from "@/lib/story/inline";
import { SceneStage } from "@/components/scene/SceneStage";
import { SectionPage } from "@/components/story/SectionPage";
import { SoundtrackCard } from "@/components/story/SoundtrackCard";
import { StoryCover } from "@/components/story/StoryCover";
import {
  ContrastIcon,
  FocalIcon,
  MusicIcon,
  PhotoIcon,
  PlayIcon,
  ScriptViewIcon,
  SettingsIcon,
} from "@/components/ui/icons";
import { DarknessSlider } from "./DarknessSlider";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { focalPosition } from "@/lib/story/focal";
import { getCover, getMedia, isLocalPhoto, mediaUrl } from "@/lib/story/media";
import { ColorBars } from "@/components/ui/ColorBars";
import {
  scrollBlockClasses,
  scrollColumnClasses,
  textBlockClasses,
  textFrameClasses,
} from "@/lib/story/text-layout";
import {
  type Beat,
  type CoverPosition,
  coverDesktopCell,
  coverPhoneCell,
  coverTextPosition,
  type Horizontal,
  type Placement,
  sceneKind,
  sceneTextPosition,
  sectionTextPosition,
  type Story,
  type TextPosition,
  type Vertical,
  type Screen,
} from "@/lib/story/types";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useNoOverscroll } from "@/hooks/useNoOverscroll";

/**
 * Where the Story view is: the title page (`scene` -1), or a page in the
 * sequence and, in Slide, a beat on it.
 */
export interface StoryPlace {
  scene: number;
  beat: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

const barButton =
  "flex size-11 shrink-0 items-center justify-center rounded-sm text-ink hover:bg-control aria-pressed:text-accent focus-visible:outline-2 focus-visible:outline-accent disabled:text-ink-faint disabled:hover:bg-transparent";

const ROWS: Vertical[] = ["top", "center", "bottom"];
const COLS: Horizontal[] = ["left", "center", "right"];
/** A beat filling more than this share of the room for words is LONG. */
const CROWDED = 0.7;
/** How far a press moves before it's a drag rather than a tap. */
const DRAG_PX = 6;

/** What can be dragged: a scene's words (9 places) or a title (3). */
type DragTarget = "beat" | "title";

/** The place under a point: a grid cell, or one of a title's three. */
function cellAt(
  rect: DOMRect,
  x: number,
  y: number,
  target: DragTarget,
  screen: Screen
): Placement {
  const third = (n: number, size: number) =>
    Math.min(2, Math.max(0, Math.floor((n / size) * 3)));
  const v = ROWS[third(y - rect.top, rect.height)];
  const h = COLS[third(x - rect.left, rect.width)];
  if (target === "beat") return { v, h };
  return screen === "phone" ? coverPhoneCell(v) : coverDesktopCell(h);
}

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
  onOpenPage,
  onPlay,
  onScenePosition,
  onTitlePosition,
  onSectionPosition,
  onBack,
  onStorySettings,
  look,
  embedded = false,
  readOnly = false,
  screen: forcedScreen,
}: {
  /** The story as drafted. */
  story: Story;
  at: StoryPlace;
  onMove: (at: StoryPlace) => void;
  onBeatText: (beatId: string, text: string) => void;
  /** Settings for a page in the sequence (scene, section or song). */
  onOpenPage: (sceneId: string) => void;
  /** Preview from here (`null`: from the title page). */
  onPlay: (from: StoryPlace | null) => void;
  /** A scene's words dropped on a cell, for this screen. */
  onScenePosition: (sceneId: string, screen: Screen, cell: Placement) => void;
  /** The title page's title dropped on one of its places. */
  onTitlePosition: (patch: Partial<CoverPosition>) => void;
  /** A section's title dropped on one of its places. */
  onSectionPosition: (sceneId: string, patch: Partial<CoverPosition>) => void;
  /** The floating back button: back to the Script. */
  onBack: () => void;
  onStorySettings: () => void;
  /** The look of the scene on screen: its darkness and photo. */
  look: {
    /** Its darkness (0–100, or the automatic one), and the slider's range. */
    darkness: (sceneId: string) => {
      value: number | undefined;
      auto: number;
      min: number;
    };
    onDarkness: (sceneId: string, value: number | undefined) => void;
    /** Swap the photo, or set its focal point: a scene's or section's
     * (by id), or the title page's cover ("cover"). */
    onPhoto: (sceneId: string) => void;
    onFocal: (sceneId: string) => void;
    /** The Script's own long-beat rule (fonts for short lines). */
    tooLongForFont: (text: string) => boolean;
  };
  /**
   * Inside the desktop editor's device frame: fills the frame, not the
   * screen, without the strip, toolbar and back button (the editor's
   * panels have those jobs).
   */
  embedded?: boolean;
  /**
   * A preview, not an editor (the import's mode preview): the words can't
   * be edited or dragged, and a tap anywhere moves through the story.
   */
  readOnly?: boolean;
  /** The screen it shows (the frame's), in place of the window's. */
  screen?: Screen;
}) {
  const [editing, setEditing] = useState(false);
  /** The darkness slider, open over the bottom of the photo. */
  const [darkening, setDarkening] = useState(false);
  /** The beat on screen fills most of the room for words on this screen. */
  const [crowded, setCrowded] = useState(false);
  /** The overlay bars: tap the photo to hide or show them. */
  useNoOverscroll(!embedded);
  const windowScreen: Screen = useIsDesktop() ? "desktop" : "phone";
  const screen = forcedScreen ?? windowScreen;
  const root = useRef<HTMLDivElement>(null);

  // Dragging words to a new place: they (and the darkening) jump to the
  // cell under the finger as it moves, and stay where they're let go.
  const [drag, setDrag] = useState<{
    target: DragTarget;
    cell: Placement;
  } | null>(null);
  /** The press in progress, and the place the words would land now. */
  const press = useRef<{
    x: number;
    y: number;
    moved: boolean;
    cell?: Placement;
  } | null>(null);
  /** A drag just ended: swallow the click it would make. */
  const justDragged = useRef(false);
  /** The bars show unless hidden by a tap or a drag in progress. */
  const barsShown = !drag;
  const onTitle = at.scene < 0;
  const scene = onTitle ? null : story.scenes[at.scene];
  const kind = scene ? sceneKind(scene) : null;
  const slide = story.mode === "slide";
  const font = story.settings.beatFont;
  const beat =
    scene && slide ? (scene.beats[at.beat] as Beat | undefined) : undefined;

  const go = (by: 1 | -1) => {
    setEditing(false);
    setDarkening(false);
    onMove(step(story, at, by));
  };

  // ← → move between pages, unless the words are being edited, a field
  // or control has the keys, or a sheet is open over the stage.
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (
        e.defaultPrevented ||
        t instanceof HTMLTextAreaElement ||
        t instanceof HTMLInputElement ||
        t instanceof HTMLSelectElement ||
        (t instanceof HTMLElement && t.isContentEditable) ||
        document.querySelector("dialog[open]")
      ) {
        return;
      }
      if (e.key === "ArrowRight") goRef.current(1);
      else if (e.key === "ArrowLeft") goRef.current(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /**
   * A tap moves through the story as in the reader: the left 30% goes
   * back, the rest goes forward. A keyboard press (no pointer, `detail` 0)
   * goes forward. While a beat is being edited, a tap just finishes it.
   */
  const tapAt = (e: React.MouseEvent) => {
    if (editing) {
      setEditing(false);
      return;
    }
    const rect = root.current?.getBoundingClientRect();
    if (e.detail === 0 || !rect) return go(1);
    go(e.clientX - rect.left < rect.width * 0.3 ? -1 : 1);
  };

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
  // Too long for the screen (or for a short-lines font): split it in the
  // Script. Measured on the real layout, so it holds for any font and size.
  const long =
    !!beat && kind === "scene" && (crowded || look.tooLongForFont(beat.text));

  // The toolbar's photo tools: a scene's or section's photo, the title
  // page's cover; on a song page the photo button picks the song instead.
  const photoTarget = onTitle
    ? "cover"
    : scene && (kind === "scene" || kind === "section")
      ? scene.id
      : null;
  const savedPosition = scene ? sceneTextPosition(story, scene) : null;
  // While dragging, this screen's place is the cell under the finger.
  const placed = (base: TextPosition, target: DragTarget) =>
    drag?.target === target ? { ...base, [screen]: drag.cell } : base;
  const position = savedPosition && placed(savedPosition, "beat");
  const coverPosition = placed(coverTextPosition(story), "title");
  const sectionPosition =
    scene && kind === "section"
      ? placed(sectionTextPosition(scene), "title")
      : undefined;
  // The scene rail keeps clear of the words: at the top while they sit
  // centre or bottom on this screen, at the bottom while they sit on top.
  const textV = (
    onTitle
      ? coverPosition
      : kind === "section"
        ? sectionPosition
        : kind === "scene"
          ? position
          : null
  )?.[screen].v;
  const onScene = scene && kind === "scene" ? scene : null;
  const railEdge = textV === "top" ? "bottom" : "top";

  // Pressing words tells a tap (edit, or open settings) from a drag to a
  // place: past DRAG_PX the words follow the finger from cell to cell.
  const dragDown = (e: React.PointerEvent) => {
    if (editing) return;
    press.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const dragMove = (target: DragTarget, e: React.PointerEvent) => {
    const p = press.current;
    const rect = root.current?.getBoundingClientRect();
    if (!p || !rect) return;
    // The press ended somewhere we didn't hear about: no button, no drag.
    if (e.buttons === 0) {
      press.current = null;
      setDrag(null);
      return;
    }
    if (!p.moved) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < DRAG_PX) return;
      p.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const cell = cellAt(rect, e.clientX, e.clientY, target, screen);
    p.cell = cell;
    setDrag({ target, cell });
  };
  const dragUp = (target: DragTarget) => {
    const p = press.current;
    press.current = null;
    // The press's own record: the screen may not have caught up yet.
    const cell = p?.cell;
    if (!p?.moved || !cell) return;
    justDragged.current = true;
    if (target === "beat" && scene) onScenePosition(scene.id, screen, cell);
    else {
      const patch: Partial<CoverPosition> =
        screen === "phone" ? { phone: cell.v } : { desktop: cell.h };
      if (scene) onSectionPosition(scene.id, patch);
      else onTitlePosition(patch);
    }
    setDrag(null);
  };
  const dragCancel = () => {
    press.current = null;
    setDrag(null);
  };
  /** Run a tap's action, unless the press ended a drag. */
  const afterTap = (action: () => void) => {
    if (justDragged.current) {
      justDragged.current = false;
      return;
    }
    action();
  };
  const coverIsFirstPhoto = story.scenes[0]?.mediaId === story.coverMediaId;
  const firstSong =
    !!scene &&
    story.scenes.slice(0, at.scene).every((s) => sceneKind(s) !== "scene");

  return (
    <div
      className={`${BEAT_FONTS[font].variable} ${embedded ? "absolute" : "fixed z-40"} inset-0 touch-manipulation overflow-hidden overscroll-none bg-bg-sunken select-none`}
    >
      {/* The stage: the whole screen, as readers see it. */}
      <div
        className="absolute inset-0 overflow-hidden"
        ref={root}
        // A new press: whatever the last drag swallowed is done with (a
        // drag on a touch screen ends with no click to clear it).
        onPointerDownCapture={() => {
          justDragged.current = false;
        }}
        // Tapping the photo moves through the story, as in the reader
        // (the words, bars and buttons do their own thing).
        onClick={(e) => {
          if (justDragged.current) return;
          if (
            (e.target as Element).closest("button, textarea, a, [role=button]")
          ) {
            return;
          }
          tapAt(e);
        }}
      >
        <SceneStage
          story={story}
          index={Math.max(0, at.scene)}
          hideScrim={onTitle || kind === "section"}
          // The darkening follows the words while they're dragged.
          textPosition={kind === "scene" && position ? position : undefined}
        >
          {/* The title page, its own darkening and title. */}
          <StoryCover
            story={story}
            visible={onTitle}
            coverMedia={coverIsFirstPhoto ? undefined : getCover(story)}
            reducedMotion={false}
            prompt={false}
            position={coverPosition}
          />
          {scene && kind === "section" && (
            <SectionPage
              story={story}
              scene={scene}
              visible
              position={sectionPosition}
            />
          )}
          {/* Slide: the beat on screen, editable in place. */}
          {scene && kind === "scene" && slide && beat && position && (
            <EditableBeat
              key={beat.id}
              beat={beat}
              font={font}
              position={position}
              editing={editing}
              readOnly={readOnly}
              onCrowded={setCrowded}
              drag={{
                onPointerDown: dragDown,
                onPointerMove: (e) => dragMove("beat", e),
                onPointerUp: () => dragUp("beat"),
                onPointerCancel: dragCancel,
              }}
              onEdit={() => afterTap(() => setEditing(true))}
              onDone={() => setEditing(false)}
              onText={(text) => onBeatText(beat.id, text)}
            />
          )}
          {/* Scroll: the scene's paragraphs, each editable, in its column. */}
          {scene && kind === "scene" && !slide && position && (
            <div className="absolute inset-0 overflow-y-auto pt-16 pb-28">
              <div className={scrollColumnClasses(position)}>
                <div className={scrollBlockClasses(position)}>
                  {scene.beats.map((b) =>
                    readOnly ? (
                      <p
                        key={b.id}
                        className={`mb-6 whitespace-pre-line text-ink text-shadow-beat ${paragraphClasses(b, BEAT_FONTS[font].family)}`}
                      >
                        <InlineText
                          text={b.text}
                          italic={
                            b.settings.style !== "heading" &&
                            BEAT_FONTS[font].italic
                          }
                          bold={
                            b.settings.style !== "heading" &&
                            BEAT_FONTS[font].bold
                          }
                        />
                      </p>
                    ) : (
                      <EditableParagraph
                        key={b.id}
                        beat={b}
                        familyClass={BEAT_FONTS[font].family}
                        fontMarks={BEAT_FONTS[font]}
                        onFocus={() => setEditing(true)}
                        onBlur={() => setEditing(false)}
                        onText={(text) => onBeatText(b.id, text)}
                      />
                    )
                  )}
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

        {/* Title, section and song pages: a tap moves on, as in the
          reader; dragging a title moves it between its three places. Their
          settings are in the toolbar (and the Script). */}
        {(onTitle || kind === "section" || kind === "song") && (
          <button
            type="button"
            onClick={(e) => afterTap(() => tapAt(e))}
            {...(kind === "song" || readOnly
              ? {}
              : {
                  onPointerDown: dragDown,
                  onPointerMove: (e: React.PointerEvent) =>
                    dragMove("title", e),
                  onPointerUp: () => dragUp("title"),
                  onPointerCancel: dragCancel,
                })}
            aria-label={`${label.toLowerCase()}: next page`}
            className={`absolute inset-0 z-10 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent ${kind === "song" || readOnly ? "" : "touch-none"}`}
          />
        )}

        {/* While dragging: the places, with the one under the finger lit. */}
        {drag && (
          <div
            aria-hidden
            className={`pointer-events-none absolute inset-0 z-20 grid gap-1 p-1 ${
              drag.target === "beat"
                ? "grid-cols-3 grid-rows-3"
                : screen === "phone"
                  ? "grid-rows-3"
                  : "grid-cols-3"
            }`}
          >
            {(drag.target === "beat"
              ? ROWS.flatMap((v) => COLS.map((h) => ({ v, h })))
              : screen === "phone"
                ? ROWS.map(coverPhoneCell)
                : COLS.map(coverDesktopCell)
            ).map((cell) => {
              const lit =
                drag.target === "beat"
                  ? cell.v === drag.cell.v && cell.h === drag.cell.h
                  : screen === "phone"
                    ? cell.v === drag.cell.v
                    : cell.h === drag.cell.h;
              return (
                <span
                  key={`${cell.v}-${cell.h}`}
                  className={`rounded-sm border border-dashed ${lit ? "border-accent bg-accent/10" : "border-ink/25"}`}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Full screen (phones and tablets): the view's own chrome. In the
          desktop editor the panels around the frame do these jobs. */}
      {!embedded && (
        <>
          {/* The scene rail: every page in a strip, clear of the words. */}
          <SceneRail
            story={story}
            at={at.scene}
            edge={railEdge}
            shown={barsShown && !editing}
            attention={(i) =>
              (i === at.scene && long) ||
              story.scenes[i].beats.some((b) => look.tooLongForFont(b.text))
            }
            onPick={(scene) => {
              setEditing(false);
              setDarkening(false);
              onMove({ scene, beat: 0 });
            }}
          />

          {/* The Antenna colour bars along the top, as in the Script's
          header; they fade with the other bars. */}
          <ColorBars
            className={`absolute inset-x-0 top-0 z-30 transition-opacity duration-300 ${barsShown && !editing ? "" : "opacity-0"}`}
          />

          {/* Script view: a floating button, top left, the size of a page in
          the strip (it stays put while the strip scrolls). */}
          <button
            type="button"
            onClick={onBack}
            aria-label="Script view"
            className={`absolute top-[calc(env(safe-area-inset-top)+1rem)] left-3 z-30 flex h-12 w-9 cursor-pointer items-center justify-center rounded-sm bg-bg/50 text-ink backdrop-blur-sm transition-opacity duration-300 hover:bg-bg/70 focus-visible:outline-2 focus-visible:outline-accent ${barsShown && !editing ? "" : "pointer-events-none opacity-0"}`}
          >
            <ScriptViewIcon />
          </button>

          {/* Where you are, and what you can do here. */}
          <div
            className={`absolute inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] transition-opacity duration-300 ${barsShown && !editing ? "" : "pointer-events-none opacity-0"}`}
          >
            <div className="flex w-full max-w-md flex-col gap-1 rounded-md border border-control bg-bg/60 p-1 shadow-float backdrop-blur-sm">
              {/* The darkness, live on the stage. */}
              {darkening && scene && kind === "scene" && (
                <div className="px-2 pt-2">
                  <DarknessSlider
                    {...look.darkness(scene.id)}
                    onChange={(value) => look.onDarkness(scene.id, value)}
                  />
                </div>
              )}
              <div className="flex items-center justify-around">
                {/* Scene tools: shown on every page, off where they don't apply. */}
                <>
                  <button
                    type="button"
                    aria-label="Darkness"
                    aria-pressed={!!onScene && darkening}
                    disabled={!onScene}
                    onClick={() => setDarkening((d) => !d)}
                    className={barButton}
                  >
                    <ContrastIcon />
                  </button>
                  {scene && kind === "song" ? (
                    <button
                      type="button"
                      aria-label="Swap song"
                      onClick={() => onOpenPage(scene.id)}
                      className={barButton}
                    >
                      <MusicIcon />
                    </button>
                  ) : (
                    <button
                      type="button"
                      aria-label={onTitle ? "Swap cover photo" : "Swap photo"}
                      disabled={!photoTarget}
                      onClick={() => photoTarget && look.onPhoto(photoTarget)}
                      className={barButton}
                    >
                      <PhotoIcon />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Focal point"
                    disabled={!photoTarget}
                    onClick={() => photoTarget && look.onFocal(photoTarget)}
                    className={barButton}
                  >
                    <FocalIcon />
                  </button>
                </>
                <button
                  type="button"
                  aria-label="Story settings"
                  onClick={onStorySettings}
                  className={barButton}
                >
                  <SettingsIcon />
                </button>
                <button
                  type="button"
                  aria-label="Preview from here"
                  onClick={() => onPlay(onTitle ? null : at)}
                  className={barButton}
                >
                  <PlayIcon />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Grow a textarea with its text, like the words it replaces: measured when
 * the words or their style change (`style`: a paragraph made a heading
 * takes the bigger type), when its width changes (lines rewrap), and once
 * the fonts have loaded (a heading's display font measures differently
 * from the fallback).
 */
function useAutoHeight(
  ref: React.RefObject<HTMLTextAreaElement | null>,
  text: string,
  active = true,
  style?: string
) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !active) return;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    // Only a change of width rewraps; the height is ours to set.
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    observer.observe(el);
    let live = true;
    void document.fonts?.ready.then(() => {
      if (live) fit();
    });
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [ref, text, active, style]);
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
  readOnly,
  onCrowded,
  drag,
  onEdit,
  onDone,
  onText,
}: {
  beat: Beat;
  font: Story["settings"]["beatFont"];
  position: ReturnType<typeof sceneTextPosition>;
  editing: boolean;
  /** Shown, not editable: taps pass through to the stage. */
  readOnly: boolean;
  /** Reports whether the words fill most of the room for them. */
  onCrowded: (crowded: boolean) => void;
  /** Pointer handlers for dragging the words to another place. */
  drag: React.HTMLAttributes<HTMLElement>;
  onEdit: () => void;
  onDone: () => void;
  onText: (text: string) => void;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  useAutoHeight(field, beat.text, editing, beat.settings.style);
  // Editing starts with the cursor at the end of the words.
  useEffect(() => {
    if (!editing) return;
    const el = field.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [editing]);

  // How much of the room for words this beat takes, on this screen. Over
  // CROWDED of it reads as too long for one page.
  const frame = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLParagraphElement>(null);
  const report = useRef(onCrowded);
  useEffect(() => {
    report.current = onCrowded;
  });
  useEffect(() => {
    const box = frame.current;
    const text = words.current;
    if (!box || !text) return;
    const measure = () => {
      const style = getComputedStyle(box);
      const room =
        box.clientHeight -
        parseFloat(style.paddingTop) -
        parseFloat(style.paddingBottom);
      report.current(text.offsetHeight > room * CROWDED);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(text);
    return () => observer.disconnect();
  }, [editing]);

  const heading = beat.settings.style === "heading";
  const { className, wideClassName } = heading
    ? {
        className: "type-display-section",
        wideClassName: "desktop:type-display-section-wide",
      }
    : BEAT_FONTS[font];
  const textClasses = `${textBlockClasses(position)} ${className} ${wideClassName} text-ink text-shadow-beat`;
  // A heading is Gloock: no italic or bold.
  const looks = {
    italic: !heading && BEAT_FONTS[font].italic,
    bold: !heading && BEAT_FONTS[font].bold,
  };

  return (
    <div
      ref={frame}
      className={`${textFrameClasses(position)} pointer-events-none`}
    >
      {readOnly ? (
        <p ref={words} className={`${textClasses} whitespace-pre-line`}>
          {beat.text ? <InlineText text={beat.text} {...looks} /> : " "}
        </p>
      ) : editing ? (
        // Bold and italic markers show faintly while it's edited.
        <MarkedField
          ref={field}
          aria-label="Beat text"
          value={beat.text}
          rows={1}
          onChange={(e) => onText(e.target.value)}
          onBlur={onDone}
          onKeyDown={(e) => {
            if (e.key === "Escape") field.current?.blur();
          }}
          marks={looks}
          onFormatted={(text) => onText(text)}
          className={`${textBlockClasses(position)} pointer-events-auto`}
          fieldClassName={`${className} ${wideClassName} [text-align:inherit]`}
          colorClassName="text-ink text-shadow-beat"
          textareaClassName="resize-none overflow-hidden rounded-sm bg-transparent outline-1 outline-offset-4 outline-accent select-text"
        />
      ) : (
        <p
          ref={words}
          role="button"
          tabIndex={0}
          aria-label={`Edit beat: ${plainText(beat.text)}`}
          {...drag}
          onClick={onEdit}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onEdit();
            }
          }}
          className={`${textClasses} pointer-events-auto cursor-grab touch-none whitespace-pre-line active:cursor-grabbing focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-accent`}
        >
          {beat.text ? <InlineText text={beat.text} {...looks} /> : " "}
        </p>
      )}
    </div>
  );
}

/** A Scroll paragraph's type: the essay style, or a heading. */
function paragraphClasses(beat: Beat, familyClass: string): string {
  return beat.settings.style === "heading"
    ? "type-display-section desktop:type-display-section-wide"
    : `${familyClass} type-essay desktop:type-essay-wide`;
}

/** Scroll: one paragraph of the essay, editable in place. */
function EditableParagraph({
  beat,
  familyClass,
  fontMarks,
  onFocus,
  onBlur,
  onText,
}: {
  beat: Beat;
  familyClass: string;
  /** Which marks the story's font can show. */
  fontMarks: { bold: boolean; italic: boolean };
  onFocus: () => void;
  onBlur: () => void;
  onText: (text: string) => void;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  useAutoHeight(field, beat.text, true, beat.settings.style);
  const heading = beat.settings.style === "heading";
  // Bold and italic markers show faintly; a heading (Gloock) takes neither.
  return (
    <MarkedField
      ref={field}
      aria-label={heading ? "Heading" : "Paragraph"}
      value={beat.text}
      rows={1}
      onChange={(e) => onText(e.target.value)}
      onFocus={onFocus}
      onBlur={onBlur}
      marks={heading ? { bold: false, italic: false } : fontMarks}
      onFormatted={(text) => onText(text)}
      className="mb-6"
      fieldClassName={paragraphClasses(beat, familyClass)}
      colorClassName="text-ink text-shadow-beat"
      textareaClassName="resize-none overflow-hidden rounded-sm bg-transparent outline-offset-4 select-text focus:outline-1 focus:outline-accent"
    />
  );
}

/**
 * The scene rail (DESIGN-SYSTEM.md → Story view): every page as a small
 * thumbnail in a strip, the title page first, kept clear of the words (at
 * the bottom, or the top when they sit on the bottom row), the one on screen
 * ringed in `accent`. Tap one to go there. A yellow dot marks a scene with a
 * beat that needs attention. Scrolls when there are many, keeping the
 * current one in view.
 */
function SceneRail({
  story,
  at,
  edge,
  shown,
  attention,
  onPick,
}: {
  story: Story;
  /** The page on screen (-1: the title page). */
  at: number;
  /** Where the strip sits: away from the words. */
  edge: "top" | "bottom";
  shown: boolean;
  attention: (index: number) => boolean;
  onPick: (scene: number) => void;
}) {
  const current = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    current.current?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: "smooth",
    });
  }, [at]);

  const pages = [-1, ...story.scenes.map((_, i) => i)];
  // Scenes are numbered among themselves (sections and songs aren't).
  const sceneNumber: number[] = [];
  let scenesSoFar = 0;
  for (const scene of story.scenes) {
    if (sceneKind(scene) === "scene") scenesSoFar++;
    sceneNumber.push(scenesSoFar);
  }
  return (
    <nav
      aria-label="Pages"
      className={`absolute z-30 flex h-14 items-center gap-2 overflow-x-auto px-1.5 transition-opacity duration-300 [scrollbar-width:none] ${
        edge === "top"
          ? "top-[calc(env(safe-area-inset-top)+0.75rem)] right-3 left-12.5"
          : "right-3 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] left-3"
      } ${shown ? "" : "pointer-events-none opacity-0"}`}
    >
      {pages.map((i) => {
        const scene = i < 0 ? null : story.scenes[i];
        const kind = scene ? sceneKind(scene) : null;
        const art = scene?.settings.song?.artworkPath;
        const media = scene ? getMedia(story, scene.mediaId) : getCover(story);
        const on = i === at;
        const name =
          i < 0
            ? "Title page"
            : kind === "song"
              ? `Song: ${scene?.settings.song?.title ?? "no song yet"}`
              : kind === "section"
                ? `Section: ${scene?.settings.section?.title || "untitled"}`
                : `Scene ${sceneNumber[i]}`;
        return (
          <button
            key={scene?.id ?? "title"}
            ref={on ? current : undefined}
            type="button"
            aria-label={name}
            aria-current={on ? "page" : undefined}
            onClick={() => onPick(i)}
            className={`relative h-12 w-9 shrink-0 cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-accent ${on ? "shadow-[0_0_0_2px_var(--color-bg),0_0_0_3.5px_var(--color-accent)]" : "opacity-75 hover:opacity-100"}`}
          >
            {/* A small copy (36px wide), not the full-size photo. */}
            <span className="absolute inset-0 overflow-hidden rounded-sm">
              <Image
                src={mediaUrl(art ?? media.storagePath)}
                alt=""
                fill
                sizes="36px"
                unoptimized={isLocalPhoto(mediaUrl(art ?? media.storagePath))}
                className="object-cover"
                style={{
                  objectPosition: art ? "center" : focalPosition(media.focal),
                }}
              />
            </span>
            {/* Not a scene: a small mark of what it is. */}
            {(i < 0 || kind !== "scene") && (
              <span className="absolute inset-x-0 bottom-0 rounded-b-sm bg-bg/80 text-center type-label-small text-ink">
                {i < 0 ? "T" : kind === "song" ? "♪" : "§"}
              </span>
            )}
            {i >= 0 && kind === "scene" && attention(i) && (
              <span
                aria-hidden
                className="absolute -top-1 -right-1 size-2.5 rounded-full bg-attention shadow-[0_0_0_2px_var(--color-bg)]"
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
