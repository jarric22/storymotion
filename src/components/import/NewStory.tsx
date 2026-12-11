"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createDraftStory } from "@/app/dashboard/actions";
import { addPhoto, saveStory } from "@/app/edit/[storyId]/actions";
import { Button, buttonClasses } from "@/components/ui/Button";
import { PlusIcon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/Sheet";
import {
  type DocxContent,
  type ImportPhoto,
  readDocx,
} from "@/lib/import/docx";
import { type Fingerprint, fingerprint, matchPhotos } from "@/lib/import/match";
import {
  addedEntries,
  docEntries,
  longSide,
  type PhotoEntry,
  planScenes,
  type Removed,
  SHARP_PX,
} from "@/lib/import/plan";
import {
  type ImportBeat,
  importTitle,
  markFrontMatter,
  type Pairing,
  pairScenes,
  suggestMode,
} from "@/lib/import/scenes";
import type { StoryDraft } from "@/lib/story/draft";
import { photoForUpload } from "@/lib/story/resize-photo";
import {
  DEFAULT_FOCAL,
  NEW_STORY_SETTINGS,
  type Story,
  type StoryMode,
} from "@/lib/story/types";
import { ImportIntro } from "./ImportIntro";
import { ImportPhotos } from "./ImportPhotos";
import { ImportPreview } from "./ImportPreview";
import { type ImportProgress, ImportWords } from "./ImportWords";

/** The save's limits: beats per scene, characters per beat. */
const MAX_BEATS = 200;
const MAX_CHARS = 5000;

type Step =
  | { kind: "choose"; error?: string }
  | { kind: "reading" }
  /** The document has no photos: one is needed before the preview. */
  | { kind: "needs-photo"; error?: string }
  | { kind: "intro" }
  | { kind: "photos" }
  | { kind: "words" }
  | { kind: "mode" };

/** A beat's words within the save's limit: long ones split at a space. */
function chunks(text: string): string[] {
  const out: string[] = [];
  let rest = text;
  while (rest.length > MAX_CHARS) {
    const cut = rest.lastIndexOf(" ", MAX_CHARS);
    const at = cut > MAX_CHARS / 2 ? cut : MAX_CHARS;
    out.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  if (rest) out.push(rest);
  return out;
}

/** A photo the writer picked, measured; null when it can't be read. */
async function measured(file: File): Promise<ImportPhoto | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const photo = {
      blob: file,
      width: bitmap.width,
      height: bitmap.height,
      url: URL.createObjectURL(file),
    };
    bitmap.close();
    return photo;
  } catch {
    return null;
  }
}

/**
 * The dashboard's New story button and the import it starts
 * (DESIGN-SYSTEM.md → New story). A Word file is read on the device, in a
 * sheet; then an intro (the title page, the title) and three full-screen
 * steps, one decision each: Photos (every photo looking its best: swap in
 * originals, replace, remove), Match (the structure: words before or after
 * each photo, scene order, added photos, Take words) and Mode (Slide or
 * Scroll, the finished story on the real stage). Import, on Mode, builds
 * the draft and opens it. `planScenes()` is the one place scenes and their
 * words are worked out, for every step and the import.
 */
