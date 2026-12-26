"use client";

import {
  MAX_PHOTOS_PER_STORY,
  PITCHES_FULL_NOTE,
  STORIES_FULL_NOTE,
} from "@/lib/limits";
import { ColorBars } from "@/components/ui/ColorBars";
import { TuningMark } from "@/components/ui/TuningMark";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { leadInputClasses } from "@/components/editor/field";
import { Button, buttonClasses } from "@/components/ui/Button";
import {
  FolderIcon,
  PencilIcon,
  PlusIcon,
  UploadIcon,
} from "@/components/ui/icons";
import { createDraftStory } from "@/app/stories/actions";
import { Sheet } from "@/components/ui/Sheet";
import { readDocx } from "@/lib/import/docx";
import { LinkError, readLink } from "@/lib/import/link";
import { isSmall } from "@/lib/import/plan";
import { guessPairing } from "@/lib/import/scenes";
// integration: riff (the receive page opens the import from a piece)
import { readRiff } from "@/integrations/riff/import";
import type { ImportSource } from "@/lib/import/source";
import { LinkSources } from "./LinkSources";
import { ImportIntro } from "./ImportIntro";
import { ImportPhotos } from "./ImportPhotos";
import { ScratchPhotos } from "./ScratchPhotos";
import { ScratchPlace } from "./ScratchPlace";
import { ScratchText } from "./ScratchText";
import { ImportWords } from "./ImportWords";
import { useImport } from "./useImport";

/** Does it look like a web address (the server decides if it can read it:
 * a Google Doc, a Substack post on any domain, or the writer's own Riff
 * piece)? */
function isLink(text: string): boolean {
  try {
    const url = new URL(text.trim());
    // localhost too: Riff's address in local dev.
    return (
      /^https?:$/.test(url.protocol) &&
      (url.hostname.includes(".") || url.hostname === "localhost")
    );
  } catch {
    return false;
  }
}

type Step =
  | { kind: "choose"; error?: string }
  /** Reading a source: what's happening, e.g. "Getting photos 3 of 12…". */
  | {
      kind: "reading";
      status: string;
      /** A link's photos coming in, 0 to 1: the page's colour bars fill. */
      progress?: number;
    }
  /** The source has no photos: one is needed before the steps. */
  | { kind: "needs-photo"; error?: string }
  /** Read: the way from here to readers, then Review now or Quick import. */
  | { kind: "intro" }
  | { kind: "photos" }
  | { kind: "words" }
  /** Bring it all in: its own three steps, then the intro. */
  | { kind: "scratch-photos" }
  | { kind: "scratch-text" }
  | { kind: "scratch-place" };

/** The import's steps, each shown only when it has a question to ask
 * (`flow`): Photo Check when photos may look soft, Text Match when the
 * pairing isn't sure. The mode is guessed (the editor's story settings
 * change it); none at all: the intro's Start editing imports at once. */
type FlowStep = "photos" | "words";
const FLOW_NAMES: Record<FlowStep, string> = {
  photos: "PHOTO CHECK",
  words: "TEXT MATCH",
};
/** Back's name, to the step before. */
const BACK_TO: Record<FlowStep, string> = {
  photos: "Back to Photo Check",
  words: "Back to Text Match",
};
const SCRATCH_KINDS = [
  "scratch-photos",
  "scratch-text",
  "scratch-place",
] as const;

/** What adding photos to Bring it all in couldn't do, as a status line:
 * files that couldn't be read, and photos past the story's limit. */
function addedNote({ unread, over }: { unread: number; over: number }) {
  const parts = [
    ...(unread ? [`${unread} COULDN'T BE READ · TRY A JPEG OR PNG`] : []),
    ...(over
      ? [`${over} LEFT OUT · UP TO ${MAX_PHOTOS_PER_STORY} PHOTOS A STORY`]
      : []),
  ];
  return parts.length ? parts.join(" · ") : null;
}

/**
 * Bringing a story in, on Your stories (DESIGN-SYSTEM.md → New story): a
 * link field right on the page (a Google Doc shared with anyone who has
 * the link, or a Substack post). Empty, it sits beside two buttons, New
 * (start from scratch) and Word (a Word file); once it holds a link,
 * they give way to Import story. Larger as the first visit's whole page
 * (`first`). Once read, an import opens on its intro (the cover, full
 * screen): Start editing when all's ready, else Review import or Straight
 * to editor. Review is up to two full-screen steps, shown only when they
 * have a question to ask (`flow`): Photo Check (photos that may look
 * soft) and Text Match (words before or after each photo, when that isn't
 * clear); the last one's Import builds the draft and opens it. The mode
 * is guessed (`guessMode`), never asked. The title is
 * the source's; it's edited later, in the editor. **New** opens a sheet:
 * Write it here (a blank draft, no photos yet, straight to the editor) or
 * Bring it all in, with its own steps: Photos, Text (with its title; may be
 * left empty: then each photo a scene, Slide) and Place (photos between the
 * beats), then the intro; its mode is guessed too. The engine (`useImport`) is
 * the same for every source.
 */
