"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { inputClasses } from "@/components/editor/field";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { Segmented, type SegmentedOption } from "@/components/ui/Segmented";
import { TuningMark } from "@/components/ui/TuningMark";
import { plainText } from "@/lib/story/inline";
import { sceneKind, type Story } from "@/lib/story/types";
import { canMakeReels, makeReel } from "./encode";
import { Painter } from "./frame";
import { FORMATS, REEL, type ReelFormat } from "./geometry";
import { InstagramChrome, StoryReplyBar } from "./InstagramChrome";
import { measureLayout, type ReelLayout, ReelLayoutProbe } from "./layout";
import { ReelPhotos } from "./photos";
import { formatLength, type ReelRange, reelPages, wholeStory } from "./plan";
import { scrollDirector } from "./scroll";
import { type Director, slideDirector } from "./slide";

type Making =
  | { state: "idle" }
  | { state: "making"; done: number }
  | { state: "ready"; file: File; url: string }
  | { state: "error"; message: string };

function directorFor(story: Story, range: ReelRange, layout: ReelLayout) {
  return story.mode === "slide"
    ? slideDirector(story, range, layout)
    : scrollDirector(story, range, layout);
}

const FORMAT_OPTIONS: SegmentedOption<ReelFormat>[] = [
  { value: "original", label: "Original" },
  { value: "story", label: "Story" },
  { value: "reel", label: "Reel" },
];

const ALL_FORMATS = FORMAT_OPTIONS.map((o) => o.value);

/** What each video is for, under the picker. */
const FORMAT_ABOUT: Record<ReelFormat, string> = {
  original:
    "Exactly as it plays in the reader. Save it to your phone or computer and post it anywhere.",
  story:
    "For Instagram Stories. Text stays clear of your name along the top; the reply bar sits under the video, so it can come further down.",
  reel: "For Instagram Reels. Text stays clear of the caption along the bottom and the buttons up the right.",
};

type Layouts = Record<ReelFormat, ReelLayout>;

/** A page as the pickers name it: "Scene 3: I remember the…". */
function pageLabel(story: Story, index: number): string {
  const scene = story.scenes[index];
  const number = story.scenes
    .slice(0, index + 1)
    .filter((s) => sceneKind(s) === "scene").length;
  if (sceneKind(scene) === "section") {
    return `Section: ${scene.settings.section?.title ?? ""}`;
  }
  const words = plainText(scene.beats[0]?.text ?? "").replace(/\s+/g, " ");
  const snippet = words
    ? words.length > 34
      ? `${words.slice(0, 33).trimEnd()}…`
      : words
    : "photo only";
  return `Scene ${number}: ${snippet}`;
}

/**
 * Share as video (DESIGN-SYSTEM.md → Share as video): which video
 * (Original, Instagram Story, Instagram Reel), the story playing as it,
 * which part to show (from the title page or a page, to a page) and how
 * long that runs, then Make video, made on this device, and Share (the
 * phone's share sheet: Instagram, or Save Video) or Download.
 */
