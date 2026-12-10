"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createDraftStory } from "@/app/dashboard/actions";
import { addPhoto, saveStory } from "@/app/edit/[storyId]/actions";
import { Button, buttonClasses } from "@/components/ui/Button";
import { PlusIcon } from "@/components/ui/icons";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { inputClasses } from "@/components/editor/field";
import {
  type DocxContent,
  type ImportPhoto,
  readDocx,
} from "@/lib/import/docx";
import {
  type ImportBeat,
  importTitle,
  type Pairing,
  pairScenes,
  suggestMode,
} from "@/lib/import/scenes";
import type { StoryDraft } from "@/lib/story/draft";
import { resizePhoto } from "@/lib/story/resize-photo";
import type { StoryMode } from "@/lib/story/types";

/** Under this on its long side, a photo may look soft full screen on desktop. */
const SHARP_PX = 1600;
/** The save's limits: beats per scene, characters per beat. */
const MAX_BEATS = 200;
const MAX_CHARS = 5000;

const MODE_OPTIONS = [
  { value: "slide" as const, label: "Slide" },
  { value: "scroll" as const, label: "Scroll" },
];
const PAIRING_OPTIONS = [
  { value: "before" as const, label: "Words before the photo" },
  { value: "after" as const, label: "Words after the photo" },
];

type Step =
  | { kind: "choose"; error?: string }
  | { kind: "reading" }
  | { kind: "review" }
  | { kind: "importing"; done: number; total: number }
  | { kind: "failed"; message: string; storyId?: string };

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

/** A photo the writer picks when the document has none: measured. */
async function measured(file: File): Promise<ImportPhoto | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const photo = { blob: file, width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return photo;
  } catch {
    return null;
  }
}

/**
 * The dashboard's New story button and its sheet (DESIGN-SYSTEM.md → New
 * story sheet): a Word file read on the device, reviewed (title, mode, how
 * words pair with photos), then built as a draft and opened in the editor.
 */