export function NewStory({ byline }: { byline: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>({ kind: "choose" });
  const [content, setContent] = useState<DocxContent | null>(null);
  /** The photos the document's words sit on (one the writer picked, when
   * the document had none). Entries point into this. */
  const [docPhotos, setDocPhotos] = useState<ImportPhoto[]>([]);
  const [entries, setEntries] = useState<PhotoEntry[]>([]);
  /** Document photos the writer removed (their words go to another scene). */
  const [removed, setRemoved] = useState<Removed[]>([]);
  /** Photo Check: uploaded photos not in use (no match, or swapped out). */
  const [unmatched, setUnmatched] = useState<ImportPhoto[]>([]);
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState<StoryMode>("slide");
  const [pairing, setPairing] = useState<Pairing>("before");
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [progress, setProgress] = useState<ImportProgress | null>(null);

  // Every photo read here has a blob URL (to show it before it's
  // uploaded); they're all freed when the import closes.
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

  // Fingerprints, worked out once per photo.
  const prints = useRef(new Map<Blob, Promise<Fingerprint | null>>());
  const printOf = (blob: Blob) => {
    let print = prints.current.get(blob);
    if (!print) {
      print = fingerprint(blob);
      prints.current.set(blob, print);
    }
    return print;
  };

  const scenes = useMemo(
    () => (content ? pairScenes(content.blocks, pairing) : []),
    [content, pairing]
  );
  const beatCount = scenes.reduce((n, s) => n + s.beats.length, 0);
  const planned = useMemo(
    () => planScenes(entries, removed, scenes, docPhotos),
    [entries, removed, scenes, docPhotos]
  );
  const small = planned.filter((s) => longSide(s.photo) < SHARP_PX).length;

  // The story as it would import, for the preview: the photos stay on the
  // device (blob URLs); ids are stable so the stage doesn't restart.
  const preview = useMemo<Story | null>(() => {
    if (!planned.length) return null;
    const mediaId = (entry: PhotoEntry) => `media-${entry.key}`;
    return {
      id: "import",
      authorId: "",
      title,
      byline,
      slug: "",
      status: "draft",
      mode,
      coverMediaId: mediaId(planned[0].entry),
      publishedAt: null,
      settings: NEW_STORY_SETTINGS,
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
      media: planned.map(({ entry, photo }) => ({
        id: mediaId(entry),
        kind: "image" as const,
        storagePath: photo.url,
        width: photo.width,
        height: photo.height,
        alt: "",
        focal: DEFAULT_FOCAL,
      })),
    };
  }, [planned, title, byline, mode]);

  const close = () => {
    if (progress?.kind === "importing") return;
    setOpen(false);
    setStep({ kind: "choose" });
    setContent(null);
    setDocPhotos([]);
    setEntries([]);
    setRemoved([]);
    setUnmatched([]);
    setNotice(null);
    setProgress(null);
    prints.current.clear();
    freeUrls();
  };

  const read = async (file: File) => {
    setStep({ kind: "reading" });
    try {
      const read = await readDocx(file);
      keep(read.photos);
      // Opening lines (a title, a date, "Chapter 1") aren't the story's
      // first paragraph.
      const doc = { ...read, blocks: markFrontMatter(read.blocks) };
      setContent(doc);
      setTitle(importTitle(doc.blocks, file.name));
      setMode(suggestMode(doc.blocks));
      setPairing("before");
      setDocPhotos(doc.photos);
      setEntries(docEntries(doc.photos.length));
      setRemoved([]);
      setStep(doc.photos.length ? { kind: "intro" } : { kind: "needs-photo" });
    } catch {
      setStep({
        kind: "choose",
        error: "That file couldn't be read. Is it a Word (.docx) file?",
      });
    }
  };

  /** No photos in the document: the first picked carries every word; any
   * others come in as new scenes after it. */
  const pickFirst = async (files: File[]) => {
    const picked = keep(await Promise.all(files.map(measured))).filter(
      (p): p is ImportPhoto => !!p
    );
    if (!picked.length) {
      setStep({
        kind: "needs-photo",
        error: "That photo couldn't be read. Try a JPEG or PNG.",
      });
      return;
    }
    setDocPhotos([picked[0]]);
    setEntries([...docEntries(1), ...addedEntries(picked.slice(1))]);
    setStep({ kind: "intro" });
  };

  /**
   * Add originals (Photos): each file is matched against the document's
   * photos that haven't been swapped yet. A match at least as big swaps in
   * (ORIGINAL); a smaller one is the same photo (ALREADY IN); the rest are
   * reported, not added: adding photos to the story is Match's job.
   */
  const addPhotos = async (files: File[]) => {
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
      const matches = matchPhotos(docPrints, filePrints);
      const swaps = new Map<string, ImportPhoto>();
      let same = 0;
      matches.forEach((entryAt, fileAt) => {
        const entry = openEntries[entryAt];
        const photo = photos[fileAt];
        if (longSide(photo) >= longSide(docPhotos[entry.index])) {
          swaps.set(entry.key, photo);
        } else same++;
      });
      const unmatchedNow = photos.filter((_, i) => !matches.has(i));
      setUnmatched((current) => [...current, ...unmatchedNow]);
      setEntries((current) =>
        current.map((e) =>
          e.kind === "doc" && swaps.has(e.key)
            ? { ...e, original: swaps.get(e.key) }
            : e
        )
      );
      setNotice(
        [
          swaps.size && `${swaps.size} SWAPPED`,
          unmatchedNow.length && `${unmatchedNow.length} DIDN'T MATCH`,
          same && `${same} ALREADY IN`,
          unread && `${unread} COULDN'T BE READ`,
        ]
          .filter(Boolean)
          .join(" · ") || null
      );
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
  const replaceWith = (key: string, photo: ImportPhoto) => {
    const entry = entries.find((e) => e.key === key);
    if (!entry) return;
    const old = entry.kind === "doc" ? entry.original : entry.photo;
    setUnmatched((current) => [
      ...current.filter((p) => p !== photo),
      ...(old ? [old] : []),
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

  const replace = async (key: string, file: File) => {
    const [photo] = keep([await measured(file)]);
    if (!photo) {
      setNotice("THAT PHOTO COULDN'T BE READ");
      return;
    }
    replaceWith(key, photo);
  };

  /** A wrong match: the document's photo back; the file to the unmatched. */
  const unmatch = (key: string) => {
    const entry = entries.find((e) => e.key === key);
    if (entry?.kind !== "doc" || !entry.original) return;
    setUnmatched((current) => [...current, entry.original!]);
    setEntries((current) =>
      current.map((e) =>
        e.key === key && e.kind === "doc" ? { ...e, original: undefined } : e
      )
    );
  };

  /**
   * Remove a scene's photo. A document photo's words join the scene before
   * it (after, when it's first), and follow that scene wherever it goes; an
   * added photo's taken words go back where they came from.
   */
  const remove = (key: string) => {
    const at = entries.findIndex((e) => e.key === key);
    const entry = entries[at];
    if (!entry || entries.length < 2) return;
    if (entry.kind === "doc") {
      const into = entries[at > 0 ? at - 1 : 1].key;
      setRemoved((current) => [
        ...current.map((r) => (r.into === key ? { ...r, into } : r)),
        { key, index: entry.index, into },
      ]);
    } else {
      setRemoved((current) =>
        current.map((r) =>
          r.into === key ? { ...r, into: entries[at > 0 ? at - 1 : 1].key } : r
        )
      );
    }
    setEntries((current) => current.filter((e) => e.key !== key));
  };

  /** Match: the scenes in a new order. */
  const reorder = (keys: string[]) =>
    setEntries((current) =>
      keys.flatMap((k) => current.filter((e) => e.key === k))
    );

  /** Match's +: photos added after a scene (-1: first), as breathers. */
  const addAt = async (after: number, files: File[]) => {
    const photos = keep(await Promise.all(files.map(measured))).filter(
      (p): p is ImportPhoto => !!p
    );
    if (!photos.length) return;
    const added = addedEntries(photos);
    setEntries((current) => [
      ...current.slice(0, after + 1),
      ...added,
      ...current.slice(after + 1),
    ]);
  };

  /** Take words: an added photo claims beats (or gives them back). */
  const claim = (key: string, ats: number[] | undefined) =>
    setEntries((current) =>
      current.map((e) => {
        if (e.kind !== "added") return e;
        if (e.key === key) return { ...e, claims: ats };
        // A beat belongs to one photo: taking it from another added photo.
        const left = e.claims?.filter((at) => !ats?.includes(at));
        return left?.length === e.claims?.length ? e : { ...e, claims: left };
      })
    );

  const build = async () => {
    if (!content || !planned.length) return;
    const total = planned.length;
    setProgress({ kind: "importing", done: 0, total });
    const created = await createDraftStory({ title, mode }).catch(() => null);
    if (!created?.ok) {
      setProgress({
        kind: "failed",
        message:
          created?.reason === "signed-out"
            ? "You're signed out. Sign in again, then import."
            : "The story couldn't be started. Try again.",
      });
      return;
    }

    // Each photo, sent as it is when it's small enough (the server encodes
    // it once), else resized here first.
    const mediaIds: (string | null)[] = [];
    for (const [i, { photo }] of planned.entries()) {
      setProgress({ kind: "importing", done: i, total });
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
      const added = await addPhoto(created.id, form).catch(() => null);
      mediaIds.push(added?.ok ? added.media.id : null);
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
      setProgress({
        kind: "failed",
        message: "The photos couldn't be added. Open the draft to add them.",
        storyId: created.id,
      });
      return;
    }

    const draft: StoryDraft = {
      title,
      byline: created.byline,
      mode,
      coverMediaId: built[0].mediaId,
      settings: created.settings,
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
    // A failed save changes nothing (it's all or none), so it's tried once
    // more before giving up: the words exist only here until it lands.
    const save = () =>
      saveStory(created.id, draft, created.savedAt).catch(() => null);
    let saved = await save();
    if (!saved?.ok && saved?.reason !== "conflict") saved = await save();
    if (!saved?.ok) {
      setProgress({
        kind: "failed",
        message: "The words couldn't be saved. Open the draft to try again.",
        storyId: created.id,
      });
      return;
    }
    setProgress({ kind: "importing", done: total, total });
    router.push(`/edit/${created.id}`);
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}>New story</Button>

      {open &&
        (step.kind === "choose" ||
          step.kind === "reading" ||
          step.kind === "needs-photo") && (
          <Sheet open onClose={close} title="New story">
            {step.kind === "needs-photo" ? (
              <div className="flex flex-col gap-3">
                <p className="type-label text-ink-muted">
                  NO PHOTOS · {beatCount} {beatCount === 1 ? "BEAT" : "BEATS"}
                </p>
                <label
                  className={`${buttonClasses("secondary", "tool")} w-full cursor-pointer gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent`}
                >
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={(event) => {
                      const files = Array.from(event.target.files ?? []);
                      event.target.value = "";
                      if (files.length) void pickFirst(files);
                    }}
                  />
                  <PlusIcon />
                  Upload photo
                </label>
                {step.error && (
                  <p role="alert" className="type-ui-small text-ink-muted">
                    {step.error}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <label
                  className={`${buttonClasses("primary", "tool")} w-full gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${step.kind === "reading" ? "cursor-progress" : "cursor-pointer"}`}
                >
                  <input
                    type="file"
                    accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="sr-only"
                    disabled={step.kind === "reading"}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void read(file);
                    }}
                  />
                  <span aria-live="polite">
                    {step.kind === "reading"
                      ? "Reading…"
                      : "Upload a Word file"}
                  </span>
                </label>
                {step.kind === "choose" && step.error && (
                  <p role="alert" className="type-ui-small text-ink-muted">
                    {step.error}
                  </p>
                )}
              </div>
            )}
          </Sheet>
        )}

      {open && step.kind === "intro" && preview && (
        <ImportIntro
          story={preview}
          onTitle={setTitle}
          counts={
            <>
              {planned.length} {planned.length === 1 ? "PHOTO" : "PHOTOS"} ·{" "}
              {beatCount} {beatCount === 1 ? "BEAT" : "BEATS"}
              {small > 0 && (
                <span className="text-attention"> · {small} SMALL</span>
              )}
            </>
          }
          onCancel={close}
          // Nothing small: Photos has nothing to do, so Match is next.
          onStart={() => setStep({ kind: small ? "photos" : "words" })}
        />
      )}

      {open && step.kind === "photos" && (
        <ImportPhotos
          title={title}
          planned={planned}
          docPhotos={docPhotos}
          unmatched={unmatched}
          onReplaceWith={replaceWith}
          onDiscard={(photo) =>
            setUnmatched((current) => current.filter((p) => p !== photo))
          }
          skipped={content?.skipped ?? 0}
          notice={notice}
          adding={adding}
          onAdd={(files) => void addPhotos(files)}
          onReplace={(key, file) => void replace(key, file)}
          onUnmatch={unmatch}
          onRemove={remove}
          onBack={() => setStep({ kind: "intro" })}
          onNext={() => setStep({ kind: "words" })}
        />
      )}

      {open && step.kind === "words" && (
        <ImportWords
          title={title}
          planned={planned}
          pairing={content?.photos.length ? pairing : null}
          onPairing={setPairing}
          onReorder={reorder}
          onAddAt={(after, files) => void addAt(after, files)}
          onTake={claim}
          onGiveBack={(key) => claim(key, undefined)}
          onRemove={remove}
          onBack={() => setStep({ kind: "photos" })}
          onNext={() => setStep({ kind: "mode" })}
        />
      )}

      {open && step.kind === "mode" && preview && (
        <ImportPreview
          story={preview}
          onMode={setMode}
          progress={progress}
          onBack={() => {
            setProgress(null);
            setStep({ kind: "words" });
          }}
          onImport={() => void build()}
          onOpenDraft={(id) => router.push(`/edit/${id}`)}
          onRetry={() => setProgress(null)}
        />
      )}
    </>
  );
}
