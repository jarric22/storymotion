"use client";

import { useState } from "react";
import { fingerprint, matchPhotos } from "@/lib/import/match";
import { getImageProps } from "next/image";
import { MAX_PHOTOS_PER_STORY } from "@/lib/limits";
import { imageSize } from "@/lib/story/decode";
import { isLocalPhoto, mediaUrl } from "@/lib/story/media";
import { MAX_PX } from "@/lib/story/resize-photo";
import { insertPageAfter, setFocal } from "@/lib/story/edit";
import type { StoryDraft } from "@/lib/story/draft";
import type { FocalPoint, Media } from "@/lib/story/types";
import type { AddPhotosResult } from "./PhotoSheet";

/** How wide a stored photo is fetched for its fingerprint (the browser
 * asks for twice this): the Script's thumbnails' size. */
const PRINT_PX = 64;

/** A stored photo's fingerprint, from a small copy (the size the Script's
 * thumbnails load, usually cached already), not its full-size file: a
 * fingerprint is read from a tiny grid anyway (`fingerprint`). */
async function storedPrint(media: Media) {
  try {
    const src = mediaUrl(media.storagePath);
    const { props } = getImageProps({
      src,
      alt: "",
      width: PRINT_PX,
      height: Math.round((PRINT_PX * media.height) / (media.width || 1)),
      unoptimized: isLocalPhoto(src),
    });
    const response = await fetch(props.src);
    if (!response.ok) return null;
    return await fingerprint(await response.blob());
  } catch {
    return null;
  }
}

/** A file's long side (from its header, not decoded), or 0 when it can't
 * be read. */
async function longSideOf(file: File): Promise<number> {
  const size = await imageSize(file);
  return size ? Math.max(size.width, size.height) : 0;
}

/**
 * Photos dropped on the desktop editor's Script (DESIGN-SYSTEM.md →
 * Desktop editor → Drop photos). Each file is matched to a photo the story
 * shows (the title page's or a scene's) by its fingerprint:
 * - A match sharper than the stored copy (an original: Photo Check's swap,
 *   after the import) is uploaded (shrunk on the device, as any photo) and
 *   takes its place everywhere it's used, keeping its crop and details.
 *   The copy it replaced stays among the story's photos, under Not in a
 *   scene yet. A match no sharper is left (ALREADY SHARP).
 * - A match among the story's photos that no scene shows (under Not in a
 *   scene yet): already there, left (ALREADY IN YOUR PHOTOS).
 * - No match: a new photo. While the story has at most one scene (it's
 *   still being filled), it's uploaded as a new scene at the end, in the
 *   order dropped (the first is the cover of a story with none yet). Once
 *   it has more (`newPhotosAsScenes`), new scenes at the end would land
 *   after the story's ending, so it only joins the story's photos, under
 *   Not in a scene yet, to be placed by hand; and on a Live story always,
 *   since readers would see a new scene at once.
 */
