"use client";

import { TuningMark } from "@/components/ui/TuningMark";
import {
  closestCenter,
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  type KeyboardCoordinateGetter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  addPhoto,
  loadStoryIfChanged,
  removePhoto,
  saveStory,
} from "@/app/edit/[storyId]/actions";
import { Button, buttonClasses } from "@/components/ui/Button";
import { StatusDot } from "@/components/ui/StatusDot";
import { ColorBars } from "@/components/ui/ColorBars";
import {
  BoldIcon,
  ChevronLeftIcon,
  HeadingIcon,
  ItalicIcon,
  CloseIcon,
  MenuIcon,
  MergeIcon,
  PublishIcon,
  DesktopIcon,
  MusicIcon,
  PanelIcon,
  PhoneIcon,
  PlayIcon,
  PlusIcon,
  SettingsIcon,
  StoryViewIcon,
  SplitIcon,
} from "@/components/ui/icons";
import { SceneRow } from "@/components/ui/SceneRow";
import { Toolbar } from "@/components/ui/Toolbar";
import { useAutosave } from "@/hooks/useAutosave";
import { useStableCallback } from "@/hooks/useStableCallback";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { BEAT_FONTS, SHORT_BEAT_MAX_CHARS } from "@/lib/story/beat-fonts";
import { type Mark, marksAt, plainText, toggleMark } from "@/lib/story/inline";
import {
  draftFromStory,
  type StoryDraft,
  storyWithDraft,
} from "@/lib/story/draft";
import { ScrollReader } from "@/components/story/ScrollReader";
import { SlideReader } from "@/components/story/SlideReader";
import { mediaUrl } from "@/lib/story/media";
import { focalPosition } from "@/lib/story/focal";
import { Scrim } from "@/components/scene/Scrim";
import { resizePhoto } from "@/lib/story/resize-photo";
import { appendFocal, guessFocalOf } from "@/lib/story/photo-measure";
import {
  autoScrim,
  DEFAULT_SCRIM,
  minScrim,
  sceneScrim,
} from "@/lib/story/scrim";
import {
  beatText,
  insertPageAfter,
  removePage,
  splitSceneAt,
  firstBeat,
  newSceneAt,
  findBeat,
  mergeBeat,
  replacePhoto,
  setBeatText,
  setFocal,
  setSceneSettings,
  splitBeat,
  toggleHeading,
} from "@/lib/story/edit";
import {
  type FocalPoint,
  type Media,
  sceneTextPosition,
  type Story,
  autoPlays,
  coverPosition,
  DEFAULT_COVER_POSITION,
  hasSomethingToRead,
  type SceneKind,
  sceneKind,
  type Song,
  storyTextPosition,
  withSongPhotos,
  type Screen,
  type TextPosition,
} from "@/lib/story/types";
import { sceneWords, shortForDesktop, wordsLabel } from "@/lib/story/words";
import { FocalSheet } from "./FocalSheet";
import {
  type AddPhotosResult,
  PhotoSheet,
  type RemovePhotoOutcome,
} from "./PhotoSheet";
import { SaveStatusLabel } from "./SaveStatusLabel";
import { AddAfter } from "./AddAfter";
import { SectionSheet, SongSheet, TitlePageSheet } from "./PageSheets";
import type { SongFound } from "./SongSetting";
import { SceneSettingsSheet } from "./SceneSettingsSheet";
import { ScriptScene } from "./ScriptScene";
import { StorySettingsSheet } from "./StorySettingsSheet";
import { type StoryPlace, StoryView } from "./StoryView";
import { DeviceFrame } from "./DeviceFrame";
import { newPhotosAsScenes, useSwapOriginals } from "./useSwapOriginals";
import { useFileDrop } from "@/hooks/useFileDrop";
import { MAX_PHOTOS_PER_MATCH } from "@/lib/limits";
import { PublishSheet } from "./PublishSheet";
import { Segmented } from "@/components/ui/Segmented";
import { SheetPanel } from "@/components/ui/Sheet";
import { useIsWide } from "@/hooks/useIsWide";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";

/** A 44px icon button in the header. */
const headerButton =
  "flex size-11 shrink-0 items-center justify-center rounded-md text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent disabled:text-ink-faint disabled:hover:bg-transparent";
/** An item in the phone header's drop-down: its icon over a caption. */
const menuItem =
  "flex min-h-14 min-w-16 flex-col items-center justify-center gap-1 rounded-md px-2 type-label-small text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent disabled:text-ink-faint disabled:hover:bg-transparent";

/** The empty preview's title sits in the middle: its darkening follows. */
const CENTRED_TEXT: TextPosition = {
  phone: { v: "center", h: "center" },
  desktop: { v: "center", h: "center" },
};

/** The desktop editor's preview: the screen its frame shows. */
const SCREEN_OPTIONS = [
  { value: "phone" as const, label: "Phone", icon: <PhoneIcon /> },
  { value: "desktop" as const, label: "Desktop", icon: <DesktopIcon /> },
];

type OpenSheet =
  | { kind: "story" }
  | { kind: "publish" }
  | { kind: "scene"; sceneId: string }
  | { kind: "title" }
  // A scene from a beat (the "+" under a selected beat: that beat's next
  // and the ones below move in), or an empty scene after an item (the "+";
  // null: right after the title page).
  | {
      kind: "new-scene";
      where: { beatId: string } | { afterSceneId: string | null };
    }
  // `splitAt`: from the "+" under a beat, the beat its scene splits at
  // (only once the page is added: a cancelled sheet changes nothing).
  | { kind: "new-section"; afterSceneId: string | null; splitAt?: string }
  // A song being found: the page is only added once it has its song.
  | { kind: "new-song"; afterSceneId: string | null; splitAt?: string }
  // Opened from a scene's settings; closing returns there.
  | { kind: "swap"; sceneId: string }
  // The title page's cover photo, from Story view's toolbar.
  | { kind: "cover-swap" }
  /** `from`: the Title page sheet, which it returns to (on phones). */
  | { kind: "cover-focal"; from?: "title" }
  | { kind: "focal"; sceneId: string }
  | null;

const kindOf = (id: string | number) => String(id).split(":")[0];
const idOf = (id: string | number) =>
  String(id).slice(String(id).indexOf(":") + 1);

/** Scenes drag among scenes; beats among beats and empty (breather) scenes. */
const collisionDetection: CollisionDetection = (args) => {
  return closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter((c) =>
      accepts(args.active.id, c.id)
    ),
  });
};

const accepts = (activeId: string | number, overId: string | number) =>
  kindOf(activeId) === "scene"
    ? kindOf(overId) === "scene"
    : kindOf(overId) === "beat" || kindOf(overId) === "drop";

/**
 * Arrow keys move a scene past whole scenes and a beat past beats, instead
 * of stopping on the nearest item of the other kind.
 */
const keyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  const { active, droppableContainers } = args.context;
  if (!active) return undefined;
  const only = {
    getEnabled: () =>
      droppableContainers.getEnabled().filter((c) => accepts(active.id, c.id)),
    get: (id: string | number) => droppableContainers.get(id),
  } as typeof droppableContainers;
  return sortableKeyboardCoordinates(event, {
    ...args,
    context: { ...args.context, droppableContainers: only },
  });
};

/** Room the beat tools take above the keyboard: their 48px bar, its 8px
 * gap and a little air. */
const TOOLS_CLEARANCE = 72;

/** Drag sensors' options, made once: new objects each render would tell
 * dnd-kit its sensors changed, re-rendering every scene on each keystroke. */
const POINTER_OPTIONS = { activationConstraint: { distance: 4 } };
const KEYBOARD_OPTIONS = { coordinateGetter: keyboardCoordinates };

/**
 * The phone script view (DESIGN-SYSTEM.md → SceneRow; Broadcast → Script
 * view): scenes with their beats, a floating beat toolbar, settings sheets,
 * and autosave.
 */
