"use client";

import {
  MAX_PHOTOS_PER_STORY,
  PITCHES_FULL_NOTE,
  STORIES_FULL_NOTE,
} from "@/lib/limits";
import { imageSize } from "@/lib/story/decode";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createDraftStory, deleteStory } from "@/app/stories/actions";
import { splitMarked } from "@/lib/story/inline";
import {
  addPhoto,
  loadStoryIfChanged,
  saveStory,
} from "@/app/edit/[storyId]/actions";
import {
  type PhotoPixels,
  fingerprintOf,
  matchPhotos,
  samplePhoto,
} from "@/lib/import/match";
import {
  addedEntries,
  coverAt,
  docEntries,
  isSmall,
  longSide,
  type PhotoEntry,
  planScenes,
  type Removed,
} from "@/lib/import/plan";
import {
  type ImportBeat,
  type ImportBlock,
  importTitle,
  type Pairing,
  pairScenes,
  guessMode,
  guessPace,
  guessPairing,
} from "@/lib/import/scenes";
import type { ImportPhoto, ImportSource } from "@/lib/import/source";
import {
  type Placement,
  remapPlacements,
  scratchLayout,
} from "@/lib/import/scratch";
import { textToBlocks } from "@/lib/import/text";
import type { StoryDraft } from "@/lib/story/draft";
import { photoForUpload } from "@/lib/story/resize-photo";
import { appendFocal, guessFocal } from "@/lib/story/photo-measure";
import {
  DEFAULT_FOCAL,
  type FocalPoint,
  NEW_STORY_SETTINGS,
  type Story,
  type Pace,
  type StoryMode,
} from "@/lib/story/types";
import type { ImportProgress } from "./ImportWords";

/** The save's limits (`storyDraftSchema`): title characters, scenes,
 * beats per scene, characters per beat. */
const MAX_TITLE = 200;
const MAX_SCENES = 500;
const MAX_BEATS = 200;
const MAX_CHARS = 5000;

/** A beat's words within the save's limit: long ones split at a space. */
function chunks(text: string): string[] {
  const out: string[] = [];
  let rest = text;
  // Room for the markers a cut through bold adds (`**`), and a spare.
  const room = MAX_CHARS - 3;
  while (rest.length > MAX_CHARS) {
    const cut = rest.lastIndexOf(" ", room);
    const at = cut > room / 2 ? cut : room;
    // Bold or italic cut through stays on both sides.
    const [head, tail] = splitMarked(rest, at);
    out.push(head);
    rest = tail;
  }
  if (rest) out.push(rest);
  return out;
}

/** A photo the writer picked, measured (from its header, not decoded);
 * null when it can't be read. */
async function measured(file: File): Promise<ImportPhoto | null> {
  const size = await imageSize(file);
  return size && { blob: file, ...size, url: URL.createObjectURL(file) };
}

/**
 * The import's engine (DESIGN-SYSTEM.md → New story), whatever the source:
 * a Word file or a link each give an `ImportSource`, and this holds the
 * rest. The title, the photos (swapped originals, removed ones, unmatched
 * uploads), how words pair with photos, the mode, and building the draft.
 * `planScenes()` is the one place scenes and their words are worked out,
 * for every step and the import.
 */
/** A story's name while its title is empty: Bring it all in's is "New
 * Story" (as Write it here starts); an import's "Untitled". */
export function untitled(kind: ImportSource["kind"] | undefined): string {
  return kind === "scratch" ? "New Story" : "Untitled";
}

/** The preview's id for a source's own cover (`ImportSource.cover`). */
const COVER_ID = "media-cover";