export function NewStory({
  byline,
  first = false,
  growth = false,
  riff,
}: {
  byline: string;
  /** The first visit: no stories yet, so this is the page. */
  first?: boolean;
  /** On Growth stories: made for another writer, by the growth team. */
  growth?: boolean;
  /**
   * From a Riff piece (the receive page shows this on "Make it"): no link
   * field; the piece is read at once, then its steps as for any source. `onStatus` reports reading and
   * failure to the page; leaving from the first step calls `onLeave`.
   */
  // integration: riff
  riff?: {
    /** The piece the receive page shows (read only if it's still the
     * writer's held place). */
    piece: string;
    onStatus: (status: string | null, error?: string) => void;
    onLeave: () => void;
  };
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: "choose" });
  /** The steps this import shows, in order (see FlowStep). */
  const [flow, setFlow] = useState<FlowStep[]>([]);
  const flowNames = flow.map((kind) => FLOW_NAMES[kind]);
  /** On to the step after this one in the flow; after the last, import
   * (its progress plays over the cover, on the intro). */
  const nextAfter = (kind: FlowStep) => {
    const next = flow[flow.indexOf(kind) + 1];
    if (next) return setStep({ kind: next });
    setStep({ kind: "intro" });
    void create();
  };
  /** The last step's button imports. */
  const lastStep = (kind: FlowStep) => flow[flow.length - 1] === kind;
  /** Back to the step before; from the first, back to the intro. */
  const backFrom = (kind: FlowStep) => {
    const at = flow.indexOf(kind);
    setStep(at <= 0 ? { kind: "intro" } : { kind: flow[at - 1] });
  };
  const backLabelFor = (kind: FlowStep) => {
    const at = flow.indexOf(kind);
    if (at <= 0) return "Back";
    return BACK_TO[flow[at - 1]];
  };
  const [link, setLink] = useState("");
  /** Start from scratch's words, as typed (kept going back and forth). */
  const [text, setText] = useState("");
  /** Start from scratch: a line about the last photo upload. */
  const [photoNotice, setPhotoNotice] = useState<string | null>(null);
  const story = useImport(byline, growth);
  const reading = step.kind === "reading";
  const scratch = story.source?.kind === "scratch";
  /** Start from scratch: more than one photo, so there's placing to do
   * (one photo simply holds every word). */
  const placing = story.scratchPhotos.length > 1;
  /** The first scene has its photo (the intro can show the story). */
  const firstScene = !placing || story.placed.some((p) => p.gap === 0);

  const goTo = (i: number) => {
    story.setProgress(null);
    if (!scratch) {
      if (flow[i]) setStep({ kind: flow[i] });
      return;
    }
    // Text on needs a photo; Place needs words and photos to place.
    const kind = SCRATCH_KINDS[i];
    if (i >= 1 && !story.scratchPhotos.length) return;
    if (kind === "scratch-place" && (!story.beatCount || !placing)) return;
    setStep({ kind });
  };

  /** Photo Check's kept photos (looked at, kept as they are): held here so
   * they stay kept going back and forth between the steps. */
  const [keptPhotos, setKeptPhotos] = useState<ReadonlySet<string>>(
    () => new Set()
  );

  const close = () => {
    // Not while photos are being read or matched: they belong to this import.
    if (reading || story.adding || story.progress?.kind === "importing") {
      return;
    }
    setStep({ kind: "choose" });
    setLink("");
    setText("");
    setPhotoNotice(null);
    story.reset();
    // integration: riff. Every way out (Cancel, closing Add a photo, Back
    // from the first step) hands the receive page back.
    riff?.onLeave();
  };

  /** New's sheet: Write it here, or Bring it all in. */
  const [newOpen, setNewOpen] = useState(false);
  /** Write it here is making the draft; or what stopped it. */
  const [blankState, setBlankState] = useState<"making" | string | null>(null);

  /** Bring it all in: photos, then words, then where the photos go. */
  const startScratch = () => {
    setNewOpen(false);
    story.reset();
    story.startScratch();
    setText("");
    setPhotoNotice(null);
    setStep({ kind: "scratch-photos" });
  };

  /** Write it here: a draft with no photos yet, straight to the editor
   * (it's renamed there; its first scene's photo becomes the cover). */
  const writeHere = async () => {
    if (blankState === "making") return;
    setBlankState("making");
    const created = await createDraftStory({
      title: "New Story",
      mode: "slide",
      growth: growth ? {} : undefined,
    }).catch(() => null);
    if (created?.ok) {
      router.push(`/edit/${created.id}`);
      return;
    }
    setBlankState(
      created?.reason === "signed-out"
        ? "You're signed out. Sign in again, then try again."
        : created?.reason === "limit"
          ? growth
            ? PITCHES_FULL_NOTE
            : STORIES_FULL_NOTE
          : "The story couldn't be started. Try again."
    );
  };

  /** Build the story and open it in the editor. */
  const create = async () => {
    const id = await story.build();
    if (id) router.push(`/edit/${id}`);
  };
  const retrySave = async () => {
    const id = await story.retrySave();
    if (id) router.push(`/edit/${id}`);
  };

  /** Read a source, then begin (or ask for a photo first). */
  const begin = async (
    status: string,
    read: () => Promise<ImportSource>,
    failed: (error: unknown) => string
  ) => {
    setStep({ kind: "reading", status });
    riff?.onStatus(status);
    try {
      const source = await read();
      riff?.onStatus(null);
      setKeptPhotos(new Set());
      // Only the steps with a question to ask (measured from the source
      // here: the import's state still holds the last render's).
      const steps: FlowStep[] = [
        ...(source.photos.some(isSmall) ? (["photos"] as const) : []),
        ...(guessPairing(source.blocks).sure ? [] : (["words"] as const)),
      ];
      setFlow(steps);
      if (!story.start(source)) setStep({ kind: "needs-photo" });
      else setStep({ kind: "intro" });
    } catch (error) {
      setStep({ kind: "choose", error: failed(error) });
      riff?.onStatus(null, failed(error));
    }
  };

  const readFile = (file: File) =>
    begin(
      "Reading the document…",
      () => readDocx(file),
      () => "That file couldn't be read. Is it a Word (.docx) file?"
    );

  const readUrl = () =>
    begin(
      "Reading the page…",
      () =>
        readLink(link, (done, total) =>
          setStep({
            kind: "reading",
            status: total
              ? `Getting photos ${Math.min(done + 1, total)} of ${total}…`
              : "Reading the page…",
            progress: total ? done / total : undefined,
          })
        ),
      (error) =>
        error instanceof LinkError
          ? error.message
          : "That page couldn't be read. Try again."
    );

  // From a Riff piece: read it as soon as the steps open (the receive
  // page shows them on "Make it"). Once per open, Strict Mode included.
  const readPiece = useEffectEvent(() => {
    if (!riff) return;
    void begin(
      "Bringing your piece over…",
      () =>
        readRiff(riff.piece, (done, total) => {
          const status = total
            ? `Getting photos ${Math.min(done + 1, total)} of ${total}…`
            : "Bringing your piece over…";
          setStep({ kind: "reading", status });
          riff.onStatus(status);
        }),
      (error) =>
        error instanceof LinkError
          ? error.message
          : "Your piece couldn't be brought over. Try again."
    );
  });
  const riffRead = useRef(false);
  useEffect(() => {
    if (riffRead.current) return;
    riffRead.current = true;
    readPiece();
  }, []);

  const pickFirst = async (files: File[]) => {
    const picked = await story.pickFirst(files);
    if (picked.length) {
      // The steps again, now there are photos: Photo Check if any may look
      // soft (the words had nothing to pair with, so no Text Match).
      const steps: FlowStep[] = [
        ...(picked.some(isSmall) ? (["photos"] as const) : []),
      ];
      setFlow(steps);
      setStep({ kind: "intro" });
    } else
      setStep({
        kind: "needs-photo",
        error: "That photo couldn't be read. Try a JPEG or PNG.",
      });
  };

  const { source, planned, beatCount, preview } = story;
  const counts = [
    `${planned.length} ${planned.length === 1 ? "PHOTO" : "PHOTOS"}`,
    `${beatCount} ${beatCount === 1 ? "BEAT" : "BEATS"}`,
    ...(source?.notes ?? []),
  ].join(" · ");

  return (
    <>
      {!riff && (
        <div className="flex flex-col gap-2">
          {/* A link first: a shared Google Doc, a Substack post or the
              writer's own Riff piece. */}
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              if (isLink(link) && !reading) void readUrl();
            }}
          >
            <div className="relative flex sm:flex-1">
              <input
                type="url"
                inputMode="url"
                aria-label="Paste a link"
                aria-describedby="link-sources"
                placeholder="Paste a link"
                // The way in that matters most: a brighter edge than other
                // fields (`ink-faint`), and the only filled button is Import
                // story, once there's a link.
                className={`${leadInputClasses} ${first ? "h-13" : ""} w-full`}
                value={link}
                disabled={reading}
                onChange={(event) => setLink(event.target.value)}
              />
              {/* What it takes, while it's empty: the marks, in their
                  own colours. */}
              <span id="link-sources" className="sr-only">
                Google Docs, Substack or Riff
              </span>
              {!link && (
                <LinkSources className="pointer-events-none absolute inset-y-0 right-4 text-base" />
              )}
            </div>
            {/* A link that looks real: Import story. Otherwise the two ways
              in without one: New (start from scratch) and Word (a Word
              file; its photos come out compressed, so a link stays the
              main way in). */}
            {isLink(link) ? (
              <Button
                type="submit"
                size={first ? "page" : "tool"}
                disabled={reading}
              >
                Import story
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size={first ? "page" : "tool"}
                  disabled={reading}
                  onClick={() => {
                    setBlankState(null);
                    setNewOpen(true);
                  }}
                  className="flex-1 gap-2"
                >
                  <PencilIcon />
                  New
                </Button>
                <label
                  className={`${buttonClasses("secondary", first ? "page" : "tool")} flex-1 gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${reading ? "cursor-progress opacity-50" : "cursor-pointer"}`}
                >
                  <input
                    type="file"
                    aria-label="Choose a Word file"
                    accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="sr-only"
                    disabled={reading}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void readFile(file);
                    }}
                  />
                  <UploadIcon />
                  Word
                </label>
              </div>
            )}
          </form>
          <p
            aria-live="polite"
            className="flex items-center gap-2 type-ui-small text-ink-muted empty:hidden"
          >
            {step.kind === "reading" && <TuningMark />}
            {step.kind === "reading" ? step.status : null}
          </p>
          {step.kind === "choose" && step.error && (
            <p role="alert" className="type-ui-small text-ink">
              {step.error}
            </p>
          )}
        </div>
      )}

      {/* Reading a link: Your stories' colour bars fill as its photos come
          in (laid over them, at the top of the screen). */}
      {step.kind === "reading" && step.progress !== undefined && (
        <ColorBars
          progress={step.progress}
          className="fixed inset-x-0 top-0 z-40 bg-bg"
        />
      )}

      {/* New: the two ways to start without a link. */}
      {newOpen && (
        <Sheet open onClose={() => setNewOpen(false)} title="New story">
          <div className="flex flex-col gap-3">
            <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
              {[
                {
                  icon: <PencilIcon />,
                  name: "Write it here",
                  line: "A blank story. Add photos and write scene by scene.",
                  onPick: () => void writeHere(),
                  busy: blankState === "making",
                },
                {
                  icon: <FolderIcon />,
                  name: "Bring it all in",
                  line: "Drop your photos, paste your text, and match them up.",
                  onPick: startScratch,
                  busy: false,
                },
              ].map(({ icon, name, line, onPick, busy }) => (
                <li key={name}>
                  <button
                    type="button"
                    onClick={onPick}
                    disabled={blankState === "making"}
                    className="flex min-h-16 w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-control focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-progress"
                  >
                    <span className="mt-0.5 shrink-0 text-ink">{icon}</span>
                    <span className="flex flex-col gap-0.5">
                      <span className="flex items-center gap-2 type-ui-heading text-ink">
                        {busy && <TuningMark />}
                        {busy ? "Starting…" : name}
                      </span>
                      <span className="type-ui-body text-ink-muted">
                        {line}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {blankState && blankState !== "making" && (
              <p role="alert" className="type-ui-small text-ink">
                {blankState}
              </p>
            )}
          </div>
        </Sheet>
      )}

      {/* A source with no photos: one is needed before the steps. */}
      {step.kind === "needs-photo" && (
        <Sheet open onClose={close} title="Add a photo">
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
        </Sheet>
      )}

      {step.kind === "intro" && preview && (
        <ImportIntro
          story={preview}
          counts={counts}
          softPhotos={
            !scratch && flow.includes("photos")
              ? // Not those already looked at and kept in Photo Check.
                planned.filter(
                  (p) => isSmall(p.photo) && !keptPhotos.has(p.entry.key)
                ).length
              : 0
          }
          textMatch={!scratch && flow.includes("words")}
          progress={story.progress}
          backLabel={scratch || riff ? "Back" : "Cancel import"}
          onBack={() => {
            // Bring it all in: back to where the photos were placed (or the
            // words, with one photo). An import: out.
            if (!scratch) return close();
            story.setProgress(null);
            setStep({ kind: placing ? "scratch-place" : "scratch-text" });
          }}
          onReview={() => setStep({ kind: flow[0] })}
          reviewLabel={scratch ? "Back to Text" : "Review import"}
          onReviewPhotos={() => {
            story.setProgress(null);
            // Bring it all in: the text (or photos) to cut is on Text.
            if (scratch) return setStep({ kind: "scratch-text" });
            if (!flow.includes("photos")) setFlow(["photos", ...flow]);
            setStep({ kind: "photos" });
          }}
          onQuickImport={() => void create()}
          onRetrySave={() => void retrySave()}
          onRetry={() => story.setProgress(null)}
        />
      )}

      {step.kind === "photos" && (
        <ImportPhotos
          kept={keptPhotos}
          onKeep={(key) =>
            setKeptPhotos((current) => new Set(current).add(key))
          }
          title={story.title}
          origin={source?.origin}
          planned={planned}
          docPhotos={story.docPhotos}
          unmatched={story.unmatched}
          onReplaceWith={story.replaceWith}
          onDiscard={story.discard}
          skipped={source?.skipped ?? 0}
          notice={story.notice}
          adding={story.adding}
          onAdd={(files) =>
            void story.addPhotos(files).then((swapped) => {
              // Full-size originals the writer dropped in: kept already.
              if (swapped.length) {
                setKeptPhotos((current) => new Set([...current, ...swapped]));
              }
            })
          }
          onReplace={story.replace}
          onUnmatch={story.unmatch}
          onRemove={story.remove}
          steps={flowNames}
          step={flow.indexOf("photos")}
          onStep={goTo}
          onBack={() => backFrom("photos")}
          backLabel={backLabelFor("photos")}
          last={lastStep("photos")}
          onNext={() => nextAfter("photos")}
        />
      )}

      {step.kind === "words" && (
        <ImportWords
          title={story.title}
          planned={planned}
          pairing={source?.photos.length ? story.pairing : null}
          onPairing={story.setPairing}
          steps={flowNames}
          step={flow.indexOf("words")}
          onStep={goTo}
          onBack={() => backFrom("words")}
          backLabel={backLabelFor("words")}
          last={lastStep("words")}
          onNext={() => nextAfter("words")}
        />
      )}

      {step.kind === "scratch-photos" && (
        <ScratchPhotos
          title={story.title}
          photos={story.scratchPhotos}
          adding={story.adding}
          notice={photoNotice}
          onAdd={async (files, folder) => {
            setPhotoNotice(null);
            // A dropped folder names the story, until the writer does.
            if (folder && !story.title.trim()) {
              story.setTitle(folder.trim().slice(0, 200));
            }
            setPhotoNotice(addedNote(await story.addScratchPhotos(files)));
          }}
          onRemove={story.removeScratchPhoto}
          onStep={goTo}
          onBack={close}
          onNext={() => setStep({ kind: "scratch-text" })}
        />
      )}

      {step.kind === "scratch-text" && (
        <ScratchText
          title={story.title}
          onTitle={story.setTitle}
          text={text}
          beats={beatCount}
          progress={story.progress}
          onText={(next) => {
            setText(next);
            story.setScratchText(next);
          }}
          onStep={goTo}
          onBack={() => {
            story.setProgress(null);
            setStep({ kind: "scratch-photos" });
          }}
          onNext={() => setStep({ kind: placing ? "scratch-place" : "intro" })}
          onCreate={() => void create()}
          onRetrySave={() => void retrySave()}
          onRetry={() => story.setProgress(null)}
        />
      )}

      {step.kind === "scratch-place" && (
        <ScratchPlace
          title={story.title}
          words={story.scratchWords}
          photos={story.scratchPhotos}
          placed={story.placed}
          onPlace={story.placeScratchPhoto}
          adding={story.adding}
          notice={photoNotice}
          onAdd={async (files) => {
            // As on Photos: a file that can't be read says so.
            setPhotoNotice(null);
            setPhotoNotice(addedNote(await story.addScratchPhotos(files)));
          }}
          onRemoveBeat={(index) => {
            // The words without that line, a blank line between each (the
            // same beats); the Text step shows the trimmed text.
            const next = story.scratchWords
              .filter((_, i) => i !== index)
              .map((b) => (b.kind === "text" ? b.text : ""))
              .join("\n\n");
            setText(next);
            story.setScratchText(next);
          }}
          onStep={goTo}
          onBack={() => setStep({ kind: "scratch-text" })}
          onNext={() => firstScene && setStep({ kind: "intro" })}
        />
      )}
    </>
  );
}
