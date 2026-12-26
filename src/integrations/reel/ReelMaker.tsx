"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  InstagramIcon,
} from "@/components/ui/icons";
import { Segmented, type SegmentedOption } from "@/components/ui/Segmented";
import { TuningMark } from "@/components/ui/TuningMark";
import { focalPosition } from "@/lib/story/focal";
import { getMedia, isLocalPhoto, mediaUrl } from "@/lib/story/media";
import { type Media, type Story } from "@/lib/story/types";
import { canMakeReels, makeReel } from "./encode";
import { Painter } from "./frame";
import { FORMATS, REEL, REEL_CROP, type ReelFormat } from "./geometry";
import {
  InstagramChrome,
  REEL_SCREEN_W,
  StoryReplyBar,
} from "./InstagramChrome";
import { measureLayout, type ReelLayout, ReelLayoutProbe } from "./layout";
import { fitWords, pageLabel, pageName } from "./names";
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
  { value: "story", label: "Story", icon: <InstagramIcon /> },
  { value: "reel", label: "Reel", icon: <InstagramIcon /> },
  { value: "original", label: "Original" },
];

const ALL_FORMATS = FORMAT_OPTIONS.map((o) => o.value);

/** The two made for Instagram (the pitch page's). */
export const INSTAGRAM_FORMATS: ReelFormat[] = ["story", "reel"];

type Layouts = Partial<Record<ReelFormat, ReelLayout>>;

/** Share as video, the page (DESIGN-SYSTEM.md → Share as video): the way
 * back and the story's title over `ReelStudio`. */
export function ReelMaker({ story }: { story: Story }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <ColorBars />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 pt-6 pb-16 md:px-6 md:pt-10">
        <header className="flex items-start gap-1">
          <Link
            href="/stories"
            aria-label="Back to your stories"
            className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-md text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ChevronLeftIcon />
          </Link>
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="type-display-page">Share as video</h1>
            <p className="truncate type-label text-ink-muted">
              {story.title.toUpperCase()}
            </p>
          </div>
        </header>
        <ReelStudio story={story} />
      </main>
    </div>
  );
}

/**
 * The video itself (DESIGN-SYSTEM.md → Share as video): which video
 * (Instagram Story, Instagram Reel, Original), the story playing as it,
 * which part to show (from the title page or a page, to a page) and how
 * long that runs, then Make video, made on this device, and Share (the
 * phone's share sheet: Instagram, or Save Video) or Download.
 */
