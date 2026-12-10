"use client";

import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { SceneStage } from "@/components/scene/SceneStage";
import { SectionPage } from "@/components/story/SectionPage";
import { SoundtrackCard } from "@/components/story/SoundtrackCard";
import { StoryCover } from "@/components/story/StoryCover";
import {
  ChevronLeftIcon,
  HeadingIcon,
  MergeIcon,
  PhotoIcon,
  PlayIcon,
  SettingsIcon,
  SplitIcon,
} from "@/components/ui/icons";
import { Toolbar } from "@/components/ui/Toolbar";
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
} from "@/lib/story/types";
import { useIsDesktop } from "@/hooks/useIsDesktop";

/**
 * Where the Story view is: the title page (`scene` -1), or a page in the
 * sequence and, in Slide, a beat on it.
 */
export interface StoryPlace {
  scene: number;
  beat: number;
}

/** A place to go after a beat tool, and where the cursor lands there. */
export interface StoryCursor {
  at: StoryPlace;
  caret: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

const ROWS: Vertical[] = ["top", "center", "bottom"];
const COLS: Horizontal[] = ["left", "center", "right"];
/** How far a press moves before it's a drag rather than a tap. */
const DRAG_PX = 6;

/** What can be dragged: a scene's words (9 places) or a title (3). */
type DragTarget = "beat" | "title";
type Screen = "phone" | "desktop";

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
  onOpenTitle,
  onOpenPage,
  onPlay,
  onScenePosition,
  onTitlePosition,
  onSectionPosition,
  topBar,
  beatTools,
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
  /** A scene's words dropped on a cell, for this screen. */
  onScenePosition: (sceneId: string, screen: Screen, cell: Placement) => void;
  /** The title page's title dropped on one of its places. */
  onTitlePosition: (patch: Partial<CoverPosition>) => void;
  /** A section's title dropped on one of its places. */
  onSectionPosition: (sceneId: string, patch: Partial<CoverPosition>) => void;
  /** The top overlay bar's content (back, Script | Story, settings). */
  topBar: ReactNode;
  /**
   * The Script's beat tools, for the beat being edited. Each returns where
   * the view goes next and where the cursor lands, or null for no move.
   */
  beatTools: {
    split: (beatId: string, at: number) => StoryCursor | null;
    merge: (beatId: string) => StoryCursor | null;
    heading: (beatId: string) => void;
    newScene: (beatId: string) => void;
    /** The very first beat can't merge into anything. */
    canMerge: (beatId: string) => boolean;
  };
}) {
  const [editing, setEditing] = useState(false);
  /** Where the cursor goes when editing starts (end of the text by default). */
  const [caret, setCaret] = useState<number | "end">("end");
  /** The cursor in the beat being edited, for Split. */
  const cursor = useRef(0);
  /** The overlay bars: tap the photo to hide or show them. */
  const [chrome, setChrome] = useState(true);
  const screen: Screen = useIsDesktop() ? "desktop" : "phone";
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
  /** A drag just ended: swallow the click (and swipe) it would make. */
  const justDragged = useRef(false);
  /** The bars show unless hidden by a tap or a drag in progress. */
  const barsShown = chrome && !drag;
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
  /** After a beat tool: go there and keep editing, cursor where it lands. */
  const moveTo = ({ at: next, caret: to }: StoryCursor) => {
    setCaret(to);
    onMove(next);
    setEditing(true);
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
      className={`${BEAT_FONTS[font].variable} fixed inset-0 z-40 bg-bg-sunken select-none`}
    >
      {/* The stage: the whole screen, as readers see it. */}
      <div
        className="absolute inset-0 overflow-hidden"
        ref={root}
        // Tapping the photo itself hides or shows the bars.
        onClick={(e) => {
          if (justDragged.current) return;
          if (
            (e.target as Element).closest("button, textarea, a, [role=button]")
          ) {
            return;
          }
          setChrome((c) => !c);
        }}
        onTouchStart={(e) => {
          swipeFrom.current = editing ? null : e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          const from = swipeFrom.current;
          swipeFrom.current = null;
          // A drag to a new place isn't a swipe.
          if (from === null || press.current?.moved || justDragged.current) {
            return;
          }
          const dx = e.changedTouches[0].clientX - from;
          if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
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
            coverMedia={
              coverIsFirstPhoto
                ? undefined
                : getMedia(story, story.coverMediaId)
            }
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
              caret={caret}
              onCursor={(at) => {
                cursor.current = at;
              }}
              drag={{
                onPointerDown: dragDown,
                onPointerMove: (e) => dragMove("beat", e),
                onPointerUp: () => dragUp("beat"),
                onPointerCancel: dragCancel,
              }}
              onEdit={() =>
                afterTap(() => {
                  setCaret("end");
                  setEditing(true);
                })
              }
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

        {/* Title, section and song pages: tapping them opens their sheet;
          dragging a title moves it between its three places. */}
        {(onTitle || kind === "section" || kind === "song") && (
          <button
            type="button"
            onClick={() => afterTap(openSettings)}
            {...(kind === "song"
              ? {}
              : {
                  onPointerDown: dragDown,
                  onPointerMove: (e: React.PointerEvent) =>
                    dragMove("title", e),
                  onPointerUp: () => dragUp("title"),
                  onPointerCancel: dragCancel,
                })}
            aria-label={`${label.toLowerCase()} settings`}
            className={`absolute inset-0 z-10 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent ${kind === "song" ? "" : "touch-none"}`}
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
      </div>

      {/* The top bar: over the photo, translucent; hidden on a tap, while
          dragging and while editing. */}
      <div
        className={`absolute inset-x-0 top-0 z-30 bg-bg/60 pt-[env(safe-area-inset-top)] backdrop-blur-sm transition-opacity duration-300 ${barsShown && !editing ? "" : "pointer-events-none opacity-0"}`}
      >
        {topBar}
      </div>

      {/* Editing a beat: the Script's beat tools, above the keyboard. */}
      {editing && beat && slide && (
        <Toolbar
          label="Beat tools"
          actions={[
            {
              label: "Split",
              icon: <SplitIcon />,
              onClick: () => {
                const next = beatTools.split(beat.id, cursor.current);
                if (next) moveTo(next);
              },
            },
            {
              label: "Merge",
              icon: <MergeIcon />,
              disabled: !beatTools.canMerge(beat.id),
              onClick: () => {
                const next = beatTools.merge(beat.id);
                if (next) moveTo(next);
              },
            },
            {
              label: "Heading",
              icon: <HeadingIcon />,
              pressed: beat.settings.style === "heading",
              onClick: () => beatTools.heading(beat.id),
            },
            {
              label: "New scene",
              icon: <PhotoIcon />,
              // The beat and the ones below start it: not the first beat.
              disabled: at.beat === 0,
              onClick: () => beatTools.newScene(beat.id),
            },
          ]}
        />
      )}

      {/* Where you are, and what you can do here. */}
      <div
        className={`absolute inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] transition-opacity duration-300 ${barsShown && !editing ? "" : "pointer-events-none opacity-0"}`}
      >
        <div className="flex w-full max-w-md items-center gap-1 rounded-md border border-control bg-bg/60 p-1 shadow-float backdrop-blur-sm">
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
  caret,
  onCursor,
  drag,
  onEdit,
  onDone,
  onText,
}: {
  beat: Beat;
  font: Story["settings"]["beatFont"];
  position: ReturnType<typeof sceneTextPosition>;
  editing: boolean;
  /** Where the cursor starts when editing begins. */
  caret: number | "end";
  onCursor: (at: number) => void;
  /** Pointer handlers for dragging the words to another place. */
  drag: React.HTMLAttributes<HTMLElement>;
  onEdit: () => void;
  onDone: () => void;
  onText: (text: string) => void;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  useAutoHeight(field, beat.text, editing);
  // Read when editing starts, not on every change: the cursor is placed
  // once (after a tool, or at the end), then the writer moves it.
  const start = useRef({ caret, onCursor });
  useEffect(() => {
    start.current = { caret, onCursor };
  });
  useEffect(() => {
    if (!editing) return;
    const el = field.current;
    if (!el) return;
    el.focus();
    const { caret: from, onCursor: report } = start.current;
    const at = from === "end" ? el.value.length : from;
    el.setSelectionRange(at, at);
    report(at);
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
          onChange={(e) => {
            onText(e.target.value);
            onCursor(e.target.selectionStart);
          }}
          onSelect={(e) => onCursor(e.currentTarget.selectionStart)}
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