export function useImport(own: string, growth = false) {
  const [source, setSource] = useState<ImportSource | null>(null);
  /** For Growth stories: the piece's own writer, when it says. */
  const byline = (growth && source?.author) || own;
  /** The photos the document's words sit on (one the writer picked, when
   * the source had none). Entries point into this. */
  const [docPhotos, setDocPhotos] = useState<ImportPhoto[]>([]);
  const [entries, setEntries] = useState<PhotoEntry[]>([]);
  /** The entries as last rendered, for a batch that finishes later (it
   * reads what the writer has chosen by hand meanwhile). */
  const entriesNow = useRef(entries);
  useLayoutEffect(() => {
    entriesNow.current = entries;
  });
  /** Files already brought in this import (name, size, date): dropping
   * the same folder again adds nothing twice. */
  const filesIn = useRef(new Set<string>());
  /** Which import this is: a new source (or closing) moves it on, so a
   * batch still matching from the last one is dropped when it finishes. */
  const generation = useRef(0);
  /** Document photos the writer removed (their words go to another scene). */
  const [removed, setRemoved] = useState<Removed[]>([]);
  /** Photo Check: uploaded photos not in use (no match, or swapped out). */
  const [unmatched, setUnmatched] = useState<ImportPhoto[]>([]);
  /** Start from scratch: photos after the first, added to the story but
   * in no scene (they wait under Not in a scene yet in the editor). */
  const [extras, setExtras] = useState<ImportPhoto[]>([]);
  /** Photos imported in no scene (the editor's Not in a scene yet): Start
   * from scratch's extras and Photo Check's uploads that matched nothing. */
  const spares = [...extras, ...unmatched];
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState<StoryMode>("slide");
  /** Slide's pace, guessed from the words (`guessPace`); never asked. */
  const [pace, setPace] = useState<Pace>("typer");
  const [pairing, setPairing] = useState<Pairing>("before");
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  /** A built story whose words haven't saved yet (Try again sends them). */
  const pending = useRef<{
    id: string;
    draft: StoryDraft;
    savedAt: string;
  } | null>(null);

  // Every photo read here has a blob URL (to show it before it's
  // uploaded); they're all freed when the import is reset.
  const urls = useRef<string[]>([]);
  const keep = <T extends ImportPhoto | null>(photos: T[]): T[] => {
    for (const p of photos) if (p) urls.current.push(p.url);
    return photos;
  };
  const freeUrls = useCallback(() => {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current = [];
  }, []);
  useEffect(() => freeUrls, [freeUrls]);

  // Each photo read once (a small copy's pixels), for both its
  // fingerprint (matching) and its focal point (the crop it's stored with).
  const samples = useRef(new Map<Blob, Promise<PhotoPixels | null>>());
  const sampleOf = useCallback((blob: Blob) => {
    let sample = samples.current.get(blob);
    if (!sample) {
      sample = samplePhoto(blob).catch(() => null);
      samples.current.set(blob, sample);
    }
    return sample;
  }, []);
  const printOf = (blob: Blob) =>
    sampleOf(blob).then((s) => (s ? fingerprintOf(s) : null));
  const focalOf = useCallback(
    (blob: Blob) =>
      sampleOf(blob).then((s) => (s ? guessFocal(s) : DEFAULT_FOCAL)),
    [sampleOf]
  );
  const [guessed, setGuessed] = useState(() => new Map<Blob, FocalPoint>());

  const scenes = useMemo(
    () => (source ? pairScenes(source.blocks, pairing) : []),
    [source, pairing]
  );
  const beatCount = scenes.reduce((n, s) => n + s.beats.length, 0);
  const planned = useMemo(
    () => planScenes(entries, removed, scenes, docPhotos),
    [entries, removed, scenes, docPhotos]
  );

  // The story as it would import, for the previews: the photos stay on the
  // device (blob URLs); ids are stable so the stage doesn't restart.
  const sourceCover = source?.cover;
  // Each photo's focal point, as soon as it's guessed.
  useEffect(() => {
    let live = true;
    const blobs = [
      ...planned.map((p) => p.photo.blob),
      ...(sourceCover ? [sourceCover.blob] : []),
    ];
    // All at once: the preview moves its photos together, once.
    void Promise.all(blobs.map(focalOf)).then((focals) => {
      if (!live) return;
      setGuessed(new Map(blobs.map((blob, i) => [blob, focals[i]])));
    });
    return () => {
      live = false;
    };
  }, [planned, sourceCover, focalOf]);
  const preview = useMemo<Story | null>(() => {
    if (!planned.length) return null;
    const mediaId = (entry: PhotoEntry) => `media-${entry.key}`;
    return {
      id: "import",
      authorId: "",
      title: title.trim() || untitled(source?.kind),
      byline,
      slug: "",
      status: "draft",
      mode,
      // The source's own cover (a Riff piece's), else the first photo
      // unless it's far too small (`coverAt`).
      coverMediaId: sourceCover
        ? COVER_ID
        : mediaId(planned[coverAt(planned)].entry),
      publishedAt: null,
      settings: { ...NEW_STORY_SETTINGS, pace },
      scenes: planned.map(({ entry, beats }) => ({
        id: `scene-${entry.key}`,
        mediaId: mediaId(entry),
        settings: {},
        beats: beats.map((beat) => ({
          id: `beat-${beat.at}`,
          text: beat.text,
          settings: beat.heading ? { style: "heading" as const } : {},
        })),
      })),
      media: [
        ...planned.map(({ entry, photo }) => ({
          id: mediaId(entry),
          kind: "image" as const,
          storagePath: photo.url,
          width: photo.width,
          height: photo.height,
          alt: "",
          focal: guessed.get(photo.blob) ?? DEFAULT_FOCAL,
        })),
        ...(sourceCover
          ? [
              {
                id: COVER_ID,
                kind: "image" as const,
                storagePath: sourceCover.url,
                width: sourceCover.width,
                height: sourceCover.height,
                alt: "",
                focal: guessed.get(sourceCover.blob) ?? DEFAULT_FOCAL,
              },
            ]
          : []),
      ],
    };
  }, [planned, title, byline, mode, pace, sourceCover, source?.kind, guessed]);

  /** Forget everything (the import closed). */
  const reset = () => {
    setSource(null);
    setDocPhotos([]);
    setEntries([]);
    setRemoved([]);
    setUnmatched([]);
    setExtras([]);
    setScratchAll([]);
    setScratchWords([]);
    setPlaced([]);
    setNotice(null);
    setProgress(null);
    samples.current.clear();
    setGuessed(new Map());
    filesIn.current.clear();
    generation.current += 1;
    // A built story whose words never saved can't be edited: let it go.
    if (pending.current) void deleteStory(pending.current.id).catch(() => {});
    pending.current = null;
    freeUrls();
  };

  /** Begin with what a source read. False when it has no photos: one is
   * needed (`pickFirst`) before the steps. */
  const start = (next: ImportSource): boolean => {
    keep(next.cover ? [...next.photos, next.cover] : next.photos);
    setSource(next);
    // A title is at most MAX_TITLE characters (the save checks it).
    setTitle(importTitle(next.blocks, next.name).slice(0, MAX_TITLE));
    setMode(guessMode(next.blocks).mode);
    setPace(guessPace(next.blocks));
    setPairing(guessPairing(next.blocks).pairing);
    setDocPhotos(next.photos);
    setEntries(docEntries(next.photos.length));
    setRemoved([]);
    setUnmatched([]);
    filesIn.current.clear();
    generation.current += 1;
    return next.photos.length > 0;
  };

  /** Start from scratch: every photo picked, the words as typed (as
   * blocks), and the photos placed among them (`Placement`). The import's
   * source, photos and extras follow from these (`applyScratch`). */
  const [scratchPhotos, setScratchAll] = useState<ImportPhoto[]>([]);
  const [scratchWords, setScratchWords] = useState<ImportBlock[]>([]);
  const [placed, setPlaced] = useState<Placement[]>([]);
  /** The scratch state as it is now, for work that finishes after an await
   * (photos read while the writer goes on placing). */
  const scratchNow = useRef({ scratchPhotos, scratchWords, placed });
  useEffect(() => {
    scratchNow.current = { scratchPhotos, scratchWords, placed };
  }, [scratchPhotos, scratchWords, placed]);

  const applyScratch = (
    all: ImportPhoto[],
    words: ImportBlock[],
    nextPlaced: Placement[]
  ) => {
    setScratchAll(all);
    setScratchWords(words);
    setPlaced(nextPlaced);
    const layout = scratchLayout(all, words, nextPlaced);
    setSource((current) =>
      current?.kind === "scratch"
        ? { ...current, blocks: layout.blocks, photos: layout.photos }
        : current
    );
    setDocPhotos(layout.photos);
    setEntries(docEntries(layout.photos.length));
    setExtras(layout.extras);
    // The mode and pace follow the words and every photo picked (added on
    // Photos or Place), so the intro previews what Start editing makes.
    // No words: Slide.
    setMode(words.length ? guessMode(words, all.length).mode : "slide");
    setPace(guessPace(words));
  };

  /** Start from scratch: no words or photos yet, no title. */
  const startScratch = () => {
    setSource({
      kind: "scratch",
      blocks: [],
      photos: [],
      skipped: 0,
      name: "",
    });
    setTitle("");
    setMode("slide");
    setPace("typer");
    // Each placed photo's scene holds the words after it.
    setPairing("after");
    setRemoved([]);
    setUnmatched([]);
    applyScratch([], [], []);
  };

  /** Add picked photos after the others (Bring it all in's), up to the
   * story's limit. Resolves to how many couldn't be read and how many
   * were left out (no room). */
  const addScratchPhotos = async (
    files: File[]
  ): Promise<{ unread: number; over: number }> => {
    setAdding(true);
    try {
      const picked = keep(await Promise.all(files.map(measured))).filter(
        (p): p is ImportPhoto => !!p
      );
      // Built on the state now: placing goes on while they're read.
      const now = scratchNow.current;
      const room = Math.max(0, MAX_PHOTOS_PER_STORY - now.scratchPhotos.length);
      applyScratch(
        [...now.scratchPhotos, ...picked.slice(0, room)],
        now.scratchWords,
        now.placed
      );
      return {
        unread: files.length - picked.length,
        over: Math.max(0, picked.length - room),
      };
    } finally {
      setAdding(false);
    }
  };

  const removeScratchPhoto = (photo: ImportPhoto) =>
    applyScratch(
      scratchPhotos.filter((p) => p !== photo),
      scratchWords,
      placed.filter((p) => p.photo !== photo)
    );

  /** Start from scratch's words: one paragraph per beat; the mode
   * suggested from them. Placed photos stay with their paragraphs
   * (`remapPlacements`), wherever the edit moved them. */
  const setScratchText = (text: string) => {
    const words = textToBlocks(text);
    applyScratch(
      scratchPhotos,
      words,
      remapPlacements(placed, scratchWords, words)
    );
  };

  /** Place a photo just before beat `gap` (after any already there), or
   * back in the tray (`gap` null). */
  const placeScratchPhoto = (photo: ImportPhoto, gap: number | null) => {
    const rest = placed.filter((p) => p.photo !== photo);
    applyScratch(
      scratchPhotos,
      scratchWords,
      gap === null ? rest : [...rest, { photo, gap }]
    );
  };

  /** No photos in the source: the first picked carries every word; any
   * others come in as new scenes after it. False when none could be read. */
  /** Photos for a source that had none. Resolves to the photos read
   * (none: they couldn't be). */
  const pickFirst = async (files: File[]): Promise<ImportPhoto[]> => {
    const picked = keep(await Promise.all(files.map(measured))).filter(
      (p): p is ImportPhoto => !!p
    );
    if (!picked.length) return [];
    // The mode again, now there are photos to count.
    if (source) setMode(guessMode(source.blocks, picked.length).mode);
    setDocPhotos([picked[0]]);
    setEntries([...docEntries(1), ...addedEntries(picked.slice(1))]);
    return picked;
  };

  /**
   * Batch upload (Photo Check): each file is matched against the source's
   * photos that haven't been swapped yet. A match at least as big swaps in
   * (ORIGINAL); a smaller one is the same photo, left out; the rest wait
   * under NOT IN A SCENE YET and are imported in no scene (the editor's
   * photos not in a scene), unless used in place of one here. Resolves to
   * the photos that took a full-size original: the writer supplied it, so
   * Photo Check counts them kept (KEEPERS; Old · New still a tap away).
   */
  const addPhotos = async (dropped: File[]): Promise<string[]> => {
    // Only files not already brought in (a folder dropped twice).
    const fileKey = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;
    const files = dropped.filter((f) => !filesIn.current.has(fileKey(f)));
    if (!files.length) return [];
    for (const f of files) filesIn.current.add(fileKey(f));
    const batchOf = generation.current;
    setAdding(true);
    setNotice(null);
    try {
      const read = keep(await Promise.all(files.map(measured)));
      const photos = read.filter((p): p is ImportPhoto => !!p);
      const unread = files.length - photos.length;
      const openEntries = entries.filter(
        (e): e is Extract<PhotoEntry, { kind: "doc" }> =>
          e.kind === "doc" && !e.original
      );
      const [docPrints, filePrints] = await Promise.all([
        Promise.all(openEntries.map((e) => printOf(docPhotos[e.index].blob))),
        Promise.all(photos.map((p) => printOf(p.blob))),
      ]);
      // Another import began while this one matched: it isn't theirs.
      if (batchOf !== generation.current) return [];
      const matches = matchPhotos(docPrints, filePrints);
      const swaps = new Map<string, ImportPhoto>();
      matches.forEach((entryAt, fileAt) => {
        const entry = openEntries[entryAt];
        const photo = photos[fileAt];
        if (longSide(photo) >= longSide(docPhotos[entry.index])) {
          swaps.set(entry.key, photo);
        }
      });
      // Never over a photo the writer has since chosen by hand: that
      // match waits with the unmatched instead of being lost.
      const chosenSince = new Set(
        entriesNow.current
          .filter((e) => e.kind === "doc" && e.original)
          .map((e) => e.key)
      );
      const skipped = [...swaps]
        .filter(([key]) => chosenSince.has(key))
        .map(([, photo]) => photo);
      const unmatchedNow = photos.filter((_, i) => !matches.has(i));
      setUnmatched((current) => [...current, ...unmatchedNow, ...skipped]);
      setEntries((current) =>
        current.map((e) =>
          e.kind === "doc" && !e.original && swaps.has(e.key)
            ? { ...e, original: swaps.get(e.key) }
            : e
        )
      );
      // The result shows in the groups; only a failure needs words.
      setNotice(unread ? `${unread} COULDN'T BE READ` : null);
      // Kept: the photos still here that took a full-size original.
      const stillHere = new Set(entriesNow.current.map((e) => e.key));
      return [...swaps]
        .filter(
          ([key, photo]) =>
            stillHere.has(key) && !chosenSince.has(key) && !isSmall(photo)
        )
        .map(([key]) => key);
    } catch {
      // Something in the drop couldn't be read or matched: say so.
      if (batchOf === generation.current) setNotice("COULDN'T BE READ");
      return [];
    } finally {
      setAdding(false);
    }
  };

  /**
   * Replace a scene's photo by hand (no matching: the writer knows): a
   * document photo takes it as its original, an added one simply changes.
   * The photo it replaces, if the writer uploaded it, goes to the unmatched
   * photos so it isn't lost; one taken from there leaves them.
   */
  /** A photo in place of a scene's. The writer's earlier upload there
   * goes to the unmatched (imported as a spare) when `keepOld`, as when an
   * unmatched photo is used in its place; a swap over it in the preview
   * (`replace`) means the writer turned it down, so it's dropped. */
  const replaceWith = (key: string, photo: ImportPhoto, keepOld = true) => {
    const entry = entries.find((e) => e.key === key);
    if (!entry) return;
    const old = entry.kind === "doc" ? entry.original : entry.photo;
    setUnmatched((current) => [
      ...current.filter((p) => p !== photo),
      ...(old && keepOld ? [old] : []),
    ]);
    setEntries((current) =>
      current.map((e) =>
        e.key !== key
          ? e
          : e.kind === "doc"
            ? { ...e, original: photo }
            : { ...e, photo }
      )
    );
  };

  /** A file in place of a photo (matched or not). Resolves to the photo
   * it became, or null when it couldn't be read. */
  const replace = async (
    key: string,
    file: File
  ): Promise<ImportPhoto | null> => {
    filesIn.current.add(`${file.name}|${file.size}|${file.lastModified}`);
    const [photo] = keep([await measured(file)]);
    if (!photo) {
      setNotice("THAT PHOTO COULDN'T BE READ");
      return null;
    }
    replaceWith(key, photo, false);
    return photo;
  };

  /** The source's photo back (Keep with Old showing): the writer turned
   * the file down, so it's dropped, not imported as a spare. */
  const unmatch = (key: string) => {
    const entry = entries.find((e) => e.key === key);
    if (entry?.kind !== "doc" || !entry.original) return;
    setEntries((current) =>
      current.map((e) =>
        e.key === key && e.kind === "doc" ? { ...e, original: undefined } : e
      )
    );
  };

  const discard = (photo: ImportPhoto) =>
    setUnmatched((current) => current.filter((p) => p !== photo));

  /**
   * Remove a scene's photo. A document photo's words join the scene before
   * it (after, when it's first), and follow that scene wherever it goes.
   */
  const remove = (key: string) => {
    const at = entries.findIndex((e) => e.key === key);
    const entry = entries[at];
    if (!entry || entries.length < 2) return;
    const into = entries[at > 0 ? at - 1 : 1].key;
    setRemoved((current) => [
      ...current.map((r) => (r.into === key ? { ...r, into } : r)),
      ...(entry.kind === "doc" ? [{ key, index: entry.index, into }] : []),
    ]);
    setEntries((current) => current.filter((e) => e.key !== key));
  };

  /** Build the draft: create it, upload the photos once, save the scenes.
   * Resolves to the new story's id, or null when it stopped (`progress`
   * says why). */
  const build = async (): Promise<string | null> => {
    if (!source || !planned.length) return null;
    // Importing again after a failed save (the writer went back and
    // changed something): build afresh, without the half-made draft.
    if (pending.current) {
      await deleteStory(pending.current.id).catch(() => null);
      pending.current = null;
    }
    // The save's limits, checked before anything is uploaded: each photo is
    // at least one scene, and a long scene goes on in more on its photo.
    const sceneCount = planned.reduce(
      (n, { beats }) =>
        n +
        Math.max(
          1,
          Math.ceil(
            beats.reduce((k, b) => k + chunks(b.text).length, 0) / MAX_BEATS
          )
        ),
      0
    );
    if (sceneCount > MAX_SCENES) {
      setProgress({
        kind: "failed",
        // The fix: an import, fewer photos (Photo Check, which the intro
        // opens, flagged or not); Bring it all in, its text or photos (back
        // on Text and Place).
        ...(source.kind === "scratch"
          ? {
              message: `This story would have ${sceneCount} scenes; a story can have up to ${MAX_SCENES}. Shorten the text or use fewer photos, then try again.`,
              // The fix is back on Text (the intro's button takes it there).
              review: true,
            }
          : {
              message: `This story would have ${sceneCount} scenes; a story can have up to ${MAX_SCENES}. Remove some photos in Photo Check, then import again.`,
              review: true,
            }),
      });
      return null;
    }
    // The story's photo limit, also checked before anything is uploaded:
    // the scenes' photos, the ones in no scene, and a source's own cover.
    const photoCount = planned.length + spares.length + (source.cover ? 1 : 0);
    if (photoCount > MAX_PHOTOS_PER_STORY) {
      setProgress({
        kind: "failed",
        message:
          source.kind === "scratch"
            ? `This story has ${photoCount} photos; a story can have up to ${MAX_PHOTOS_PER_STORY}. Remove some, then try again.`
            : `This story has ${photoCount} photos; a story can have up to ${MAX_PHOTOS_PER_STORY}. Remove some in Photo Check, then import again.`,
        review: true,
      });
      return null;
    }
    // A title left empty: "New Story" for Bring it all in (as Write it here
    // starts), "Untitled" for an import (as the editor names it).
    const storyTitle =
      title.trim().slice(0, MAX_TITLE) || untitled(source.kind);
    const cover = source?.cover;
    const total = planned.length + spares.length + (cover ? 1 : 0);
    // The mode is never asked: guessed again now, from the words and the
    // photos it ends with (Photo Check may have removed some; Bring it all
    // in may have added more since its words). No words: Slide.
    const storyMode =
      source.kind === "scratch"
        ? scratchWords.length
          ? guessMode(scratchWords, scratchPhotos.length).mode
          : "slide"
        : guessMode(source.blocks, planned.length).mode;
    setProgress({ kind: "importing", done: 0, total });
    const created = await createDraftStory({
      title: storyTitle,
      mode: storyMode,
      // integration: riff (the draft keeps its piece's link)
      riffPiece: source?.from === "riff" ? source.riffPiece : undefined,
      post: source.post,
      growth: growth ? { writer: source.author } : undefined,
    }).catch(() => null);
    if (!created?.ok) {
      setProgress({
        kind: "failed",
        message:
          created?.reason === "signed-out"
            ? "You're signed out. Sign in again, then import."
            : created?.reason === "limit"
              ? growth
                ? PITCHES_FULL_NOTE
                : STORIES_FULL_NOTE
              : "The story couldn't be started. Try again.",
      });
      return null;
    }

    // The source's own cover first (a Riff piece's), in no scene: the title
    // page's photo. If it fails, the first scene's photo is the cover.
    let coverId: string | null = null;
    if (cover) {
      const upload = await photoForUpload(cover.blob, cover);
      if (upload) {
        const form = new FormData();
        form.append(
          "photo",
          new File([upload], "cover", { type: upload.type })
        );
        appendFocal(form, await focalOf(cover.blob));
        const added = await addPhoto(created.id, form).catch(() => null);
        coverId = added?.ok ? added.media.id : null;
      }
    }
    const offset = cover ? 1 : 0;

    // Each photo, sent as it is when it's small enough (the server encodes
    // it once), else resized here first.
    const mediaIds: (string | null)[] = [];
    for (const [i, { photo }] of planned.entries()) {
      setProgress({ kind: "importing", done: offset + i, total });
      const upload = await photoForUpload(photo.blob, photo);
      if (!upload) {
        mediaIds.push(null);
        continue;
      }
      const form = new FormData();
      form.append(
        "photo",
        new File([upload], `photo-${i + 1}`, { type: upload.type })
      );
      appendFocal(form, await focalOf(photo.blob));
      const added = await addPhoto(created.id, form).catch(() => null);
      mediaIds.push(added?.ok ? added.media.id : null);
    }
    // Photos in no scene: Start from scratch's others, and uploads that
    // matched no photo (Photo Check: extras for the editor's Not in a scene
    // yet). One that fails is simply left out.
    for (const [i, photo] of spares.entries()) {
      setProgress({
        kind: "importing",
        done: offset + planned.length + i,
        total,
      });
      const upload = await photoForUpload(photo.blob, photo);
      if (!upload) continue;
      const form = new FormData();
      form.append(
        "photo",
        new File([upload], `photo-${planned.length + i + 1}`, {
          type: upload.type,
        })
      );
      appendFocal(form, await focalOf(photo.blob));
      await addPhoto(created.id, form).catch(() => null);
    }

    // Scenes on the photos that made it: a missing photo's words join the
    // scene before (or the first scene).
    const built: { mediaId: string; beats: ImportBeat[] }[] = [];
    let orphans: ImportBeat[] = [];
    planned.forEach(({ beats }, i) => {
      const mediaId = mediaIds[i];
      if (mediaId) {
        built.push({ mediaId, beats: [...orphans, ...beats] });
        orphans = [];
      } else if (built.length) {
        built[built.length - 1].beats.push(...beats);
      } else {
        orphans.push(...beats);
      }
    });
    if (!built.length) {
      // A story with no photos can't be edited: let the half-made draft go,
      // so Import can start over cleanly.
      await deleteStory(created.id).catch(() => null);
      setProgress({
        kind: "failed",
        message:
          "The photos couldn't be added. Check your connection, then try again.",
      });
      return null;
    }

    const draft: StoryDraft = {
      title: storyTitle,
      byline: created.byline,
      mode: storyMode,
      // The source's cover, else the first photo unless it's far too small
      // (`coverAt`), else the first scene's.
      coverMediaId: coverId ?? mediaIds[coverAt(planned)] ?? built[0].mediaId,
      settings: { ...created.settings, pace },
      focal: [],
      scenes: built.flatMap(({ mediaId, beats }) => {
        const all = beats.flatMap((beat) =>
          chunks(beat.text).map((text) => ({
            id: crypto.randomUUID(),
            text,
            settings: beat.heading ? { style: "heading" as const } : {},
          }))
        );
        // A scene holds up to MAX_BEATS: more go on in a scene on the
        // same photo.
        const parts: (typeof all)[] = [];
        for (let i = 0; i < all.length; i += MAX_BEATS) {
          parts.push(all.slice(i, i + MAX_BEATS));
        }
        return (parts.length ? parts : [[]]).map((part) => ({
          id: crypto.randomUUID(),
          mediaId,
          settings: {},
          beats: part,
        }));
      }),
    };
    pending.current = { id: created.id, draft, savedAt: created.savedAt };
    return saveWords();
  };

  /**
   * Save the built story's words (the last step of Import). A failed save
   * changes nothing (it's all or none), so it's tried once more; if it
   * still fails, the import stays open with Try again (`retrySave`): the
   * words exist only here until a save lands, so the writer is never sent
   * to a draft without them. Resolves to the story's id, or null.
   */
  const saveWords = async (): Promise<string | null> => {
    const job = pending.current;
    if (!job) return null;
    const cover = source?.cover;
    const total = planned.length + spares.length + (cover ? 1 : 0);
    setProgress({ kind: "importing", done: total, total });
    const save = () =>
      saveStory(job.id, job.draft, job.savedAt).catch(() => null);
    /** A conflict on a story only this import has touched: an earlier save
     * landed but its reply was lost. It did if the story now holds the
     * scenes sent (their ids are ours). */
    const landed = async () => {
      const now = await loadStoryIfChanged(job.id, job.savedAt).catch(
        () => null
      );
      const sent = job.draft.scenes.map((scene) => scene.id);
      return (
        !!now &&
        now.story.scenes.length === sent.length &&
        now.story.scenes.every((scene, i) => scene.id === sent[i])
      );
    };
    let saved = await save();
    if (!saved?.ok && saved?.reason !== "conflict") saved = await save();
    const ok = saved?.ok || (saved?.reason === "conflict" && (await landed()));
    if (!ok) {
      setProgress({
        kind: "failed",
        message:
          "The words couldn't be saved. Check your connection, then try again.",
        retry: true,
      });
      return null;
    }
    pending.current = null;
    return job.id;
  };

  return {
    source,
    docPhotos,
    planned,
    beatCount,
    preview,
    unmatched,
    title,
    setTitle,
    mode,
    setMode,
    pairing,
    setPairing,
    adding,
    notice,
    progress,
    setProgress,
    reset,
    start,
    startScratch,
    scratchPhotos,
    scratchWords,
    placed,
    addScratchPhotos,
    removeScratchPhoto,
    setScratchText,
    placeScratchPhoto,
    pickFirst,
    addPhotos,
    replace,
    replaceWith,
    unmatch,
    discard,
    remove,
    build,
    retrySave: saveWords,
  };
}