export function useSwapOriginals({
  media,
  usedMediaIds,
  focalOf,
  addPhotos,
  setDraft,
  live,
  sceneCount,
}: {
  media: Media[];
  /** The story is Live: new photos wait under Not in a scene yet. */
  live: boolean;
  /** The story's scenes (not sections or songs): past one, new photos
   * wait under Not in a scene yet. */
  sceneCount: number;
  usedMediaIds: ReadonlySet<string>;
  focalOf: (m: Media) => FocalPoint;
  addPhotos: (
    files: File[],
    onProgress: (done: number) => void,
    replaces?: string
  ) => Promise<AddPhotosResult>;
  setDraft: (update: (draft: StoryDraft) => StoryDraft) => void;
}) {
  /** While swapping: what's happening, e.g. "SWAPPING IN 2 OF 5…". */
  const [status, setStatus] = useState<string | null>(null);
  /** What the last drop did, e.g. "3 SWAPPED IN · 2 NO MATCH". */
  const [note, setNote] = useState<string | null>(null);

  /** `dropNote`: what the drop itself said (e.g. only the first 300 came
   * in), kept in the summary. */
  const swap = async (files: File[], dropNote?: string | null) => {
    if (status || !files.length) return;
    // Decided once, as the drop lands: a drop into an empty story is all
    // scenes, not two scenes and then the rest set aside.
    const asScenes = newPhotosAsScenes(live, sceneCount);
    setNote(null);
    setStatus("MATCHING…");
    try {
      const images = media.filter((m) => m.kind === "image");
      const shown = images.filter((m) => usedMediaIds.has(m.id));
      const unused = images.filter((m) => !usedMediaIds.has(m.id));
      const [photoPrints, unusedPrints, filePrints] = await Promise.all([
        Promise.all(shown.map(storedPrint)),
        Promise.all(unused.map(storedPrint)),
        // A file that can't be read (a HEIC outside Safari, a broken one)
        // matches nothing and isn't added: the rest still come in.
        Promise.all(files.map((f) => fingerprint(f).catch(() => null))),
      ]);
      // The photos scenes show first (a swap), then the ones none does
      // (already there: a copy swapped out earlier, or one waiting).
      const matches = matchPhotos(photoPrints, filePrints);
      const leftover = files.map((_, i) => i).filter((i) => !matches.has(i));
      const inLibraryMatches = matchPhotos(
        unusedPrints,
        leftover.map((i) => filePrints[i])
      );
      const inLibrary = inLibraryMatches.size;
      // What's left is new, except a file that can't be read (it can't
      // be matched, so it isn't added either) and a copy of one already
      // there or already in this drop (the same photo twice).
      const unmatchedAt = new Set<number>();
      let unreadable = 0;
      let duplicates = 0;
      const seen = [...photoPrints, ...unusedPrints];
      for (const [k, i] of leftover.entries()) {
        if (inLibraryMatches.has(k)) continue;
        const print = filePrints[i];
        if (!print) {
          unreadable++;
        } else if (matchPhotos(seen, [print]).size) {
          duplicates++;
        } else {
          unmatchedAt.add(i);
          seen.push(print);
        }
      }

      // Only a file sharper than the stored copy (after its own shrink on
      // the way up) is worth swapping in.
      const swaps: { file: File; old: Media }[] = [];
      let sharpAlready = 0;
      for (const [fileAt, photoAt] of matches) {
        const old = shown[photoAt];
        const side = Math.min(MAX_PX, await longSideOf(files[fileAt]));
        if (side > Math.max(old.width, old.height)) {
          swaps.push({ file: files[fileAt], old });
        } else {
          sharpAlready++;
        }
      }

      let swapped = 0;
      let failed = 0;
      /** Signed out partway: the rest wait, and the note says so after
       * what already happened. */
      let signedOut = false;
      for (const [i, { file, old }] of swaps.entries()) {
        setStatus(`SWAPPING IN ${i + 1} OF ${swaps.length}…`);
        // It takes on the old copy's description and caption.
        const result = await addPhotos([file], () => {}, old.id);
        const added = result.added[0];
        if (result.signedOut) {
          signedOut = true;
          break;
        }
        if (!added) {
          failed++;
          continue;
        }
        const focal = focalOf(old);
        setDraft((d) =>
          setFocal(
            {
              ...d,
              coverMediaId:
                d.coverMediaId === old.id ? added.id : d.coverMediaId,
              scenes: d.scenes.map((s) =>
                s.mediaId === old.id ? { ...s, mediaId: added.id } : s
              ),
            },
            added.id,
            focal.x,
            focal.y
          )
        );
        swapped++;
      }

      // The rest match nothing in the story: new photos. While it's still
      // being filled (`asScenes`), each a new scene at the end, in the
      // order dropped (a story with no photos yet takes the first as its
      // cover); otherwise they wait under Not in a scene yet.
      const fresh = files.filter((_, i) => unmatchedAt.has(i));
      let added = 0;
      /** New photos left out: the story holds as many as it can. */
      let overLimit = 0;
      for (const [i, file] of fresh.entries()) {
        if (signedOut) break;
        setStatus(`ADDING ${i + 1} OF ${fresh.length}…`);
        const result = await addPhotos([file], () => {});
        if (result.signedOut) {
          signedOut = true;
          break;
        }
        if (result.full) {
          overLimit = fresh.length - i;
          break;
        }
        const photo = result.added[0];
        if (!photo) {
          failed++;
          continue;
        }
        added++;
        // A Live story, or one with scenes already: it waits among the
        // story's photos.
        if (!asScenes) continue;
        setDraft((d) => {
          const next = insertPageAfter(d, d.scenes.at(-1)?.id ?? null, {
            mediaId: photo.id,
            settings: {},
            beats: [],
          });
          if (!next) return d;
          return next.draft.coverMediaId
            ? next.draft
            : { ...next.draft, coverMediaId: photo.id };
        });
      }
      setNote(
        [
          // Nothing swapped is only worth saying when nothing else is.
          ...(swapped ||
          !(
            overLimit ||
            sharpAlready ||
            added ||
            inLibrary ||
            duplicates ||
            unreadable ||
            failed ||
            signedOut
          )
            ? [`${swapped} SWAPPED IN`]
            : []),
          ...(added
            ? [
                !asScenes
                  ? `${added} ADDED TO NOT IN A SCENE YET`
                  : `${added} NEW ${added === 1 ? "SCENE" : "SCENES"} AT THE END`,
              ]
            : []),
          ...(sharpAlready ? [`${sharpAlready} ALREADY SHARP`] : []),
          ...(inLibrary ? [`${inLibrary} ALREADY IN YOUR PHOTOS`] : []),
          ...(duplicates
            ? [`${duplicates} ${duplicates === 1 ? "COPY" : "COPIES"} SKIPPED`]
            : []),
          ...(unreadable ? [`${unreadable} COULDN'T BE READ`] : []),
          ...(failed ? [`${failed} COULDN'T BE ADDED`] : []),
          ...(overLimit
            ? [
                `${overLimit} LEFT OUT · UP TO ${MAX_PHOTOS_PER_STORY} PHOTOS A STORY`,
              ]
            : []),
          ...(dropNote ? [dropNote] : []),
          ...(signedOut ? ["SIGNED OUT · SIGN IN AGAIN FOR THE REST"] : []),
        ].join(" · ")
      );
    } catch {
      setNote("COULDN'T BE READ");
    } finally {
      setStatus(null);
    }
  };

  return {
    swap,
    status,
    note,
    /** Say what a drop brought when it brought nothing to match. */
    showNote: (text: string) => setNote(text),
    clearNote: () => setNote(null),
  };
}

/** Past this many scenes, dropped photos that are new wait under Not in a
 * scene yet: the story is being shaped, not filled. */
const MAX_SCENES_FOR_NEW = 1;

/** Whether new photos dropped on the Script become scenes at the end
 * (a story still being filled, never Live) or wait under Not in a scene
 * yet. */
export function newPhotosAsScenes(live: boolean, sceneCount: number) {
  return !live && sceneCount <= MAX_SCENES_FOR_NEW;
}