export function ReelStudio({
  story,
  formats = ALL_FORMATS,
  pickContent = true,
  resting = false,
  showEnd = false,
}: {
  story: Story;
  /** The versions offered, the first one chosen (a constant list). */
  formats?: ReelFormat[];
  /** Offer which part to show. Without it, the video is the first range
   * offered (the pitch page, where there's one thing to do). */
  pickContent?: boolean;
  /** Out of sight for now: the preview stops playing. A video being made
   * carries on. */
  resting?: boolean;
  /** Beside the preview, a still of the video's last page (the pitch page:
   * where the writing lives, as it will be on Instagram). */
  showEnd?: boolean;
}) {
  const probes = useRef<Partial<Record<ReelFormat, HTMLDivElement | null>>>({});
  const [format, setFormat] = useState<ReelFormat>(formats[0]);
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
      const measured: Layouts = {};
      for (const f of formats) {
        const root = probes.current[f];
        if (!root) return;
        measured[f] = await measureLayout(root, FORMATS[f]);
      }
      if (!cancelled) setLayouts(measured);
    })();
    void canMakeReels().then((ok) => {
      if (!cancelled) setSupported(ok);
    });
    return () => {
      cancelled = true;
    };
  }, [formats]);

  const pages = useMemo(() => reelPages(story), [story]);
  const coverPhoto = story.coverMediaId
    ? getMedia(story, story.coverMediaId)
    : photoOf(story, pages[0]);

  // The first range offered: the whole story, title page to end page, or
  // as much of it as fits in the longest video made here. A video only
  // grows with its last page, so a binary search finds it in a few runs
  // (a Scroll director simulates the whole read).
  const offered = useMemo<ReelRange | null>(() => {
    if (!layout) return null;
    const whole = wholeStory(story);
    const fits = (to: number) => {
      try {
        return (
          directorFor(story, { ...whole, to }, layout).duration <= REEL.maxMs
        );
      } catch {
        return false;
      }
    };
    let lo = 0;
    let hi = pages.length - 1;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (fits(pages[mid])) lo = mid;
      else hi = mid - 1;
    }
    return { ...whole, to: pages[lo] };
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
      // Stopped as it finished: back to Make video, not stuck at 100%.
      if (controller.signal.aborted) {
        setMaking({ state: "idle" });
        return;
      }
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
    <>
      {formats.map((f) => (
        <ReelLayoutProbe
          key={f}
          ref={(el) => {
            probes.current[f] = el;
          }}
          story={story}
          format={FORMATS[f]}
        />
      ))}
      <div className="flex flex-col gap-8 md:flex-row md:items-start md:gap-10">
        {showEnd ? (
          // Two screens side by side, halves of a phone's column.
          <div className="flex shrink-0 items-start justify-center gap-3 md:justify-start md:gap-4">
            <ReelPreview
              story={story}
              format={format}
              director={director}
              paused={resting || making.state === "making"}
              paired
            />
            <figure className={`${PAIRED_WIDTH} flex flex-col gap-2`}>
              <ReelPreview
                story={story}
                format={format}
                director={director}
                paused={false}
                paired
                still
              />
              <figcaption className="type-label text-ink-faint">
                THE LAST PAGE
              </figcaption>
            </figure>
          </div>
        ) : (
          <ReelPreview
            story={story}
            format={format}
            director={director}
            paused={resting || making.state === "making"}
          />
        )}

        <section className="flex w-full max-w-md flex-col gap-5">
          <Segmented<ReelFormat>
            label="Format"
            options={FORMAT_OPTIONS.filter((o) => formats.includes(o.value))}
            value={format}
            onChange={changeFormat}
          />

          {pickContent && range && layout && (
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between">
                <h2 className="type-label text-ink-muted">Content</h2>
                {director && (
                  <p className="type-label text-ink">
                    <span className="sr-only">Length </span>
                    {formatLength(director.duration)}
                  </p>
                )}
              </div>
              {/* min-w-0: a fieldset is otherwise at least as wide as its
                    widest line, so a long scene name, never cut, would
                    widen the page past a phone's screen. */}
              <fieldset
                disabled={making.state === "making"}
                className="flex min-w-0 flex-col gap-1 disabled:opacity-60"
              >
                <legend className="sr-only">What the video shows</legend>
                <PageSwitch
                  label="Title page"
                  photo={coverPhoto}
                  on={range.cover}
                  onChange={(cover) => choose({ ...range, cover })}
                />
                <PagePick
                  label="From"
                  story={story}
                  pages={pages}
                  value={range.from}
                  onChange={(from) =>
                    choose({ ...range, from, to: Math.max(from, range.to) })
                  }
                />
                <PagePick
                  label="To"
                  story={story}
                  pages={pages.filter((i) => i >= range.from)}
                  value={range.to}
                  onChange={(to) => choose({ ...range, to })}
                />
                <PageSwitch
                  label="Read with Antenna"
                  photo={photoOf(story, range.to)}
                  on={range.end}
                  onChange={(end) => choose({ ...range, end })}
                />
              </fieldset>
              {tooLong && (
                <p className="type-ui-small text-ink">
                  Videos here are up to 3 minutes. Choose a shorter stretch.
                </p>
              )}
            </div>
          )}

          {supported === false ? (
            <p role="alert" className="type-ui-body text-ink">
              This browser can&apos;t make videos. Try Safari or Chrome on your
              phone, updated to the latest version.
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
              <Button variant="secondary" onClick={() => stop.current?.abort()}>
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
    </>
  );
}

const SWITCH_OPTIONS: SegmentedOption<"on" | "off">[] = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];

/** A page's photo, as a thumbnail shows it. */
function photoOf(story: Story, index: number): Media | null {
  const scene = story.scenes[index];
  return scene ? getMedia(story, scene.mediaId) : null;
}

/** A page in miniature, as the script's rows show one (`SceneRow`). */
function Thumb({ photo, dim }: { photo: Media | null; dim?: boolean }) {
  const src = photo ? mediaUrl(photo.storagePath) : null;
  return (
    <span className="relative h-10 w-14 shrink-0 overflow-hidden rounded-sm bg-bg-sunken">
      {src && photo && (
        <Image
          src={src}
          alt=""
          fill
          sizes="56px"
          unoptimized={isLocalPhoto(src)}
          className={`object-cover transition-opacity ${dim ? "opacity-30" : ""}`}
          style={{ objectPosition: focalPosition(photo.focal) }}
        />
      )}
    </span>
  );
}

/** The title page or the end page, in the video or not: a row like the
 * script's, its photo dimmed when it's out, On · Off on the right. */
function PageSwitch({
  label,
  photo,
  on,
  onChange,
}: {
  label: string;
  photo: Media | null;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <div className="flex min-h-[50px] items-center gap-2.5 rounded-sm bg-surface p-[5px] pr-3">
      <Thumb photo={photo} dim={!on} />
      <span
        className={`min-w-0 flex-1 truncate type-label ${on ? "text-ink" : "text-ink-muted"}`}
      >
        {label}
      </span>
      <Segmented<"on" | "off">
        label={label}
        quiet
        options={SWITCH_OPTIONS}
        value={on ? "on" : "off"}
        onChange={(v) => onChange(v === "on")}
      />
    </div>
  );
}