export function ReelMaker({ story }: { story: Story }) {
  const probes = useRef<Partial<Record<ReelFormat, HTMLDivElement | null>>>({});
  const [format, setFormat] = useState<ReelFormat>("reel");
  const [layouts, setLayouts] = useState<Layouts | null>(null);
  const layout = layouts?.[format] ?? null;
  const [supported, setSupported] = useState<boolean | null>(null);
  const [chosen, setChosen] = useState<ReelRange | null>(null);
  const [making, setMaking] = useState<Making>({ state: "idle" });
  const stop = useRef<AbortController | null>(null);

  // Lay the text out for each video (fonts first), and see whether this
  // browser can make video at all.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const measured: Partial<Layouts> = {};
      for (const f of ALL_FORMATS) {
        const root = probes.current[f];
        if (!root) return;
        measured[f] = await measureLayout(root, FORMATS[f]);
      }
      if (!cancelled) setLayouts(measured as Layouts);
    })();
    void canMakeReels().then((ok) => {
      if (!cancelled) setSupported(ok);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const pages = useMemo(() => reelPages(story), [story]);

  // The first range offered: the whole story, title page to end page, or
  // as much of it as fits in the longest video made here.
  const offered = useMemo<ReelRange | null>(() => {
    if (!layout) return null;
    const whole = wholeStory(story);
    let pick: ReelRange = { ...whole, to: pages[0] };
    for (const to of pages) {
      const candidate: ReelRange = { ...whole, to };
      try {
        if (directorFor(story, candidate, layout).duration > REEL.maxMs) {
          break;
        }
      } catch {
        break;
      }
      pick = candidate;
    }
    return pick;
  }, [layout, story, pages]);
  const range = chosen ?? offered;

  const director = useMemo<Director | null>(() => {
    if (!layout || !range) return null;
    try {
      return directorFor(story, range, layout);
    } catch {
      return null;
    }
  }, [layout, range, story]);

  const tooLong = !!director && director.duration > REEL.maxMs;

  // A finished video is for the version and range it was made with.
  const startOver = () => {
    stop.current?.abort();
    if (making.state === "ready") URL.revokeObjectURL(making.url);
    setMaking({ state: "idle" });
  };
  const choose = (next: ReelRange) => {
    startOver();
    setChosen(next);
  };
  const changeFormat = (next: ReelFormat) => {
    if (making.state !== "idle") startOver();
    setFormat(next);
  };

  useEffect(
    () => () => {
      stop.current?.abort();
    },
    []
  );
  useEffect(() => {
    if (making.state !== "ready") return;
    const url = making.url;
    return () => URL.revokeObjectURL(url);
  }, [making]);

  const make = async () => {
    if (!director) return;
    const controller = new AbortController();
    stop.current = controller;
    setMaking({ state: "making", done: 0 });
    try {
      const blob = await makeReel({
        director,
        photos: new ReelPhotos(story.media),
        signal: controller.signal,
        onProgress: (done) => {
          if (!controller.signal.aborted) {
            setMaking({ state: "making", done });
          }
        },
      });
      if (controller.signal.aborted) return;
      const name =
        format === "original"
          ? story.slug
          : `${story.slug}-${format === "story" ? "story" : "reel"}`;
      const file = new File([blob], `${name}.mp4`, {
        type: "video/mp4",
      });
      setMaking({ state: "ready", file, url: URL.createObjectURL(file) });
    } catch (error) {
      if (controller.signal.aborted) {
        setMaking({ state: "idle" });
        return;
      }
      setMaking({
        state: "error",
        message:
          error instanceof Error && /memory/i.test(error.message)
            ? "Your phone ran out of room for it. Try a shorter stretch."
            : "The video couldn't be made. Try again.",
      });
    }
  };

  const canShareFile =
    making.state === "ready" &&
    typeof navigator !== "undefined" &&
    !!navigator.canShare?.({ files: [making.file] });

  const share = () => {
    if (making.state !== "ready") return;
    // The share sheet: Instagram, Save Video…
    navigator.share({ files: [making.file] }).catch(() => {
      // Closed without sharing: nothing to say.
    });
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <ColorBars />
      {ALL_FORMATS.map((f) => (
        <ReelLayoutProbe
          key={f}
          ref={(el) => {
            probes.current[f] = el;
          }}
          story={story}
          format={FORMATS[f]}
        />
      ))}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 pt-6 pb-16 md:px-6 md:pt-10">
        <header className="flex flex-col gap-3">
          <Link
            href="/stories"
            className="-ml-1 flex w-fit items-center gap-1 type-ui-small text-ink-muted hover:text-ink"
          >
            <ChevronLeftIcon />
            Your stories
          </Link>
          <div className="flex flex-col gap-1">
            <h1 className="type-display-page">Share as video</h1>
            <p className="type-label text-ink-muted">
              {story.title.toUpperCase()}
            </p>
          </div>
        </header>

        <div className="flex flex-col gap-8 md:flex-row md:items-start md:gap-10">
          <ReelPreview
            story={story}
            format={format}
            director={director}
            paused={making.state === "making"}
          />

          <section className="flex w-full max-w-md flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Segmented<ReelFormat>
                label="Video"
                options={FORMAT_OPTIONS}
                value={format}
                onChange={changeFormat}
              />
              <p className="type-ui-small text-ink-muted">
                {FORMAT_ABOUT[format]}
                {format !== "original" && " Add a song in Instagram."}
              </p>
            </div>

            {range && layout && (
              <div className="flex flex-col gap-4">
                <Check
                  label="Title page"
                  checked={range.cover}
                  disabled={making.state === "making"}
                  onChange={(cover) => choose({ ...range, cover })}
                />
                <div className="flex flex-col gap-4">
                  <label className="flex flex-col gap-1.5 type-label text-ink-muted">
                    From
                    <select
                      className={inputClasses}
                      value={range.from}
                      disabled={making.state === "making"}
                      onChange={(e) => {
                        const from = Number(e.target.value);
                        choose({
                          ...range,
                          from,
                          to: Math.max(from, range.to),
                        });
                      }}
                    >
                      {pages.map((i) => (
                        <option key={i} value={i}>
                          {pageLabel(story, i)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5 type-label text-ink-muted">
                    To
                    <select
                      className={inputClasses}
                      value={range.to}
                      disabled={making.state === "making"}
                      onChange={(e) =>
                        choose({ ...range, to: Number(e.target.value) })
                      }
                    >
                      {pages
                        .filter((i) => i >= range.from)
                        .map((i) => (
                          <option key={i} value={i}>
                            {pageLabel(story, i)}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
                <Check
                  label="End page"
                  checked={range.end}
                  disabled={making.state === "making"}
                  onChange={(end) => choose({ ...range, end })}
                />
                {director && (
                  <div className="flex flex-col gap-1">
                    <p className="type-label text-ink">
                      LENGTH {formatLength(director.duration)}
                    </p>
                    {tooLong && (
                      <p className="type-ui-small text-ink">
                        Videos here are up to 3 minutes. Choose a shorter
                        stretch.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {supported === false ? (
              <p role="alert" className="type-ui-body text-ink">
                This browser can&apos;t make videos. Try Safari or Chrome on
                your phone, updated to the latest version.
              </p>
            ) : making.state === "making" ? (
              <div className="flex flex-col gap-3">
                <p
                  role="status"
                  className="flex items-center gap-3 type-ui-body text-ink"
                >
                  <TuningMark />
                  Making your video… {Math.round(making.done * 100)}%
                </p>
                <Button
                  variant="secondary"
                  onClick={() => stop.current?.abort()}
                >
                  Stop
                </Button>
              </div>
            ) : making.state === "ready" ? (
              <div className="flex flex-col gap-3">
                {canShareFile ? (
                  <>
                    <Button onClick={share}>
                      {format === "original" ? "Save video" : "Share"}
                    </Button>
                    <p className="type-ui-small text-ink-muted">
                      {format === "original"
                        ? "Choose Save Video to keep it in your photos."
                        : format === "story"
                          ? "Choose Instagram, then Story. Or Save Video to keep it."
                          : "Choose Instagram, then Reel. Or Save Video to keep it."}
                    </p>
                  </>
                ) : (
                  <a
                    href={making.url}
                    download={making.file.name}
                    className={`${buttonClasses("primary", "tool")} w-full`}
                  >
                    Download
                  </a>
                )}
                {canShareFile && (
                  <a
                    href={making.url}
                    download={making.file.name}
                    className="w-fit type-ui-small text-ink-muted underline underline-offset-4 hover:text-ink"
                  >
                    Download instead
                  </a>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <Button
                  onClick={() => void make()}
                  disabled={!director || tooLong || supported !== true}
                >
                  {layout ? "Make video" : "Getting your story ready…"}
                </Button>
                {making.state === "error" && (
                  <p role="alert" className="type-ui-small text-ink">
                    {making.message}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

/** A setting that's on or off: a box in the accent colour, its words
 * beside it. */
function Check({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex w-fit cursor-pointer items-center gap-3 type-ui-body text-ink has-disabled:cursor-default has-disabled:text-ink-faint">
      <input
        type="checkbox"
        className="size-5 cursor-pointer accent-accent disabled:cursor-default"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

/**
 * The reel playing, as it will look, over and over: drawn live from the
 * same frames the video is made from (smaller, for the screen).
 */
function ReelPreview({
  story,
  format,
  director,
  paused,
}: {
  story: Story;
  format: ReelFormat;
  director: Director | null;
  paused: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const photos = useMemo(() => new ReelPhotos(story.media), [story.media]);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !director || paused) return;
    const width = el.clientWidth || 280;
    const scale = Math.min(
      REEL.scale,
      (width / REEL.width) * (window.devicePixelRatio || 1)
    );
    const painter = new Painter(el, photos, scale);
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const t = (now - start) % director.duration;
      const needed = director.photosAt(t);
      void photos.ready(needed);
      photos.keepOnly(needed);
      painter.paint(director.frameAt(t));
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [director, photos, paused]);

  return (
    <div className="mx-auto w-[min(100%,calc(58dvh*9/16))] shrink-0 md:mx-0 md:w-80">
      <div className="relative overflow-hidden rounded-md border border-border bg-bg-sunken shadow-float">
        <canvas
          ref={canvas}
          aria-label={`A preview of the video of ${story.title}`}
          role="img"
          className="block aspect-[9/16] w-full"
        />
        {format !== "original" && <InstagramChrome format={format} />}
      </div>
      {format === "story" && <StoryReplyBar />}
      {format !== "original" && (
        <p className="mt-2 text-center type-ui-small text-ink-faint">
          Instagram&apos;s buttons are only in the preview.
        </p>
      )}
    </div>
  );
}