export function NewStory() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>({ kind: "choose" });
  const [content, setContent] = useState<DocxContent | null>(null);
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState<StoryMode>("slide");
  const [suggested, setSuggested] = useState<StoryMode>("slide");
  const [pairing, setPairing] = useState<Pairing>("before");
  /** Photos picked here when the document has none. */
  const [picked, setPicked] = useState<ImportPhoto[]>([]);

  const photos = content?.photos.length ? content.photos : picked;
  const scenes = useMemo(
    () => (content ? pairScenes(content.blocks, pairing) : []),
    [content, pairing]
  );
  const beatCount = scenes.reduce((n, s) => n + s.beats.length, 0);
  const small = photos.filter(
    (p) => Math.max(p.width, p.height) < SHARP_PX
  ).length;

  // Scene 1's photo, for the preview.
  const firstPhoto = scenes[0] ? photos[scenes[0].photo] : undefined;
  const firstSrc = useMemo(
    () => (firstPhoto ? URL.createObjectURL(firstPhoto.blob) : null),
    [firstPhoto]
  );
  useEffect(
    () => () => {
      if (firstSrc) URL.revokeObjectURL(firstSrc);
    },
    [firstSrc]
  );

  const close = () => {
    if (step.kind === "importing") return;
    setOpen(false);
    setStep({ kind: "choose" });
    setContent(null);
    setPicked([]);
  };

  const read = async (file: File) => {
    setStep({ kind: "reading" });
    try {
      const doc = await readDocx(file);
      const mode = suggestMode(doc.blocks);
      setContent(doc);
      setTitle(importTitle(doc.blocks, file.name));
      setMode(mode);
      setSuggested(mode);
      setPairing("before");
      setPicked([]);
      setStep({ kind: "review" });
    } catch {
      setStep({
        kind: "choose",
        error: "That file couldn't be read. Is it a Word (.docx) file?",
      });
    }
  };

  const build = async () => {
    if (!content || !photos.length) return;
    const total = photos.length;
    setStep({ kind: "importing", done: 0, total });
    const created = await createDraftStory({ title, mode }).catch(() => null);
    if (!created?.ok) {
      setStep({
        kind: "failed",
        message:
          created?.reason === "signed-out"
            ? "You're signed out. Sign in again, then import."
            : "The story couldn't be started. Try again.",
      });
      return;
    }

    // Each photo, resized on the device, then stored like any other.
    const mediaIds: (string | null)[] = [];
    for (const [i, photo] of photos.entries()) {
      setStep({ kind: "importing", done: i, total });
      const resized = await resizePhoto(
        new File([photo.blob], `photo-${i + 1}`, { type: photo.blob.type })
      );
      if (!resized) {
        mediaIds.push(null);
        continue;
      }
      const form = new FormData();
      form.append(
        "photo",
        new File([resized], `photo-${i + 1}.jpg`, { type: "image/jpeg" })
      );
      const added = await addPhoto(created.id, form).catch(() => null);
      mediaIds.push(added?.ok ? added.media.id : null);
    }

    // Scenes on the photos that made it: a missing photo's words join the
    // scene before (or the first scene).
    const built: { mediaId: string; beats: ImportBeat[] }[] = [];
    let orphans: ImportBeat[] = [];
    for (const scene of scenes) {
      const mediaId = mediaIds[scene.photo];
      if (mediaId) {
        built.push({ mediaId, beats: [...orphans, ...scene.beats] });
        orphans = [];
      } else if (built.length) {
        built[built.length - 1].beats.push(...scene.beats);
      } else {
        orphans.push(...scene.beats);
      }
    }
    if (!built.length) {
      setStep({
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
    const saved = await saveStory(created.id, draft, created.savedAt).catch(
      () => null
    );
    if (!saved?.ok) {
      setStep({
        kind: "failed",
        message: "The words couldn't be saved. Open the draft to try again.",
        storyId: created.id,
      });
      return;
    }
    router.push(`/edit/${created.id}`);
  };

  const sceneOne = scenes[0];
  return (
    <>
      <Button onClick={() => setOpen(true)}>New story</Button>
      {open && (
        <Sheet open onClose={close} title="New story">
          {(step.kind === "choose" || step.kind === "reading") && (
            <div className="flex flex-col gap-3">
              <p className="type-ui-body text-ink-muted">
                Bring in a story you&rsquo;ve written. Its photos and words
                become scenes you can shape in the editor.
              </p>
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
                  {step.kind === "reading" ? "Reading…" : "Upload a Word file"}
                </span>
              </label>
              {step.kind === "choose" && step.error && (
                <p role="alert" className="type-ui-small text-ink-muted">
                  {step.error}
                </p>
              )}
            </div>
          )}

          {step.kind === "review" && content && (
            <div className="flex flex-col gap-5">
              <label className="flex flex-col gap-1.5 type-label text-ink-muted">
                Title
                <input
                  className={inputClasses}
                  value={title}
                  maxLength={200}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </label>
              <Segmented<StoryMode>
                label="Mode"
                value={mode}
                options={MODE_OPTIONS}
                onChange={setMode}
                hint={
                  suggested === "slide"
                    ? "Short paragraphs: Slide suits it."
                    : "Long paragraphs: Scroll suits it."
                }
              />

              {content.photos.length ? (
                <div className="flex flex-col gap-3">
                  <Segmented<Pairing>
                    label="Which words go with a photo"
                    value={pairing}
                    options={PAIRING_OPTIONS}
                    onChange={setPairing}
                  />
                  {/* Scene 1, as this pairing makes it. */}
                  {sceneOne && (
                    <div className="flex gap-3 rounded-md border border-border bg-surface-alt p-2">
                      {firstSrc && (
                        // The file's own photo, from the device: no
                        // optimising (it isn't uploaded yet).
                        <Image
                          src={firstSrc}
                          alt=""
                          width={64}
                          height={80}
                          unoptimized
                          className="h-20 w-16 shrink-0 rounded-sm object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="type-label text-ink-faint">SC 01</p>
                        <p className="line-clamp-3 type-ui-small text-ink">
                          {sceneOne.beats.map((b) => b.text).join(" ") ||
                            "No words: a breather."}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <p className="type-ui-body text-ink-muted">
                    This document has no photos. Add at least one: the words
                    start on it, and you can add scenes in the editor.
                  </p>
                  <label
                    className={`${buttonClasses("secondary", "tool")} w-full cursor-pointer gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent`}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="sr-only"
                      onChange={async (event) => {
                        const files = Array.from(event.target.files ?? []);
                        event.target.value = "";
                        const added = await Promise.all(files.map(measured));
                        setPicked((p) => [
                          ...p,
                          ...added.filter((x): x is ImportPhoto => !!x),
                        ]);
                      }}
                    />
                    <PlusIcon />
                    Add from camera roll
                  </label>
                </div>
              )}

              <div className="flex flex-col gap-1">
                <p className="type-label text-ink-muted">
                  {photos.length} {photos.length === 1 ? "PHOTO" : "PHOTOS"} ·{" "}
                  {beatCount} {beatCount === 1 ? "BEAT" : "BEATS"}
                </p>
                {small > 0 && (
                  <p className="type-ui-small text-ink-muted">
                    {small === 1 ? "1 photo is" : `${small} photos are`} small
                    and may look soft on desktop: swap{" "}
                    {small === 1 ? "it" : "them"} for the original in the
                    editor.
                  </p>
                )}
                {content.skipped > 0 && (
                  <p className="type-ui-small text-ink-muted">
                    {content.skipped === 1
                      ? "1 image couldn't be read and was"
                      : `${content.skipped} images couldn't be read and were`}{" "}
                    left out.
                  </p>
                )}
              </div>

              <Button onClick={() => void build()} disabled={!photos.length}>
                Import
              </Button>
            </div>
          )}

          {step.kind === "importing" && (
            <p aria-live="polite" className="type-ui-body text-ink">
              {step.done < step.total
                ? `Adding photo ${step.done + 1} of ${step.total}…`
                : "Saving…"}
            </p>
          )}

          {step.kind === "failed" && (
            <div className="flex flex-col gap-3">
              <p role="alert" className="type-ui-body text-ink">
                {step.message}
              </p>
              {step.storyId ? (
                <Button onClick={() => router.push(`/edit/${step.storyId}`)}>
                  Open the draft
                </Button>
              ) : (
                <Button onClick={() => setStep({ kind: "review" })}>
                  Back
                </Button>
              )}
            </div>
          )}
        </Sheet>
      )}
    </>
  );
}