/** The page's name in its row, cut after the last whole word that
 * fits the row's width. */
function FittedName({ story, index }: { story: Story; index: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [room, setRoom] = useState<{ width: number; font: string } | null>(
    null
  );
  const { prefix, text } = pageName(story, index);
  const full = `${prefix}: ${text}`;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setRoom({
        width: entry.contentRect.width,
        font: getComputedStyle(el).font,
      })
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shown = useMemo(() => {
    if (!room || room.width === 0) return full;
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return full;
    ctx.font = room.font;
    const head = `${prefix}: `;
    return (
      head +
      fitWords(text, (s) => ctx.measureText(head + s).width <= room.width)
    );
  }, [room, full, prefix, text]);

  return (
    <span ref={ref} className="truncate type-ui-body text-ink" title={full}>
      {shown}
    </span>
  );
}

/** Where the scenes start or stop: the page's photo and name, the
 * phone's own picker under the whole row. */
function PagePick({
  label,
  story,
  pages,
  value,
  onChange,
}: {
  label: string;
  story: Story;
  pages: number[];
  value: number;
  onChange: (page: number) => void;
}) {
  return (
    <label className="relative flex min-h-[50px] min-w-0 cursor-pointer items-center gap-2.5 overflow-hidden rounded-sm bg-surface p-[5px] pr-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent has-disabled:cursor-default">
      <Thumb photo={photoOf(story, value)} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="type-label text-ink-muted">{label}</span>
        <FittedName story={story} index={value} />
      </span>
      <span className="text-ink-muted">
        <ChevronDownIcon />
      </span>
      {/* The row's exact size (Safari would size it to its longest
          option, widening the page) and 16px type (smaller, iOS zooms the
          page in when it's tapped, and stays zoomed). */}
      <select
        aria-label={label}
        className="absolute inset-0 size-full max-w-full cursor-pointer appearance-none text-[16px] opacity-0 disabled:cursor-default"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {pages.map((i) => (
          <option key={i} value={i}>
            {pageLabel(story, i)}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * The reel playing, as it will look, over and over: drawn live from the
 * same frames the video is made from (smaller, for the screen).
 */
/** The preview's width: as tall as fits, a 9:16 screen. */
const PREVIEW_WIDTH =
  "mx-auto w-[min(100%,calc(58dvh*9/16))] shrink-0 md:mx-0 md:w-[clamp(200px,calc((100dvh-300px)*9/16),320px)]";
/** Beside another screen: each half the column on phones (less the gap). */
const PAIRED_WIDTH =
  "w-[min(calc(50%-6px),calc(58dvh*9/16))] shrink-0 md:w-[clamp(200px,calc((100dvh-300px)*9/16),280px)]";

function ReelPreview({
  story,
  format,
  director,
  paused,
  paired = false,
  still = false,
}: {
  story: Story;
  format: ReelFormat;
  director: Director | null;
  paused: boolean;
  /** Beside another screen (`ReelStudio`'s `beside`): half as wide on
   * phones. */
  paired?: boolean;
  /** Its last frame only, held (`ReelStudio`'s `showEnd`). */
  still?: boolean;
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
    if (still) {
      // The last frame, once its photo is in.
      const t = director.duration - 1;
      let gone = false;
      void photos.ready(director.photosAt(t)).then(() => {
        if (!gone) painter.paint(director.frameAt(t));
      });
      return () => {
        gone = true;
      };
    }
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
  }, [director, photos, paused, still]);

  return (
    <div className={paired ? PAIRED_WIDTH : PREVIEW_WIDTH}>
      {/* A Reel as a tall phone shows it: the video's sides cut off
          (`REEL_CROP`), the frame as tall and a little narrower. */}
      <div
        className="relative mx-auto overflow-hidden rounded-md border border-border bg-bg-sunken shadow-float"
        style={
          format === "reel"
            ? { width: `${(REEL_SCREEN_W / REEL.width) * 100}%` }
            : undefined
        }
      >
        <canvas
          ref={canvas}
          aria-label={
            still
              ? `The last page of the video of ${story.title}`
              : `A preview of the video of ${story.title}`
          }
          role="img"
          className="block aspect-[9/16] w-full"
          style={
            format === "reel"
              ? {
                  width: `${(REEL.width / REEL_SCREEN_W) * 100}%`,
                  maxWidth: "none",
                  marginLeft: `${(-REEL_CROP / REEL_SCREEN_W) * 100}%`,
                }
              : undefined
          }
        />
        {format !== "original" && <InstagramChrome format={format} />}
      </div>
      {format === "story" && <StoryReplyBar />}
    </div>
  );
}