export function StoryEditor({
  story: initialStory,
  savedAt,
  username,
  openPublish = false,
  home = "/stories",
  siteUrl,
  fromRiff = false,
  post: initialPost,
}: {
  story: Story;
  savedAt: string;
  /** The writer's username: the first part of a story's link. */
  username: string;
  /** Open with the Publish sheet up (from Your stories' Publish…). */
  openPublish?: boolean;
  /** The page it was opened from, for the back chevron. */
  home?: "/stories" | "/stories/growth";
  /** The site's address, for the links writers share. */
  siteUrl: string;
  // integration: riff
  /** From a Riff piece (this environment's Riff): once Live, the Publish
   * sheet sends the story back there. */
  fromRiff?: boolean;
  /** Its original post, "" without one; null for a Riff piece's story. */
  post: string | null;
}) {
  /** The original post, as the Publish sheet last saved it. */
  const [post, setPost] = useState(initialPost);
  /** Live or draft, and the link once it's locked (published before). */
  const [published, setPublished] = useState({
    live: initialStory.status === "published",
    lockedSlug: initialStory.publishedAt ? initialStory.slug : null,
  });
  /** Preview: the real reader from this page and beat, over the editor. */
  // `start`: from the title page, as readers begin.
  const [preview, setPreview] = useState<
    { scene: number; beat: number } | "start"
  >();
  // The Script's scroll before Preview took the window, to come back to.
  const scrollBeforePreview = useRef<number | null>(null);
  const openPreview = (from: { scene: number; beat: number } | "start") => {
    // Nothing to play before the first scene.
    if (!latestDraft.current.scenes.length) return;
    scrollBeforePreview.current = window.scrollY;
    setPreview(from);
  };
  useLayoutEffect(() => {
    if (preview || scrollBeforePreview.current === null) return;
    window.scrollTo(0, scrollBeforePreview.current);
    scrollBeforePreview.current = null;
  }, [preview]);

  // Sheets rise to just below this header: share its height with them.
  const headerRef = useRef<HTMLElement>(null);
  /** The phone header's drop-down (☰): open, and closing on a choice. */
  const [menuOpen, setMenuOpen] = useState(false);
  const menuAction = (action: () => void) => {
    setMenuOpen(false);
    action();
  };
  // A press outside the header closes it.
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [menuOpen]);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      const height = header.getBoundingClientRect().height;
      // Hidden (Story view is full screen): sheets keep their usual gap.
      if (height) root.style.setProperty("--sheet-top", `${height}px`);
      else root.style.removeProperty("--sheet-top");
    });
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--sheet-top");
    };
    // Preview replaces the editor, header and all: watch the new header.
  }, [preview]);

  // A stable id keeps the drag library's labels the same on server and client.
  const dndId = useId();
  const [story, setStory] = useState(initialStory);
  const [draft, setDraft] = useState<StoryDraft>(() =>
    draftFromStory(initialStory)
  );

  /**
   * Add camera-roll photos to the story, one at a time: shrunk on the
   * device, then stored by the server (which strips their metadata).
   * Each joins the story's photos as soon as it lands.
   */
  const addPhotos = useCallback(
    async (
      files: File[],
      onProgress: (done: number) => void,
      /** A sharper copy of this photo (one file): it takes on its
       * description and caption (`addPhoto`'s `replaces`). */
      replaces?: string
    ): Promise<AddPhotosResult> => {
      const added: Media[] = [];
      const skipped: string[] = [];
      for (const [i, file] of files.entries()) {
        onProgress(i);
        const blob = await resizePhoto(file);
        if (!blob) {
          skipped.push(file.name);
          continue;
        }
        const form = new FormData();
        form.append("photo", blob, "photo.jpg");
        if (replaces) form.append("replaces", replaces);
        // Kept from the photo it replaces when that's still there.
        appendFocal(form, await guessFocalOf(blob));
        const result = await addPhoto(story.id, form).catch(() => null);
        if (result?.ok) {
          added.push(result.media);
          setStory((s) => ({ ...s, media: [...s.media, result.media] }));
        } else if (result?.reason === "signed-out") {
          return { added, skipped, signedOut: true, full: false };
        } else if (result?.reason === "full") {
          // The story holds as many photos as it can: the rest wait.
          return { added, skipped, signedOut: false, full: true };
        } else {
          skipped.push(file.name);
        }
      }
      return { added, skipped, signedOut: false, full: false };
    },
    [story.id]
  );

  // In use: a scene's photo or the title page's (never offered to delete).
  const usedMediaIds = useMemo(
    () =>
      new Set([
        ...withSongPhotos(draft.scenes, draft.coverMediaId).map(
          (scene) => scene.mediaId
        ),
        ...(draft.coverMediaId ? [draft.coverMediaId] : []),
      ]),
    [draft.scenes, draft.coverMediaId]
  );

  /** Delete a photo nothing uses: gone from storage and from the story. */
  const deletePhoto = useCallback(
    async (mediaId: string): Promise<RemovePhotoOutcome> => {
      const result = await removePhoto(story.id, mediaId).catch(() => null);
      if (!result) return "failed";
      if (!result.ok) {
        return result.reason === "in-use" || result.reason === "signed-out"
          ? result.reason
          : "failed";
      }
      setStory((s) => ({
        ...s,
        media: s.media.filter((m) => m.id !== mediaId),
      }));
      setDraft((d) => ({
        ...d,
        focal: d.focal.filter((f) => f.mediaId !== mediaId),
      }));
      return "ok";
    },
    [story.id]
  );

  const [activeSceneId, setActiveSceneId] = useState<string | null>(null);
  const [activeBeatId, setActiveBeatId] = useState<string | null>(null);
  /** What Find song said about the page it just made, for that page's
   * sheet (the new-song sheet that asked has closed). */
  const [songFound, setSongFound] = useState<{
    sceneId: string;
    found: SongFound;
  } | null>(null);
  // Moved on to another page (the desktop panel has no close): the
  // lookup's word is for the page it made only.
  if (songFound && activeSceneId !== songFound.sceneId) setSongFound(null);
  const [sheet, setSheet] = useState<OpenSheet>(
    openPublish ? { kind: "publish" } : null
  );
  // Opened with ?publish (from Your stories): drop it from the address, so
  // a reload doesn't open the sheet again.
  useEffect(() => {
    if (!openPublish) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("publish");
    window.history.replaceState(window.history.state, "", url);
  }, [openPublish]);
  /** Script (the words' structure) or Story (the reader, editable). */
  const [chosenView, setView] = useState<"script" | "story">("script");
  // Scroll's Story view is for desktop: on a phone, Scroll's reading is the
  // scroll itself, which Preview shows (the header's play).
  const isDesktop = useIsDesktop();
  // Wide screens get the desktop editor (three panels) instead.
  const isWide = useIsWide();
  // Not before the first scene: there's nothing to step through yet.
  const storyViewOffered =
    !isWide &&
    (draft.mode === "slide" || isDesktop) &&
    draft.scenes.length > 0 &&
    !!draft.coverMediaId;
  /**
   * The desktop editor: the preview's screen (desktop first, the screen in
   * use) and the settings panel. The panel starts hidden beside the wide
   * desktop frame and shown beside the narrow phone one, where there's
   * room; switching screens resets it, the toggle overrides it.
   */
  const [previewScreen, setScreen] = useState<Screen>("desktop");
  const [panelOpen, setPanelOpen] = useState(false);
  /**
   * The panel shows Story settings in place of the page's: opened from the
   * header's settings button, for the page selected then. Selecting
   * another page (a different `activeSceneId`) brings that page's back.
   */
  const [storyPanelAt, setStoryPanelAt] = useState<string | null | undefined>(
    undefined
  );
  const panelShowsStory =
    storyPanelAt !== undefined && storyPanelAt === activeSceneId;
  const toggleStoryPanel = () => {
    if (panelOpen && panelShowsStory) {
      setPanelOpen(false);
      setStoryPanelAt(undefined);
      return;
    }
    setStoryPanelAt(activeSceneId);
    setPanelOpen(true);
  };
  // Widened past the phone layout with a page's sheet open: the settings
  // panel shows that page now, so the sheet closes (no second copy).
  if (isWide && (sheet?.kind === "title" || sheet?.kind === "scene")) {
    setSheet(null);
  }
  const setPreviewScreen = (screen: Screen) => {
    setScreen(screen);
    setPanelOpen(screen === "phone");
  };
  // Story view went away (a phone-sized window for Scroll): back to the
  // Script for good, so it doesn't reappear by itself later.
  if (!storyViewOffered && chosenView === "story") setView("script");
  const view = storyViewOffered ? chosenView : "script";
  /** The active beat's selection (a caret: `end` is `at`). */
  const cursor = useRef<{ beatId: string; at: number; end: number } | null>(
    null
  );
  const fields = useRef(new Map<string, HTMLTextAreaElement>());
  /** Where to put the caret (or select `at`–`end`) once a beat renders. */
  const pendingFocus = useRef<{
    beatId: string;
    at: number;
    end?: number;
  } | null>(null);
  /** Bold and Italic pressed: the marks around the selection. Kept apart
   * from the selection itself, so moving the caret only re-renders when
   * they change. */
  const [selectionMarks, setSelectionMarks] = useState({
    bold: false,
    italic: false,
  });

  const save = useCallback(
    (value: StoryDraft, at: string) => saveStory(story.id, value, at),
    [story.id]
  );
  const { status, retry, isClean, getSavedAt, reset } = useAutosave(
    draft,
    savedAt,
    save
  );

  // Coming back to this window: if the story was saved elsewhere since (say
  // a second window for the phone view) and nothing here is unsaved, quietly
  // catch up, so two windows can take turns without a conflict.
  useEffect(() => {
    let checking = false;
    const catchUp = async () => {
      if (checking || document.visibilityState !== "visible" || !isClean()) {
        return;
      }
      checking = true;
      try {
        const latest = await loadStoryIfChanged(story.id, getSavedAt());
        if (latest && isClean()) {
          const next = draftFromStory(latest.story);
          reset(next, latest.savedAt);
          // Keep photos added here while it was loading (not in its copy).
          setStory((current) => ({
            ...latest.story,
            media: [
              ...latest.story.media,
              ...current.media.filter(
                (m) => !latest.story.media.some((x) => x.id === m.id)
              ),
            ],
          }));
          setDraft(next);
        }
      } catch {
        // Offline or signed out: the next save will say so.
      } finally {
        checking = false;
      }
    };
    window.addEventListener("focus", catchUp);
    document.addEventListener("visibilitychange", catchUp);
    return () => {
      window.removeEventListener("focus", catchUp);
      document.removeEventListener("visibilitychange", catchUp);
    };
  }, [story.id, isClean, getSavedAt, reset]);

  // Phones, with the keyboard open: the beat being written stays clear of
  // the keyboard and the beat tools riding on it (iOS scrolls a field
  // above the keyboard only). Checked when the keyboard opens or another
  // beat is picked, and as the beat grows, never on the writer's own
  // scrolling. Opening a beat keeps its start below the header; typing at
  // its end keeps the end (the caret) in view.
  const keyboard = useKeyboardInset();
  const keyboardOpen = keyboard !== null;
  const activeAt = activeBeatId ? findBeat(draft.scenes, activeBeatId) : null;
  const activeText = activeAt
    ? draft.scenes[activeAt.sceneIndex].beats[activeAt.beatIndex].text
    : null;
  /** Scroll the active beat clear: opening, its start kept below the
   * header (unless the caret is at its end); typing at the end, the end
   * (the caret) in view. */
  const clearBeat = useCallback((beatId: string, opening: boolean) => {
    const field = fields.current.get(beatId);
    const viewport = window.visualViewport;
    if (!field || !viewport) return;
    const atEnd = field.selectionEnd === field.value.length;
    if (!opening && !atEnd) return;
    const box = field.getBoundingClientRect();
    const visibleBottom =
      viewport.offsetTop + viewport.height - TOOLS_CLEARANCE;
    const below = box.bottom - visibleBottom;
    if (below <= 0) return;
    // The header is sticky: the visible top is below it.
    const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? 0;
    const visibleTop = Math.max(viewport.offsetTop, headerBottom) + 12;
    const by = atEnd ? below : Math.min(below, box.top - visibleTop);
    if (by > 0) {
      window.scrollBy({ top: by, behavior: opening ? "smooth" : "auto" });
    }
  }, []);
  // Opening (the keyboard comes up, or another beat is picked): once the
  // keyboard has finished sliding up and iOS has made its own scroll, so
  // the two don't add up. Typing doesn't cancel it.
  useEffect(() => {
    if (!keyboardOpen || isWide || !activeBeatId) return;
    const wait = setTimeout(() => clearBeat(activeBeatId, true), 350);
    return () => clearTimeout(wait);
  }, [keyboardOpen, isWide, activeBeatId, clearBeat]);
  // Typing at the end of a growing beat: keep the end in view, now. Only
  // when its text changes (opening is the effect above's).
  const typedIn = useRef<{ beatId: string | null; text: string | null }>({
    beatId: null,
    text: null,
  });
  useEffect(() => {
    const before = typedIn.current;
    typedIn.current = { beatId: activeBeatId, text: activeText };
    if (!keyboardOpen || isWide || !activeBeatId) return;
    if (before.beatId !== activeBeatId || before.text === activeText) return;
    clearBeat(activeBeatId, false);
  }, [keyboardOpen, isWide, activeBeatId, activeText, clearBeat]);

  // Put the cursor where a split or merge left it, once the beat renders.
  useEffect(() => {
    const focus = pendingFocus.current;
    const field = focus && fields.current.get(focus.beatId);
    if (!focus || !field) return;
    pendingFocus.current = null;
    field.focus();
    field.setSelectionRange(focus.at, focus.end ?? focus.at);
  }, [draft, view]);

  const focalById = useMemo(
    () => new Map(draft.focal.map((f) => [f.mediaId, { x: f.x, y: f.y }])),
    [draft.focal]
  );
  const mediaById = useMemo(
    () => new Map(story.media.map((m) => [m.id, m])),
    [story.media]
  );
  const focalOf = (m: Media): FocalPoint => focalById.get(m.id) ?? m.focal;

  /** Originals dropped on the desktop editor's Script swap in, as in
   * Photo Check; new photos become scenes while there's at most one. */
  const sceneCount = draft.scenes.filter(
    (s) => sceneKind(s) === "scene"
  ).length;
  const originals = useSwapOriginals({
    media: story.media,
    usedMediaIds,
    focalOf,
    addPhotos,
    setDraft,
    live: published.live,
    sceneCount,
  });
  const originalsDrop = useFileDrop({
    accepting: isWide && !originals.status,
    max: MAX_PHOTOS_PER_MATCH,
    onFiles: (files, note) => {
      if (note && !files.length) return originals.showNote(note);
      void originals.swap(files, note);
    },
  });
  /** A scene's photo for the top of its settings sheet. */
  const photoProps = (mediaId: string) => {
    const media = mediaById.get(mediaId);
    return media
      ? {
          src: mediaUrl(media.storagePath),
          alt: media.alt,
          focal: focalOf(media),
          width: media.width,
          height: media.height,
        }
      : { src: "", alt: "", focal: { x: 0.5, y: 0.5 }, width: 0, height: 0 };
  };
  /** A scene's darkening and text position, for the live photo preview. */
  const previewFor = (scene: StoryDraft["scenes"][number]) => {
    const media = mediaById.get(scene.mediaId);
    const first = scene.beats[0];
    return {
      scrim: media ? sceneScrim(media, scene) : DEFAULT_SCRIM,
      textPosition: sceneTextPosition(draft, scene),
      sample: first?.text.trim()
        ? { text: first.text, heading: first.settings.style === "heading" }
        : undefined,
      font: draft.settings.beatFont,
      storyPosition: storyTextPosition(draft),
    };
  };
  /** The darkness slider's default and floor for a scene's photo, 0–100. */
  const darknessFor = (mediaId: string) => {
    const media = mediaById.get(mediaId);
    return {
      autoDarkness: media ? Math.round(autoScrim(media) * 100) : 78,
      minDarkness: media ? Math.round(minScrim(media) * 100) : 0,
    };
  };

  const font = BEAT_FONTS[draft.settings.beatFont];
  const longBeatWarning = font.shortBeatsOnly
    ? `LONG FOR ${font.label.split(" ")[0].toUpperCase()}`
    : undefined;

  const activeSceneIndex = draft.scenes.findIndex(
    (s) => s.id === activeSceneId
  );
  const activeScene =
    activeSceneIndex >= 0 ? draft.scenes[activeSceneIndex] : null;
  const activeBeat = activeBeatId ? findBeat(draft.scenes, activeBeatId) : null;
  const activeBeatIndex =
    activeBeat && activeBeat.sceneIndex === activeSceneIndex
      ? activeBeat.beatIndex
      : null;
  const isFirstBeat =
    !activeBeat ||
    (draft.scenes
      .slice(0, activeBeat.sceneIndex)
      .every((s) => s.beats.length === 0) &&
      activeBeat.beatIndex === 0);

  const onBeatFocus = (sceneId: string, beatId: string) => {
    setActiveSceneId(sceneId);
    setActiveBeatId(beatId);
  };

  const split = () => {
    if (!activeBeatId || !activeBeat) return;
    const text =
      draft.scenes[activeBeat.sceneIndex].beats[activeBeat.beatIndex].text;
    const at =
      cursor.current?.beatId === activeBeatId ? cursor.current.at : text.length;
    const result = splitBeat(draft, activeBeatId, at);
    if (!result) return;
    pendingFocus.current = { beatId: result.newBeatId, at: 0 };
    setActiveBeatId(result.newBeatId);
    setDraft(result.draft);
  };

  const merge = (beatId = activeBeatId) => {
    if (!beatId) return;
    const result = mergeBeat(draft, beatId);
    if (!result) return;
    pendingFocus.current = { beatId: result.focusBeatId, at: result.cursor };
    const where = findBeat(result.draft.scenes, result.focusBeatId);
    if (where) setActiveSceneId(result.draft.scenes[where.sceneIndex].id);
    setActiveBeatId(result.focusBeatId);
    setDraft(result.draft);
  };

  const isHeading =
    !!activeBeat &&
    draft.scenes[activeBeat.sceneIndex].beats[activeBeat.beatIndex].settings
      .style === "heading";

  /** Which marks the story's font can show (DESIGN-SYSTEM.md → Bold and
   * italic); a heading (Gloock) takes neither. */
  const beatFont = draft.settings.beatFont;
  const fontMarks = useMemo(
    () => ({
      bold: BEAT_FONTS[beatFont].bold,
      italic: BEAT_FONTS[beatFont].italic,
    }),
    [beatFont]
  );

  /** The selection moved in a beat: remember it, and press Bold / Italic
   * as its marks are. `typed`: the beat's text when it just changed (the
   * draft hasn't caught up yet). */
  const onSelection = (
    beatId: string,
    at: number,
    end: number,
    typed?: string
  ) => {
    cursor.current = { beatId, at, end };
    const where = findBeat(latestDraft.current.scenes, beatId);
    const text =
      typed ??
      (where &&
        latestDraft.current.scenes[where.sceneIndex].beats[where.beatIndex]
          .text);
    if (text == null) return;
    const next = marksAt(text, at, end);
    setSelectionMarks((m) =>
      m.bold === next.bold && m.italic === next.italic ? m : next
    );
  };

  /** Bold or Italic from the toolbar: on or off for the active beat's
   * selection (the word at the caret), keeping it selected. */
  const format = (mark: Mark) => {
    if (!activeBeatId || !activeBeat || isHeading || !fontMarks[mark]) return;
    const text =
      draft.scenes[activeBeat.sceneIndex].beats[activeBeat.beatIndex].text;
    const field = fields.current.get(activeBeatId);
    const at = field?.selectionStart ?? text.length;
    const end = field?.selectionEnd ?? at;
    const next = toggleMark(text, at, end, mark);
    if (next.text === text) return;
    pendingFocus.current = {
      beatId: activeBeatId,
      at: next.start,
      end: next.end,
    };
    cursor.current = { beatId: activeBeatId, at: next.start, end: next.end };
    setSelectionMarks(marksAt(next.text, next.start, next.end));
    setDraft((d) => setBeatText(d, activeBeatId, next.text));
  };

  /**
   * The new scene from the photo sheet: starting at the beat being edited
   * (it and the ones below move in), or empty after a scene (the "+").
   */
  // The story as it is now, for work that finishes after an await (an
  // upload): building on an older render's draft would undo edits since.
  const latestDraft = useRef(draft);
  useEffect(() => {
    latestDraft.current = draft;
  }, [draft]);

  /** A story with no photos yet (Write it here) takes its first page's
   * photo as its cover. */
  const withCover = (d: StoryDraft, mediaId: string): StoryDraft =>
    d.coverMediaId ? d : { ...d, coverMediaId: mediaId };

  const addScene = (mediaId: string) => {
    if (sheet?.kind !== "new-scene") return;
    const where = sheet.where;
    const current = latestDraft.current;
    if ("beatId" in where) {
      const from = findBeat(current.scenes, where.beatId);
      if (!from || from.beatIndex === 0) return;
      const next = withCover(
        newSceneAt(current, where.beatId, mediaId),
        mediaId
      );
      setDraft(next);
      setActiveSceneId(next.scenes[from.sceneIndex + 1].id);
      // Story view: on to the new scene (it dissolves to the new photo).
      setStoryAt({ scene: from.sceneIndex + 1, beat: 0 });
      pendingFocus.current = { beatId: where.beatId, at: 0 };
      setActiveBeatId(where.beatId);
    } else {
      const next = insertPageAfter(current, where.afterSceneId, {
        mediaId,
        settings: {},
        beats: [],
      });
      if (next) {
        setDraft(withCover(next.draft, mediaId));
        setActiveSceneId(next.sceneId);
        setActiveBeatId(null);
      }
    }
    setSheet(null);
  };

  /** Where the Story view is: the title page (-1) or a page and beat. */
  const [rawStoryAt, setStoryAt] = useState<StoryPlace>({
    scene: -1,
    beat: 0,
  });
  // Pages can be removed while Story view is on them: stay in range.
  const storyAt = clampPlace(rawStoryAt, draft.scenes);

  // The desktop editor's preview follows the Script's selection (the beat
  // with the cursor, else the page picked), and moving in it selects there.
  const wideAt = ((): StoryPlace => {
    const where = activeBeatId ? findBeat(draft.scenes, activeBeatId) : null;
    if (
      where &&
      (!activeSceneId || draft.scenes[where.sceneIndex].id === activeSceneId)
    ) {
      return { scene: where.sceneIndex, beat: where.beatIndex };
    }
    const index = activeSceneId
      ? draft.scenes.findIndex((s) => s.id === activeSceneId)
      : -1;
    return { scene: index, beat: 0 };
  })();
  const moveWide = (at: StoryPlace) => {
    const page = at.scene >= 0 ? draft.scenes[at.scene] : undefined;
    const beat = page?.beats[at.beat];
    setActiveSceneId(page?.id ?? null);
    setActiveBeatId(beat?.id ?? null);
    // Into view in the Script, without taking the cursor from the preview.
    if (beat) {
      fields.current
        .get(beat.id)
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  };

  /**
   * Open a page's settings: its sheet on phones; in the desktop editor,
   * select the page (the preview and settings panel follow).
   */
  const openPage = (
    page: { kind: "title" } | { kind: "scene"; sceneId: string },
    /** The pages to find it in: a page just added isn't in this render's
     * draft yet. */
    scenes = draft.scenes
  ) => {
    if (!isWide) return setSheet(page);
    // Whatever sheet opened it (New section, a song's) is done: the
    // settings panel takes over.
    setSheet(null);
    const picked =
      page.kind === "scene"
        ? scenes.find((s) => s.id === page.sceneId)
        : undefined;
    setActiveSceneId(picked?.id ?? null);
    setActiveBeatId((id) =>
      picked?.beats.some((b) => b.id === id) ? id : null
    );
    setStoryPanelAt(undefined);
    setPanelOpen(true);
  };

  /** Switch views, keeping your place across them. */
  const switchView = (next: "script" | "story") => {
    if (next === view) return;
    if (next === "story") {
      const where = activeBeatId ? findBeat(draft.scenes, activeBeatId) : null;
      const sceneIndex = activeSceneId
        ? draft.scenes.findIndex((s) => s.id === activeSceneId)
        : -1;
      setStoryAt(
        where
          ? { scene: where.sceneIndex, beat: where.beatIndex }
          : { scene: sceneIndex, beat: 0 }
      );
    } else if (storyAt.scene >= 0) {
      const scene = draft.scenes[storyAt.scene];
      const beat = scene?.beats[Math.min(storyAt.beat, scene.beats.length - 1)];
      if (scene) setActiveSceneId(scene.id);
      setActiveBeatId(beat?.id ?? null);
      // Bring that beat into view once the script is back.
      if (beat)
        pendingFocus.current = { beatId: beat.id, at: beat.text.length };
    }
    setSheet(null);
    setView(next);
  };

  /** Which "+" has its Scene · Section · Song choice open. */
  const [adding, setAdding] = useState<string | null | undefined>(undefined);

  /** The photo a new page starts with: the item before it (or the cover). */
  const photoBefore = (afterSceneId: string | null) =>
    draft.scenes.find((s) => s.id === afterSceneId)?.mediaId ??
    draft.coverMediaId;

  /** The "+" choice: a scene or section picks a photo; a song starts now.
   * `splitAt`: the "+" under a beat, so the page goes before this beat (a
   * new scene takes it and the ones below; a section or song splits the
   * scene around it). */
  const addPage = (
    kind: SceneKind,
    afterSceneId: string | null,
    splitAt?: string
  ) => {
    setAdding(undefined);
    if (kind === "scene") {
      setSheet({
        kind: "new-scene",
        where: splitAt ? { beatId: splitAt } : { afterSceneId },
      });
    } else if (kind === "section") {
      setSheet({ kind: "new-section", afterSceneId, splitAt });
    } else {
      setSheet({ kind: "new-song", afterSceneId, splitAt });
    }
  };

  /**
   * The story to add a page to: split first when it goes between beats,
   * at the beat as it is now. The beat may have moved since the "+" (to
   * another scene, or to its scene's start): then no split, and the page
   * goes after the item as asked. `halves`: the split's two scenes.
   */
  const splitFor = (
    afterSceneId: string | null,
    splitAt?: string
  ): { draft: StoryDraft; halves?: [string, string] } => {
    const current = latestDraft.current;
    if (!splitAt) return { draft: current };
    const where = findBeat(current.scenes, splitAt);
    const scene = where ? current.scenes[where.sceneIndex] : undefined;
    if (!where || !scene || scene.id !== afterSceneId || where.beatIndex === 0)
      return { draft: current };
    const split = splitSceneAt(current, splitAt);
    return {
      draft: split,
      halves: [scene.id, split.scenes[where.sceneIndex + 1].id],
    };
  };
  /** Sections and songs added in this session, with the halves of the
   * scene they split when they went between beats: an empty section left
   * behind is dropped (only these: an older one is the writer's), and
   * removing one of these pages joins its halves again. */
  const [fresh, setFresh] = useState<
    Readonly<Record<string, { halves?: [string, string] }>>
  >({});
  const forget = (sceneId: string) =>
    setFresh((m) => {
      const rest = { ...m };
      delete rest[sceneId];
      return rest;
    });

  /** The song was found: now the page joins the story, its sheet keeping
   * what the lookup said (choices, what couldn't be found). */
  const addSong = (song: Song, found?: SongFound) => {
    if (sheet?.kind !== "new-song") return;
    // The photo it sits on: always one (no Song is offered before the
    // first photo); none would mean nothing to show behind it.
    const photo = photoBefore(sheet.afterSceneId);
    if (!photo) return setSheet(null);
    const { draft: base, halves } = splitFor(sheet.afterSceneId, sheet.splitAt);
    const next = insertPageAfter(base, sheet.afterSceneId, {
      mediaId: photo,
      settings: { kind: "song", song },
      beats: [],
    });
    if (!next) return setSheet(null);
    setFresh((m) => ({ ...m, [next.sceneId]: { halves } }));
    setDraft(next.draft);
    setActiveSceneId(next.sceneId);
    setActiveBeatId(null);
    setSongFound(found ? { sceneId: next.sceneId, found } : null);
    openPage({ kind: "scene", sceneId: next.sceneId }, next.draft.scenes);
  };

  /** A section with no words at all, added in this session, isn't kept
   * (one from before is the writer's, words or not). */
  const dropIfEmpty = (sceneId: string) => {
    const added = fresh[sceneId];
    if (!added) return;
    // Kept (it has words): it stays new to this session, so removing it
    // later still joins what it split.
    const page = draft.scenes.find((s) => s.id === sceneId);
    if (!page || sceneKind(page) !== "section") return;
    const words = page.settings.section;
    if (words?.title?.trim() || words?.label?.trim()) return;
    forget(sceneId);
    setDraft((d) => removePage(d, sceneId, added.halves));
  };
  /** A Live story's only page can't go: readers need something to read
   * (the save refuses a Live story with none). */
  const lastLivePage = published.live && draft.scenes.length <= 1;
  /** Remove a page from its settings: one that went between beats in this
   * session joins its scene's halves again. A Live story keeps a page, and
   * a scene (a section or song alone isn't a story). */
  const removeFromSettings = (sceneId: string) => {
    if (published.live) {
      const d = latestDraft.current;
      const rest = d.scenes.filter((s) => s.id !== sceneId);
      if (!rest.length || !hasSomethingToRead(d.coverMediaId, rest)) return;
    }
    const halves = fresh[sceneId]?.halves;
    forget(sceneId);
    setDraft((d) => removePage(d, sceneId, halves));
  };
  /** Phones: closing a section's sheet. */
  const closeSection = (sceneId: string) => {
    dropIfEmpty(sceneId);
    setSheet(null);
  };

  // When the selection moves on: a beat's "+" closes (it would come back
  // open), and in the desktop editor (no sheet to close) an empty section
  // left behind is dropped, as closing its sheet does on phones.
  const [seen, setSeen] = useState({
    scene: activeSceneId,
    beat: activeBeatId,
  });
  if (seen.scene !== activeSceneId || seen.beat !== activeBeatId) {
    setSeen({ scene: activeSceneId, beat: activeBeatId });
    if (
      seen.beat !== activeBeatId &&
      typeof adding === "string" &&
      adding.startsWith("beat:")
    ) {
      setAdding(undefined);
    }
    if (isWide && seen.scene && seen.scene !== activeSceneId) {
      dropIfEmpty(seen.scene);
    }
  }

  const addSection = (mediaId: string) => {
    if (sheet?.kind !== "new-section") return;
    const { draft: base, halves } = splitFor(sheet.afterSceneId, sheet.splitAt);
    const next = insertPageAfter(base, sheet.afterSceneId, {
      mediaId,
      settings: { kind: "section", section: { title: "" } },
      beats: [],
    });
    if (!next) return setSheet(null);
    setFresh((m) => ({ ...m, [next.sceneId]: { halves } }));
    setDraft(withCover(next.draft, mediaId));
    setActiveSceneId(next.sceneId);
    setActiveBeatId(null);
    openPage({ kind: "scene", sceneId: next.sceneId }, next.draft.scenes);
  };

  /** "+" under an item: AddAfter, wired to this editor. `splitAt`: the
   * "+" under a selected beat, which adds before this beat (its next). */
  const addAfter = (
    afterSceneId: string | null,
    label: string,
    splitAt?: string
  ) => {
    // No two songs in a row: Song isn't offered next to one. Between two
    // beats, both sides are the scene.
    const at = draft.scenes.findIndex((s) => s.id === afterSceneId);
    const before = at >= 0 ? draft.scenes[at] : undefined;
    const after = draft.scenes[at + 1];
    // Nor before the first photo: a song sits on the photo before it, and
    // a story with no photos yet has none.
    const nextToSong =
      (!splitAt &&
        ((!!before && sceneKind(before) === "song") ||
          (!!after && sceneKind(after) === "song"))) ||
      (afterSceneId === null && !draft.coverMediaId);
    const key = splitAt ? `beat:${splitAt}` : afterSceneId;
    return (
      <AddAfter
        label={label}
        open={adding === key}
        onOpen={() => setAdding(key)}
        onClose={() => setAdding(undefined)}
        onPick={(kind) => addPage(kind, afterSceneId, splitAt)}
        noSong={nextToSong}
      />
    );
  };

  // Scenes are numbered among themselves: sections and songs aren't scenes.
  const sceneNumbers = new Map<string, number>();
  for (const scene of draft.scenes) {
    if (sceneKind(scene) === "scene") {
      sceneNumbers.set(scene.id, sceneNumbers.size + 1);
    }
  }

  // The drag list's ids, the same array until scenes are added, removed or
  // moved: a new one each keystroke re-renders every scene (dnd-kit's
  // context changes).
  const sceneIdList = draft.scenes.map((s) => s.id).join(" ");
  const sortableScenes = useMemo(
    () =>
      sceneIdList ? sceneIdList.split(" ").map((id) => `scene:${id}`) : [],
    [sceneIdList]
  );

  // The Script's handlers, the same functions every render, so a scene
  // that didn't change isn't re-rendered as you type (`ScriptScene`).
  const registerField = useCallback(
    (beatId: string, el: HTMLTextAreaElement | null) => {
      if (el) fields.current.set(beatId, el);
      else fields.current.delete(beatId);
    },
    []
  );
  const changeBeatText = useCallback(
    (beatId: string, text: string) =>
      setDraft((d) => setBeatText(d, beatId, text)),
    []
  );
  const openSceneSettings = useStableCallback((sceneId: string) => {
    setActiveSceneId(sceneId);
    openPage({ kind: "scene", sceneId });
  });
  const stableBeatFocus = useStableCallback(onBeatFocus);
  const writeFirstBeat = useStableCallback((sceneId: string) => {
    const result = firstBeat(draft, sceneId);
    if (!result) return;
    pendingFocus.current = { beatId: result.beatId, at: 0 };
    setActiveSceneId(sceneId);
    setActiveBeatId(result.beatId);
    setDraft(result.draft);
  });
  const stableSelection = useStableCallback(onSelection);
  const removeBeat = useStableCallback((beatId: string) => merge(beatId));
  const openAdding = useCallback((key: string) => setAdding(key), []);
  const closeAdding = useCallback(() => setAdding(undefined), []);
  const pickAdding = useStableCallback(
    (kind: SceneKind, afterSceneId: string, splitAt?: string) =>
      addPage(kind, afterSceneId, splitAt)
  );
  const coverMedia = draft.coverMediaId
    ? mediaById.get(draft.coverMediaId)
    : undefined;

  // Drag and drop: beats move between scenes while dragging; scenes and
  // beats within a scene settle on drop.
  const sensors = useSensors(
    useSensor(PointerSensor, POINTER_OPTIONS),
    useSensor(KeyboardSensor, KEYBOARD_OPTIONS)
  );

  // A keyboard move into another scene is already placed; the drop mustn't
  // reorder it again within that scene.
  const crossedByKeyboard = useRef(false);

  const onDragOver = ({ active, over, activatorEvent }: DragOverEvent) => {
    if (!over || kindOf(active.id) !== "beat") return;
    const beatId = idOf(active.id);
    setDraft((current) => {
      const from = findBeat(current.scenes, beatId);
      if (!from) return current;
      let toScene: number;
      let toIndex: number;
      if (kindOf(over.id) === "drop") {
        toScene = current.scenes.findIndex((s) => s.id === idOf(over.id));
        toIndex = 0;
      } else {
        const to = findBeat(current.scenes, idOf(over.id));
        if (!to || to.sceneIndex === from.sceneIndex) return current;
        toScene = to.sceneIndex;
        if (activatorEvent instanceof KeyboardEvent) {
          crossedByKeyboard.current = true;
          // One arrow press crosses the scene break by one place.
          toIndex =
            to.sceneIndex < from.sceneIndex
              ? current.scenes[to.sceneIndex].beats.length
              : 0;
        } else {
          const translated = active.rect.current.translated;
          const below =
            translated && translated.top > over.rect.top + over.rect.height / 2;
          toIndex = to.beatIndex + (below ? 1 : 0);
        }
      }
      if (toScene < 0 || toScene === from.sceneIndex) return current;
      const beat = current.scenes[from.sceneIndex].beats[from.beatIndex];
      const scenes = current.scenes.map((scene, i) => {
        if (i === from.sceneIndex) {
          return {
            ...scene,
            beats: scene.beats.filter((b) => b.id !== beatId),
          };
        }
        if (i === toScene) {
          const beats = [...scene.beats];
          beats.splice(toIndex, 0, beat);
          return { ...scene, beats };
        }
        return scene;
      });
      return { ...current, scenes };
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const crossed = crossedByKeyboard.current;
    crossedByKeyboard.current = false;
    if (!over || active.id === over.id) return;
    if (kindOf(active.id) === "scene") {
      setDraft((current) => {
        const from = current.scenes.findIndex((s) => s.id === idOf(active.id));
        const to = current.scenes.findIndex((s) => s.id === idOf(over.id));
        if (from < 0 || to < 0) return current;
        return { ...current, scenes: arrayMove(current.scenes, from, to) };
      });
      return;
    }
    if (kindOf(over.id) !== "beat" || crossed) return;
    setDraft((current) => {
      const from = findBeat(current.scenes, idOf(active.id));
      const to = findBeat(current.scenes, idOf(over.id));
      if (!from || !to || from.sceneIndex !== to.sceneIndex) return current;
      const scenes = current.scenes.map((scene, i) =>
        i === from.sceneIndex
          ? {
              ...scene,
              beats: arrayMove(scene.beats, from.beatIndex, to.beatIndex),
            }
          : scene
      );
      return { ...current, scenes };
    });
  };

  /** The scene a swap or focal sheet is for, and its photo. */
  const photoSceneIndex =
    sheet?.kind === "swap" || sheet?.kind === "focal"
      ? draft.scenes.findIndex((s) => s.id === sheet.sceneId)
      : -1;
  const photoScene =
    photoSceneIndex >= 0 ? draft.scenes[photoSceneIndex] : null;
  const photoMedia = photoScene ? mediaById.get(photoScene.mediaId) : undefined;
  // Photo and focal sheets return to the scene's settings; from Story
  // view (opened from its bar) they close back to the stage.
  const backToScene = () =>
    setSheet(
      photoScene && view === "script" && !isWide
        ? { kind: "scene", sceneId: photoScene.id }
        : null
    );

  // Preview: the reader, as readers will see this draft, from a chosen page.
  // The editor steps aside (its state stays) and comes back on close.
  const draftStory = useMemo(
    () => storyWithDraft(story, draft),
    [story, draft]
  );
  /** No photos to show yet (Write it here, or every scene removed): the
   * script leads with Add your first scene, the preview is an empty stage,
   * and there's nothing to play. */
  const blank = !draft.scenes.length || !draft.coverMediaId;
  /** The first scene: its photo sheet, after the title page. */
  const addFirstScene = () => addPage("scene", null);
  if (preview) {
    const close = () => setPreview(undefined);
    const start = preview === "start" ? undefined : preview;
    // The desktop editor on its phone frame: play it as a phone shows it,
    // in a phone-sized frame (the reader's own close button and Escape).
    // Scroll scrolls a box of its own there.
    if (isWide && previewScreen === "phone") {
      return (
        <div className="fixed inset-0 bg-bg-sunken p-6">
          <DeviceFrame screen="phone">
            {draftStory.mode === "scroll" ? (
              <ScrollReader
                story={draftStory}
                start={start}
                onExit={close}
                box={{ screen: "phone" }}
              />
            ) : (
              <SlideReader story={draftStory} start={start} onExit={close} />
            )}
          </DeviceFrame>
        </div>
      );
    }
    if (draftStory.mode === "scroll") {
      return <ScrollReader story={draftStory} start={start} onExit={close} />;
    }
    return <SlideReader story={draftStory} start={start} onExit={close} />;
  }

  /** Preview from the selected page (the title page when none is). */
  const playFromSelected = () =>
    openPreview(
      activeSceneIndex >= 0 ? { scene: activeSceneIndex, beat: 0 } : "start"
    );
  const playLabel =
    activeSceneIndex >= 0
      ? "Preview from the selected page"
      : "Preview from the beginning";
  // Publish, or Live once it is: both open the Publish sheet.
  const publishControl = published.live ? (
    <button
      type="button"
      onClick={() => setSheet({ kind: "publish" })}
      aria-label="Live: share or unpublish"
      className="flex h-9 items-center gap-2 rounded-md border border-control px-3 hover:border-border-strong focus-visible:outline-2 focus-visible:outline-accent"
    >
      <StatusDot status="live" label="Live" />
    </button>
  ) : (
    <Button size="compact" onClick={() => setSheet({ kind: "publish" })}>
      Publish
    </Button>
  );

  const header = (
    <header
      ref={headerRef}
      hidden={view === "story"}
      className="sticky top-0 z-10 border-b border-border bg-bg/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm"
      onKeyDown={(event) => {
        if (event.key === "Escape" && menuOpen) setMenuOpen(false);
      }}
    >
      <ColorBars />
      {/* The back chevron's and play button's drawn shapes both sit on
            the page's 16px edge; the icon buttons sit flush, so the title
            gets the room. */}
      <div
        className={`flex items-center gap-1 py-2 ${isWide ? "px-3" : "mx-auto max-w-md"}`}
      >
        <Link
          href={home}
          aria-label={
            home === "/stories"
              ? "Back to your stories"
              : "Back to growth stories"
          }
          className="-ml-0.5 flex size-11 shrink-0 items-center justify-center rounded-md text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
        >
          <ChevronLeftIcon />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate descender-room type-display-title">
            {draft.title || "Untitled"}
          </h1>
          <p className="truncate type-label-small text-ink-muted">
            {sceneCount} {sceneCount === 1 ? "scene" : "scenes"} ·{" "}
            {draft.mode === "scroll" && (
              <>
                {wordsLabel(
                  draft.scenes.reduce((n, scene) => n + sceneWords(scene), 0)
                )}{" "}
                ·{" "}
              </>
            )}
            <SaveStatusLabel status={status} onRetry={retry} />
          </p>
        </div>
        {isWide ? (
          <div className="flex shrink-0 items-center">
            <div className="mr-3 flex items-center">
              <Segmented<Screen>
                label="Preview on"
                quiet
                value={previewScreen}
                options={SCREEN_OPTIONS}
                onChange={setPreviewScreen}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                // The page's settings (Story settings has its own button).
                setStoryPanelAt(undefined);
                setPanelOpen(!panelOpen || panelShowsStory);
              }}
              aria-label={
                panelOpen ? "Hide page settings" : "Show page settings"
              }
              aria-pressed={panelOpen && !panelShowsStory}
              className={`${headerButton} aria-pressed:text-accent`}
            >
              <PanelIcon />
            </button>
            <button
              type="button"
              onClick={toggleStoryPanel}
              aria-label="Story settings"
              aria-pressed={panelOpen && panelShowsStory}
              className={`${headerButton} aria-pressed:text-accent`}
            >
              <SettingsIcon />
            </button>
            <button
              type="button"
              onClick={playFromSelected}
              aria-label={playLabel}
              disabled={blank}
              className={headerButton}
            >
              <PlayIcon />
            </button>
            {/* Publish (or Live) last, on the far right. */}
            <div className="ml-2 flex items-center">{publishControl}</div>
          </div>
        ) : (
          // Phones and tablets: everything behind ☰, which drops down a
          // row of captioned icons under the header.
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? "Close menu" : "Menu"}
            aria-expanded={menuOpen}
            aria-controls="editor-menu"
            className={headerButton}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        )}
      </div>
      {!isWide && menuOpen && (
        <nav
          id="editor-menu"
          aria-label="Story actions"
          className="absolute inset-x-0 top-full border-b border-border bg-bg shadow-float"
        >
          <div className="mx-auto flex max-w-md justify-around px-2 py-1">
            {storyViewOffered && (
              <button
                type="button"
                onClick={() => menuAction(() => switchView("story"))}
                className={menuItem}
              >
                <StoryViewIcon />
                STORY VIEW
              </button>
            )}
            <button
              type="button"
              onClick={() => menuAction(playFromSelected)}
              aria-label={playLabel}
              disabled={blank}
              className={menuItem}
            >
              <PlayIcon />
              PREVIEW
            </button>
            <button
              type="button"
              onClick={() => menuAction(() => setSheet({ kind: "story" }))}
              className={menuItem}
            >
              <SettingsIcon />
              SETTINGS
            </button>
            <button
              type="button"
              onClick={() => menuAction(() => setSheet({ kind: "publish" }))}
              aria-label={
                published.live ? "Live: share or unpublish" : "Publish"
              }
              className={menuItem}
            >
              {published.live ? (
                <span className="flex size-5 items-center justify-center">
                  <span className="size-2.5 rounded-full bg-live shadow-ring-live" />
                </span>
              ) : (
                <PublishIcon />
              )}
              {published.live ? "LIVE" : "PUBLISH"}
            </button>
          </div>
        </nav>
      )}
    </header>
  );

  const alerts = (
    <>
      {status === "signed-out" && (
        <div
          role="alert"
          className="mx-4 mt-3 flex max-w-md items-center gap-3 rounded-md border border-attention/60 bg-surface px-4 py-3 md:mx-auto"
        >
          <span
            aria-hidden
            className="size-2 shrink-0 rounded-full bg-attention"
          />
          <p className="flex-1 type-ui-small text-ink">
            Signed out, so changes aren&apos;t saving.{" "}
            <a
              href="/login"
              target="_blank"
              rel="noreferrer"
              className="text-accent underline"
            >
              Sign in
            </a>{" "}
            in a new tab, then retry. Your changes are still here.
          </p>
          <button
            type="button"
            onClick={() => void retry()}
            className={buttonClasses("secondary", "tool") + " shrink-0 px-3"}
          >
            Retry
          </button>
        </div>
      )}
      {status === "conflict" && (
        <div
          role="alert"
          className="mx-4 mt-3 flex max-w-md items-center gap-3 rounded-md border border-attention/60 md:mx-auto bg-surface px-4 py-3"
        >
          <span
            aria-hidden
            className="size-2 shrink-0 rounded-full bg-attention"
          />
          <p className="flex-1 type-ui-small text-ink">
            Changed in another window. Reload to keep editing.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className={buttonClasses("secondary", "tool") + " shrink-0 px-3"}
          >
            Reload
          </button>
        </div>
      )}
    </>
  );

  /** Story view: full screen, or in the desktop editor's frame. */
  const renderStoryView = (embedded: boolean) =>
    blank ? (
      // No scene to stage yet: the title (over its cover, once there's
      // one, darkened as the title page is) and the one thing to do.
      <div
        className={`flex flex-col items-center justify-center gap-6 overflow-hidden bg-bg-sunken px-6 text-center ${embedded ? "absolute inset-0" : "relative min-h-svh"}`}
      >
        {coverMedia && (
          <>
            <Image
              src={mediaUrl(coverMedia.storagePath)}
              alt=""
              fill
              sizes="100vw"
              className="object-cover"
              style={{ objectPosition: focalPosition(focalOf(coverMedia)) }}
            />
            <Scrim strength={DEFAULT_SCRIM} position={CENTRED_TEXT} />
          </>
        )}
        <p className="relative line-clamp-3 type-display-cover text-ink text-shadow-beat">
          {draft.title.trim() || "Untitled"}
        </p>
        <Button size="tool" onClick={addFirstScene} className="relative gap-2">
          <PlusIcon />
          Add your first scene
        </Button>
        {/* Phones: the Story view has no header; back to the Script (its
            last scene was removed while here). */}
        {!embedded && (
          <button
            type="button"
            onClick={() => switchView("script")}
            aria-label="Back to the script"
            className="absolute top-[calc(env(safe-area-inset-top)+12px)] left-3 flex size-11 cursor-pointer items-center justify-center rounded-sm bg-bg/50 text-ink backdrop-blur-sm hover:bg-bg/70 focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ChevronLeftIcon />
          </button>
        )}
      </div>
    ) : (
      <StoryView
        story={draftStory}
        at={embedded ? wideAt : storyAt}
        onMove={embedded ? moveWide : setStoryAt}
        embedded={embedded}
        screen={embedded ? previewScreen : undefined}
        onBeatText={(beatId, text) =>
          setDraft((d) => setBeatText(d, beatId, text))
        }
        onOpenPage={(sceneId) => openPage({ kind: "scene", sceneId })}
        onPlay={(from) => openPreview(from ?? "start")}
        onBack={() => switchView("script")}
        onStorySettings={() => setSheet({ kind: "story" })}
        look={{
          darkness: (sceneId) => {
            const page = draft.scenes.find((x) => x.id === sceneId);
            const { autoDarkness, minDarkness } = darknessFor(
              page?.mediaId ?? ""
            );
            const scrim = page?.settings.scrim;
            return {
              value: scrim === undefined ? undefined : Math.round(scrim * 100),
              auto: autoDarkness,
              min: minDarkness,
            };
          },
          onDarkness: (sceneId, value) =>
            setDraft((d) => {
              const page = d.scenes.find((x) => x.id === sceneId);
              return page
                ? setSceneSettings(d, sceneId, {
                    ...page.settings,
                    scrim: value === undefined ? undefined : value / 100,
                  })
                : d;
            }),
          onPhoto: (sceneId) =>
            setSheet(
              sceneId === "cover"
                ? { kind: "cover-swap" }
                : { kind: "swap", sceneId }
            ),
          onFocal: (sceneId) =>
            setSheet(
              sceneId === "cover"
                ? { kind: "cover-focal" }
                : { kind: "focal", sceneId }
            ),
          tooLongForFont: (text) =>
            !!longBeatWarning && plainText(text).length > SHORT_BEAT_MAX_CHARS,
        }}
        onScenePosition={(sceneId, screen, cell) =>
          setDraft((d) => {
            const page = d.scenes.find((s) => s.id === sceneId);
            if (!page) return d;
            // Back on the story's own place: no override for this screen.
            const story = storyTextPosition(d)[screen];
            const override = { ...page.settings.textPosition };
            if (story.v === cell.v && story.h === cell.h) {
              delete override[screen];
            } else {
              override[screen] = cell;
            }
            return setSceneSettings(d, sceneId, {
              ...page.settings,
              textPosition: Object.keys(override).length ? override : undefined,
            });
          })
        }
        onTitlePosition={(patch) =>
          setDraft((d) => ({
            ...d,
            settings: {
              ...d.settings,
              cover: { textPosition: { ...coverPosition(d), ...patch } },
            },
          }))
        }
        onSectionPosition={(sceneId, patch) =>
          setDraft((d) => {
            const page = d.scenes.find((s) => s.id === sceneId);
            return page
              ? setSceneSettings(d, sceneId, {
                  ...page.settings,
                  titlePosition: {
                    ...DEFAULT_COVER_POSITION,
                    ...page.settings.titlePosition,
                    ...patch,
                  },
                })
              : d;
          })
        }
      />
    );

  /** The Script itself: the title page and every page, in order. */
  const scriptContent = (
    <>
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          crossedByKeyboard.current = false;
        }}
      >
        <SortableContext
          items={sortableScenes}
          strategy={verticalListSortingStrategy}
        >
          {/* The title page: always first, never moves. */}
          <div className="mb-2 flex flex-col gap-0.5">
            {/* With no cover yet, an empty thumbnail: the first scene's
                photo becomes it. */}
            <SceneRow
              label="TITLE PAGE"
              opens="Title page"
              note={draft.title}
              photoSrc={
                coverMedia ? mediaUrl(coverMedia.storagePath) : undefined
              }
              photoAlt=""
              focal={coverMedia ? focalOf(coverMedia) : { x: 0.5, y: 0.5 }}
              onOpen={() => openPage({ kind: "title" })}
            />
            {/* Only when the story doesn't open with a song: a way to put
                  one (or anything) back right after the title page. */}
            {blank ? (
              // Nothing yet: the one thing to do.
              <Button
                variant="secondary"
                size="tool"
                onClick={addFirstScene}
                className="mt-2 w-full gap-2"
              >
                <PlusIcon />
                Add your first scene
              </Button>
            ) : (
              (!draft.scenes[0] || sceneKind(draft.scenes[0]) !== "song") && (
                <>
                  {/* Where a soundtrack goes: say so, right after the title. */}
                  <button
                    type="button"
                    onClick={() => addPage("song", null)}
                    className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-border-strong px-3 py-2 text-ink-muted transition-colors hover:border-ink-faint hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <MusicIcon />
                    <span className="type-label">Score it</span>
                  </button>
                  {addAfter(null, "Add after the title page")}
                </>
              )
            )}
          </div>
          <ol className="flex flex-col gap-2">
            {draft.scenes.map((scene, index) => {
              const media = mediaById.get(scene.mediaId);
              if (!media) return null;
              const tooLong =
                longBeatWarning &&
                scene.beats.some(
                  (b) => plainText(b.text).length > SHORT_BEAT_MAX_CHARS
                );
              // Scroll: a scene too short for its photo to land on desktop
              // turns its word count (or BREATHER) yellow.
              const short =
                draft.mode === "scroll" && shortForDesktop(draft.scenes, index);
              return (
                <ScriptScene
                  key={scene.id}
                  scene={scene}
                  mode={draft.mode}
                  number={sceneNumbers.get(scene.id) ?? 0}
                  media={media}
                  focal={focalOf(media)}
                  attention={
                    tooLong
                      ? longBeatWarning
                      : short
                        ? scene.beats.length
                          ? wordsLabel(sceneWords(scene))
                          : "BREATHER"
                        : undefined
                  }
                  attentionDescription={
                    !tooLong && short ? "short for desktop" : undefined
                  }
                  selected={scene.id === activeSceneId}
                  activeBeatId={activeBeatId}
                  registerField={registerField}
                  onOpenSettings={openSceneSettings}
                  onBeatFocus={stableBeatFocus}
                  onWrite={writeFirstBeat}
                  onBeatChange={changeBeatText}
                  onCursor={stableSelection}
                  fontMarks={fontMarks}
                  onRemoveBeat={removeBeat}
                  adding={
                    adding === scene.id ||
                    scene.beats.some((b) => adding === `beat:${b.id}`)
                      ? (adding ?? undefined)
                      : undefined
                  }
                  noSongAfter={
                    sceneKind(scene) === "song" ||
                    (!!draft.scenes[index + 1] &&
                      sceneKind(draft.scenes[index + 1]) === "song")
                  }
                  onAddOpen={openAdding}
                  onAddClose={closeAdding}
                  onAddPick={pickAdding}
                />
              );
            })}
          </ol>
        </SortableContext>
      </DndContext>
    </>
  );

  /** Beat tools: while a beat is being edited, in the Script. */
  const beatTools = (placement?: string) =>
    activeScene && activeBeatIndex !== null ? (
      <Toolbar
        label="Beat tools"
        placement={placement}
        actions={[
          { label: "Split", icon: <SplitIcon />, onClick: split },
          {
            label: "Merge",
            icon: <MergeIcon />,
            onClick: () => merge(),
            disabled: isFirstBeat,
          },
          {
            label: "Heading",
            icon: <HeadingIcon />,
            onClick: () =>
              activeBeatId && setDraft(toggleHeading(draft, activeBeatId)),
            pressed: isHeading,
          },
          // A heading is Gloock (no bold or italic); a font without one
          // doesn't offer it.
          {
            label: "Bold",
            icon: <BoldIcon />,
            onClick: () => format("bold"),
            pressed: !isHeading && selectionMarks.bold,
            disabled: isHeading || !fontMarks.bold,
          },
          {
            label: "Italic",
            icon: <ItalicIcon />,
            onClick: () => format("italic"),
            pressed: !isHeading && selectionMarks.italic,
            disabled: isHeading || !fontMarks.italic,
          },
        ]}
      />
    ) : null;

  /**
   * A page's settings: a sheet on phones, the settings panel (inline) in
   * the desktop editor. The title page, or a scene, section or song.
   */
  const pageSettings = (
    page: { kind: "title" } | { kind: "scene"; sceneId: string }
  ) => {
    const sceneId = page.kind === "scene" ? page.sceneId : "";
    const index = draft.scenes.findIndex((s) => s.id === sceneId);
    return (
      <>
        {page.kind === "title" && (
          <TitlePageSheet
            open
            onClose={() => setSheet(null)}
            draft={draft}
            media={story.media}
            focalOf={focalOf}
            onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
            onFocal={() => setSheet({ kind: "cover-focal", from: "title" })}
            onAddCover={() => setSheet({ kind: "cover-swap" })}
          />
        )}
        {page.kind === "scene" &&
          index >= 0 &&
          sceneKind(draft.scenes[index]) === "section" && (
            <SectionSheet
              canRemove={!lastLivePage}
              open
              onClose={() => closeSection(sceneId)}
              settings={draft.scenes[index].settings}
              photo={photoProps(draft.scenes[index].mediaId)}
              onChange={(settings) =>
                setDraft((d) => setSceneSettings(d, sceneId, settings))
              }
              onSwapPhoto={() => setSheet({ kind: "swap", sceneId: sceneId })}
              onRemove={() => {
                removeFromSettings(sceneId);
                setSheet(null);
                setActiveSceneId(null);
              }}
            />
          )}
        {page.kind === "scene" &&
          index >= 0 &&
          sceneKind(draft.scenes[index]) === "song" && (
            <SongSheet
              canRemove={!lastLivePage}
              open
              onClose={() => {
                setSongFound(null);
                setSheet(null);
              }}
              storyId={story.id}
              song={draft.scenes[index].settings.song}
              found={
                songFound?.sceneId === sceneId ? songFound.found : undefined
              }
              onSong={(song) => {
                // Picked or filled in: what the lookup said is done with.
                setSongFound(null);
                setDraft((d) => {
                  const page = d.scenes.find((s) => s.id === sceneId);
                  return page
                    ? setSceneSettings(d, page.id, { ...page.settings, song })
                    : d;
                });
              }}
              onRemove={() => {
                removeFromSettings(sceneId);
                setSheet(null);
                setActiveSceneId(null);
              }}
            />
          )}
        {page.kind === "scene" &&
          index >= 0 &&
          sceneKind(draft.scenes[index]) === "scene" && (
            <SceneSettingsSheet
              open
              onClose={() => setSheet(null)}
              mode={draft.mode}
              autoPlay={autoPlays(draft)}
              sceneNumber={sceneNumbers.get(sceneId) ?? 1}
              beatCount={draft.scenes[index].beats.length}
              words={sceneWords(draft.scenes[index])}
              {...darknessFor(draft.scenes[index].mediaId)}
              photo={photoProps(draft.scenes[index].mediaId)}
              {...previewFor(draft.scenes[index])}
              onSwapPhoto={() => setSheet({ kind: "swap", sceneId: sceneId })}
              onFocal={() => setSheet({ kind: "focal", sceneId: sceneId })}
              shortForDesktop={
                draft.mode === "scroll" && shortForDesktop(draft.scenes, index)
              }
              settings={draft.scenes[index].settings}
              // The last scene can't go (its words would have nowhere to go),
              // nor a Live story's last scene (readers need one, a section
              // or song alone isn't a story); an empty draft's can.
              canRemove={
                sceneCount > 1 ||
                (draft.scenes[index].beats.length === 0 && !published.live)
              }
              onChange={(settings) =>
                setDraft((d) => setSceneSettings(d, sceneId, settings))
              }
              onRemove={() => {
                removeFromSettings(sceneId);
                setSheet(null);
                setActiveSceneId(null);
              }}
            />
          )}
      </>
    );
  };

  const sheets = (
    <>
      {sheet?.kind === "publish" && (
        <PublishSheet
          siteUrl={siteUrl}
          fromRiff={fromRiff}
          storyId={story.id}
          username={username}
          title={draft.title || "Untitled"}
          live={published.live}
          lockedSlug={published.lockedSlug}
          ready={hasSomethingToRead(draft.coverMediaId, draft.scenes)}
          saved={status === "saved" && isClean()}
          post={post}
          hasReaderLink={!!story.readerLink && !story.readerLink.post}
          onClose={() => setSheet(null)}
          onChange={setPublished}
          onPost={(url, link) => {
            setPost(url);
            // Preview ends with it.
            setStory((s) => ({ ...s, readerLink: link }));
          }}
        />
      )}
      {sheet?.kind === "story" && (
        <StorySettingsSheet
          open
          onClose={() => setSheet(null)}
          draft={draft}
          onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
        />
      )}
      {(sheet?.kind === "title" || sheet?.kind === "scene") &&
        pageSettings(sheet)}
      {sheet?.kind === "new-scene" && (
        <PhotoSheet
          open
          onClose={() => setSheet(null)}
          mode="new-scene"
          {...("beatId" in sheet.where
            ? {
                title: "New scene from here",
                preview: beatText(draft, sheet.where.beatId),
              }
            : { title: "Insert scene" })}
          media={story.media.map((m) => ({ ...m, focal: focalOf(m) }))}
          usedMediaIds={usedMediaIds}
          onAddPhotos={addPhotos}
          onRemovePhoto={deletePhoto}
          onNewScene={addScene}
        />
      )}
      {sheet?.kind === "new-song" && (
        <SongSheet
          open
          onClose={() => setSheet(null)}
          storyId={story.id}
          song={undefined}
          onSong={addSong}
        />
      )}
      {sheet?.kind === "new-section" && (
        <PhotoSheet
          open
          onClose={() => setSheet(null)}
          mode="new-scene"
          title="New section"
          media={story.media.map((m) => ({ ...m, focal: focalOf(m) }))}
          usedMediaIds={usedMediaIds}
          onAddPhotos={addPhotos}
          onRemovePhoto={deletePhoto}
          onNewScene={addSection}
        />
      )}
      {sheet?.kind === "swap" && photoScene && (
        <PhotoSheet
          open
          onClose={backToScene}
          mode="swap"
          media={story.media.map((m) => ({ ...m, focal: focalOf(m) }))}
          sceneNumber={sceneNumbers.get(photoScene.id) ?? 1}
          currentMediaId={photoScene.mediaId}
          usedMediaIds={usedMediaIds}
          onAddPhotos={addPhotos}
          onRemovePhoto={deletePhoto}
          onSwap={(mediaId) => {
            setDraft((d) => replacePhoto(d, photoScene.id, mediaId));
            backToScene();
          }}
        />
      )}
      {sheet?.kind === "cover-swap" && (
        <PhotoSheet
          open
          onClose={() => setSheet(null)}
          mode="swap"
          media={story.media.map((m) => ({ ...m, focal: focalOf(m) }))}
          place="TITLE PAGE"
          currentMediaId={draft.coverMediaId ?? undefined}
          usedMediaIds={usedMediaIds}
          onAddPhotos={addPhotos}
          onRemovePhoto={deletePhoto}
          onSwap={(mediaId) => {
            setDraft((d) => ({ ...d, coverMediaId: mediaId }));
            setSheet(null);
          }}
        />
      )}
      {sheet?.kind === "cover-focal" && coverMedia && (
        <FocalSheet
          open
          onClose={() =>
            setSheet(
              sheet.from === "title" && !isWide ? { kind: "title" } : null
            )
          }
          media={coverMedia}
          focal={focalOf(coverMedia)}
          place="TITLE PAGE"
          onChange={({ x, y }) =>
            setDraft((d) => setFocal(d, coverMedia.id, x, y))
          }
        />
      )}
      {sheet?.kind === "focal" && photoScene && photoMedia && (
        <FocalSheet
          open
          onClose={backToScene}
          media={photoMedia}
          focal={focalOf(photoMedia)}
          sceneNumber={sceneNumbers.get(photoScene.id) ?? 1}
          onChange={({ x, y }) =>
            setDraft((d) => setFocal(d, photoMedia.id, x, y))
          }
        />
      )}
    </>
  );

  // The desktop editor: Script, the story in a device frame, and the page's
  // settings (DESIGN-SYSTEM.md → Desktop editor).
  if (isWide) {
    return (
      <div className="flex h-svh flex-col bg-bg">
        {header}
        {alerts}
        <div className="flex min-h-0 flex-1">
          {/* Originals dropped anywhere on the Script swap in (Photo
              Check's drop). */}
          <div
            className="relative flex w-[360px] shrink-0 border-r border-border"
            {...originalsDrop.props}
          >
            {originalsDrop.dragging && (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-3 z-40 flex items-center justify-center rounded-md border-2 border-dashed border-accent bg-bg-sunken/85 px-6 text-center"
              >
                <div className="flex flex-col gap-2">
                  <p className="type-ui-heading text-ink">Drop photos</p>
                  <p className="type-ui-small text-ink-muted">
                    Sharper copies of your photos swap in.{" "}
                    {newPhotosAsScenes(published.live, sceneCount)
                      ? "New ones become scenes at the end."
                      : "New ones wait under Not in a scene yet."}
                  </p>
                </div>
              </div>
            )}
            <main
              aria-label="Script"
              className="min-w-0 flex-1 overflow-y-auto px-4 pt-3 pb-36"
            >
              {(originals.status || originals.note) && (
                <p
                  aria-live="polite"
                  // Pinned to the top of the Script, so what a drop did is
                  // seen wherever it's scrolled to.
                  className="sticky -top-3 z-10 -mx-4 -mt-3 mb-3 flex items-center justify-between gap-2 border-b border-border bg-bg px-4 py-2 type-label-small text-ink-muted"
                >
                  <span className="flex items-center gap-2">
                    {originals.status && <TuningMark />}
                    {originals.status ?? originals.note}
                  </span>
                  {!originals.status && (
                    <button
                      type="button"
                      onClick={originals.clearNote}
                      aria-label="Dismiss"
                      className="flex size-7 cursor-pointer items-center justify-center rounded-sm text-ink-faint hover:text-ink focus-visible:outline-2 focus-visible:outline-accent [&_svg]:size-4"
                    >
                      <CloseIcon />
                    </button>
                  )}
                </p>
              )}
              {scriptContent}
            </main>
          </div>
          <section
            aria-label="Preview"
            className="relative min-w-0 flex-1 bg-bg-sunken p-6"
          >
            <DeviceFrame screen={previewScreen}>
              {renderStoryView(true)}
            </DeviceFrame>
          </section>
          {panelOpen && (
            <aside
              aria-label={panelShowsStory ? "Story settings" : "Page settings"}
              className="w-[340px] shrink-0 overflow-y-auto border-l border-border"
            >
              <SheetPanel>
                {panelShowsStory ? (
                  <StorySettingsSheet
                    open
                    onClose={() => setStoryPanelAt(undefined)}
                    draft={draft}
                    onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
                  />
                ) : (
                  pageSettings(
                    wideAt.scene < 0 || !draft.scenes[wideAt.scene]
                      ? { kind: "title" }
                      : {
                          kind: "scene",
                          sceneId: draft.scenes[wideAt.scene].id,
                        }
                  )
                )}
              </SheetPanel>
            </aside>
          )}
        </div>
        {beatTools("left-3 w-[336px]")}
        {sheets}
      </div>
    );
  }

  return (
    <div className="min-h-svh bg-bg pb-[env(safe-area-inset-bottom)]">
      {header}
      {alerts}
      {view === "story" && renderStoryView(false)}
      <main
        className="mx-auto max-w-md px-4 pt-3 pb-36"
        hidden={view === "story"}
      >
        {scriptContent}
      </main>
      {view === "script" && beatTools()}
      {sheets}
    </div>
  );
}

/** A Story view place that still exists: pages can be removed under it. */
function clampPlace(at: StoryPlace, scenes: StoryDraft["scenes"]): StoryPlace {
  if (at.scene < scenes.length) {
    const beats = at.scene >= 0 ? scenes[at.scene].beats.length : 0;
    return at.beat > 0 && at.beat >= beats
      ? { scene: at.scene, beat: Math.max(0, beats - 1) }
      : at;
  }
  return { scene: scenes.length - 1, beat: 0 };
}
