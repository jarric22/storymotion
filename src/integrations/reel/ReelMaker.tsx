"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { inputClasses } from "@/components/editor/field";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { TuningMark } from "@/components/ui/TuningMark";
import { plainText } from "@/lib/story/inline";
import { sceneKind, type Story } from "@/lib/story/types";
import { canMakeReels, makeReel } from "./encode";
import { Painter } from "./frame";
import { REEL } from "./geometry";
import {
  cleanLink,
  measureEndCards,
  measureLayout,
  type ReelLayout,
  ReelLayoutProbe,
  shownLink,
} from "./layout";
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
 * Share as Reel (DESIGN-SYSTEM.md → Share as Reel): the story playing as
 * its reel, which part to show (from the title page or a page, to a page)
 * and how long that runs, then Make reel, made on this device, and Share
 * (the phone's share sheet: Instagram, or Save Video) or Download.
 */
export function ReelMaker({
  story,
  username,
  siteUrl,
}: {
  story: Story;
  username: string;
  siteUrl: string;
}) {
  const antennaLink = shownLink(siteUrl, username, story.slug);
  const originalPost = story.sourceUrl ? cleanLink(story.sourceUrl) : null;
  const probe = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<ReelLayout | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [chosen, setChosen] = useState<ReelRange | null>(null);
  const [making, setMaking] = useState<Making>({ state: "idle" });
  const stop = useRef<AbortController | null>(null);
  /** The closing card's link, as typed (the story on Antenna to start). */
  const [linkInput, setLinkInput] = useState(antennaLink);
  /** As the card shows it, once typing pauses. */
  const [endLink, setEndLink] = useState(antennaLink);

  // Lay the text out (fonts first), and see whether this browser can
  // make video at all.
  useEffect(() => {
    let cancelled = false;
    const root = probe.current;
    if (!root) return;
    void measureLayout(root).then((measured) => {
      if (!cancelled) setLayout(measured);
    });
    void canMakeReels().then((ok) => {
      if (!cancelled) setSupported(ok);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const pages = useMemo(() => reelPages(story), [story]);

  // The first range offered: from the title page, as far as fits in
  // 90 seconds (at least the first page), or the whole story.
  const offered = useMemo<ReelRange | null>(() => {
    if (!layout) return null;
    const whole = wholeStory(story);
    let pick: ReelRange = { from: "title", to: pages[0] };
    for (const to of pages) {
      const candidate: ReelRange = { from: "title", to };
      try {
        if (directorFor(story, candidate, layout).duration > REEL.shortMs) {
          break;
        }
      } catch {
        break;
      }
      pick = candidate;
    }
    return pick.to === whole.to ? whole : pick;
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

  // A finished reel is for the range and link it was made with.
  const startOver = () => {
    stop.current?.abort();
    if (making.state === "ready") URL.revokeObjectURL(making.url);
    setMaking({ state: "idle" });
  };
  const choose = (next: ReelRange) => {
    startOver();
    setChosen(next);
  };
  const changeLink = (next: string) => {
    if (making.state !== "idle") startOver();
    setLinkInput(next);
  };

  // The closing card follows the link a moment after typing stops.
  useEffect(() => {
    const next = cleanLink(linkInput);
    if (next === endLink) return;
    const timer = setTimeout(() => setEndLink(next), 300);
    return () => clearTimeout(timer);
  }, [linkInput, endLink]);
  // Then it's laid out again (the rest of the story stays as it was).
  const measuredLink = useRef(antennaLink);
  useEffect(() => {
    const root = probe.current;
    if (!root || !layout || measuredLink.current === endLink) return;
    measuredLink.current = endLink;
    let cancelled = false;
    void measureEndCards(root).then((cards) => {
      if (!cancelled)
        setLayout((current) => current && { ...current, ...cards });
    });
    return () => {
      cancelled = true;
    };
  }, [endLink, layout]);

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
      const file = new File([blob], `${story.slug}.mp4`, {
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
            : "The reel couldn't be made. Try again.",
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

  const fromValue = range?.from === "title" ? "title" : String(range?.from);

  return (
    <div className="flex min-h-dvh flex-col">
      <ColorBars />
      <ReelLayoutProbe ref={probe} story={story} link={endLink} />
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
            <h1 className="type-display-page">Share as Reel</h1>
            <p className="type-label text-ink-muted">
              {story.title.toUpperCase()}
            </p>
          </div>
        </header>

        <div className="flex flex-col gap-8 md:flex-row md:items-start md:gap-10">
          <ReelPreview
            story={story}
            director={director}
            paused={making.state === "making"}
          />

          <section className="flex w-full max-w-md flex-col gap-5">
            <p className="type-ui-body text-ink-muted">
              Your story as a video for Instagram Reels, made on this device.
              Add a song in Instagram.
            </p>

            {range && layout && (
              <div className="flex flex-col gap-4">
                <label className="flex flex-col gap-1.5 type-label text-ink-muted">
                  From
                  <select
                    className={inputClasses}
                    value={fromValue}
                    disabled={making.state === "making"}
                    onChange={(e) => {
                      const from =
                        e.target.value === "title"
                          ? ("title" as const)
                          : Number(e.target.value);
                      const start = from === "title" ? pages[0] : from;
                      choose({ from, to: Math.max(start, range.to) });
                    }}
                  >
                    <option value="title">Title page</option>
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
                      .filter(
                        (i) => i >= (range.from === "title" ? 0 : range.from)
                      )
                      .map((i) => (
                        <option key={i} value={i}>
                          {i === pages[pages.length - 1]
                            ? `${pageLabel(story, i)} (the end)`
                            : pageLabel(story, i)}
                        </option>
                      ))}
                  </select>
                </label>
                {director && (
                  <div className="flex flex-col gap-1">
                    <p className="type-label text-ink">
                      LENGTH {formatLength(director.duration)}
                    </p>
                    {tooLong ? (
                      <p className="type-ui-small text-ink">
                        Reels here are up to 3 minutes. Choose a shorter
                        stretch.
                      </p>
                    ) : director.duration > REEL.shortMs ? (
                      <p className="type-ui-small text-ink-muted">
                        Short reels travel furthest: 90 seconds or less is best.
                      </p>
                    ) : null}
                  </div>
                )}
                <div className="flex flex-col gap-1.5">
                  <label className="flex flex-col gap-1.5 type-label text-ink-muted">
                    Link at the end
                    <input
                      className={inputClasses}
                      value={linkInput}
                      inputMode="url"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      maxLength={120}
                      placeholder="No link"
                      disabled={making.state === "making"}
                      onChange={(e) => changeLink(e.target.value)}
                    />
                  </label>
                  <p className="type-ui-small text-ink-muted">
                    Where people can read the whole story: here on Antenna, your
                    newsletter, anywhere. Leave it empty for none.
                  </p>
                  {making.state !== "making" && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {originalPost &&
                        cleanLink(linkInput) !== originalPost && (
                          <button
                            type="button"
                            onClick={() => changeLink(originalPost)}
                            className="w-fit cursor-pointer type-ui-small text-ink-muted underline underline-offset-4 hover:text-ink"
                          >
                            Use the original post
                          </button>
                        )}
                      {cleanLink(linkInput) !== antennaLink && (
                        <button
                          type="button"
                          onClick={() => changeLink(antennaLink)}
                          className="w-fit cursor-pointer type-ui-small text-ink-muted underline underline-offset-4 hover:text-ink"
                        >
                          Use the Antenna link
                        </button>
                      )}
                    </div>
                  )}
                </div>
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
                  Making your reel… {Math.round(making.done * 100)}%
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
                    <Button onClick={share}>Share</Button>
                    <p className="type-ui-small text-ink-muted">
                      Choose Instagram to post it as a reel, or Save Video to
                      keep it.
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
                  {layout ? "Make reel" : "Getting your story ready…"}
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

/**
 * The reel playing, as it will look, over and over: drawn live from the
 * same frames the video is made from (smaller, for the screen).
 */
function ReelPreview({
  story,
  director,
  paused,
}: {
  story: Story;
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
      <canvas
        ref={canvas}
        aria-label={`A preview of the reel of ${story.title}`}
        role="img"
        className="block aspect-[9/16] w-full rounded-md border border-border bg-bg-sunken shadow-float"
      />
    </div>
  );
}
