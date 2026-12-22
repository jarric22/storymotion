"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Scrim } from "@/components/scene/Scrim";
import { ColorBars } from "@/components/ui/ColorBars";
import { MusicIcon } from "@/components/ui/icons";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import type { FeaturedScene, FeaturedStory } from "@/lib/story/featured";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import { textBlockClasses, textFrameClasses } from "@/lib/story/text-layout";
import { SONG_BAR_ROOM, SongBar } from "./StoryScreen";
import { TvStatic } from "./TvStatic";

/** The phone's screen, laid out at a real phone's size, then scaled. */
const SCREEN = { w: 390, h: 844 };
/** Photos on the contact sheet. */
const SHEET = 6;
/** Scenes the script shows becoming scenes. */
const SCRIPT = 3;
/** The channel change between steps, as on the hero's phone. */
const STATIC_MS = 150;
const BARS_MS = 50;

/**
 * Where the reader is in the section, which the pinned phone follows: the
 * photos (Shot in photos), each of the script's scenes (Told in scenes),
 * then the song (Scored with a song).
 */
type Step =
  { kind: "photos" } | { kind: "scene"; at: number } | { kind: "song" };

function stepKey(step: Step) {
  return step.kind === "scene" ? `scene-${step.at}` : step.kind;
}

function stepFrom(key: string | undefined): Step | null {
  if (key === "photos" || key === "song") return { kind: key };
  if (key?.startsWith("scene-"))
    return { kind: "scene", at: Number(key.slice(6)) };
  return null;
}

/** A beat's opening sentence, for a line short enough to read at a glance. */
function firstSentence(text: string) {
  const match = text.match(/^.+?[.!?](?=\s|$)/);
  return (match ? match[0] : text).trim();
}

/**
 * "Some stories were made to move." (DESIGN-SYSTEM.md → Landing → Made to
 * move): the landing page's third part, from the phone story's own photos
 * and words. Its line, then three panels scrolling past a pinned phone
 * that follows them, changing channel (static, then the bars) at each
 * step: Shot in photos (a contact sheet of its photos; the phone shows the
 * first), Told in scenes (its paragraphs, each taking its photo as it
 * comes to the middle; the phone plays that scene), Scored with a song
 * (the song, playing; the phone shows its song bar). On phones, no pinned
 * phone: the panels stack, each with its own picture.
 */
export function MadeToMove({ story }: { story: FeaturedStory | null }) {
  const scenes = story?.scenes ?? [];
  const reduced = usePrefersReducedMotion();
  const section = useRef<HTMLElement | null>(null);
  /** The step the phone shows (after its channel change). */
  const [step, setStep] = useState<Step>({ kind: "photos" });
  /** The channel change showing on the phone. */
  const [cut, setCut] = useState<"static" | "bars" | null>(null);

  // Whichever step (`data-step`) is in the middle of the window leads; the
  // phone changes channel to it: static, then the new step under the bars.
  useEffect(() => {
    const root = section.current;
    if (!root) return;
    let current = "photos";
    let timers: ReturnType<typeof setTimeout>[] = [];
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const key = (entry.target as HTMLElement).dataset.step;
          const next = stepFrom(key);
          if (!entry.isIntersecting || !next || key === current) continue;
          current = key!;
          timers.forEach(clearTimeout);
          if (reduced) {
            setStep(next);
            continue;
          }
          setCut("static");
          timers = [
            setTimeout(() => {
              setCut("bars");
              setStep(next);
            }, STATIC_MS),
            setTimeout(() => setCut(null), STATIC_MS + BARS_MS),
          ];
        }
      },
      { rootMargin: "-48% 0px -48% 0px" }
    );
    root.querySelectorAll("[data-step]").forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [reduced]);

  if (!scenes.length) return null;
  const sheet = scenes.slice(0, SHEET);
  const script = scenes.slice(0, SCRIPT);

  return (
    <section ref={section} aria-labelledby="made-to-move" className="relative">
      {/* The line, a screen of its own. */}
      <div className="flex min-h-svh items-center">
        <div className="scrolly-through mx-auto w-full max-w-[1200px] px-6 md:px-8">
          <h2
            id="made-to-move"
            className="max-w-[14ch] type-display-cover text-ink md:type-display-cover-wide xl:type-display-hero-wide"
          >
            Some stories were made to <em>move.</em>
          </h2>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-[1200px] grid-cols-1 px-6 md:grid-cols-2 md:gap-x-16 md:px-8">
        <div className="flex flex-col">
          <Panel
            number="01"
            title="Shot in photos."
            body="Your camera roll is the footage. Every photo is a shot, waiting for its words."
            step="photos"
          >
            <ContactSheet scenes={sheet} picked={step.kind === "photos"} />
          </Panel>

          <Panel
            number="02"
            title="Told in scenes."
            body="Your words, where they belong. Each photo starts a scene, and its lines play over it."
          >
            <ol className="flex flex-col gap-3">
              {script.map((s, i) => {
                const on =
                  (step.kind === "scene" && step.at >= i) ||
                  step.kind === "song";
                return (
                  <li
                    key={`${s.storagePath}-${i}`}
                    data-step={`scene-${i}`}
                    className="flex items-start gap-3 rounded-md bg-surface p-3"
                  >
                    <span className="relative aspect-[3/4] w-14 shrink-0 overflow-hidden rounded-sm border border-dashed border-border-strong">
                      <Image
                        src={mediaUrl(s.storagePath)}
                        alt=""
                        fill
                        sizes="56px"
                        className="object-cover transition-[opacity,scale] duration-500 ease-out motion-reduce:transition-none"
                        style={{
                          objectPosition: focalPosition({
                            x: s.focalX,
                            y: s.focalY,
                          }),
                          opacity: on ? 1 : 0,
                          scale: on ? "1" : "1.15",
                        }}
                      />
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`type-label-small transition-colors duration-500 ${on ? "text-accent" : "text-ink-faint"}`}
                      >
                        SC {String(i + 1).padStart(2, "0")}
                      </p>
                      <p className="mt-1 line-clamp-3 type-script-beat text-ink-soft">
                        {s.lines[0]}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Panel>

          <Panel
            number="03"
            title="Scored with a song."
            body="Pick its song from Spotify or Apple Music. Readers put it on and read along."
            step="song"
          >
            <SongCard story={story} />
          </Panel>
        </div>

        {/* The pinned phone (from md), following the steps. */}
        <div className="hidden md:block">
          <div className="sticky top-0 flex h-svh items-center justify-center">
            <PinnedPhone story={story} step={step} cut={cut} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** One idea, a screen tall: its number, title and words, then its picture. */
function Panel({
  number,
  title,
  body,
  step,
  children,
}: {
  number: string;
  title: string;
  body: string;
  /** The step the phone follows while this panel is in the middle. */
  step?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      data-step={step}
      className="scrolly-through flex min-h-svh flex-col justify-center gap-8 py-20"
    >
      <div>
        <p className="type-label text-ink-faint">{number}</p>
        <h3 className="mt-3 type-display-cover text-ink lg:type-display-cover-wide">
          {title}
        </h3>
        <p className="mt-4 max-w-[440px] type-essay text-ink-soft">{body}</p>
      </div>
      <div className="max-w-[520px]">{children}</div>
    </div>
  );
}

/** The story's photos as a contact sheet: film frames, numbered, the first
 * picked (outlined in `accent`) while the phone shows it. */
function ContactSheet({
  scenes,
  picked,
}: {
  scenes: FeaturedScene[];
  picked: boolean;
}) {
  return (
    <div className="grid grid-cols-3 gap-2 rounded-md bg-bg-sunken p-3">
      {scenes.map((s, i) => (
        <figure key={`${s.storagePath}-${i}`} className="flex flex-col gap-1">
          <span
            className={`relative aspect-[4/3] overflow-hidden rounded-sm outline-2 outline-offset-2 transition-[outline-color] duration-500 ${picked && i === 0 ? "outline-accent" : "outline-transparent"}`}
          >
            <Image
              src={mediaUrl(s.storagePath)}
              alt=""
              fill
              sizes="(min-width: 768px) 170px, 30vw"
              className="object-cover"
              style={{
                objectPosition: focalPosition({ x: s.focalX, y: s.focalY }),
              }}
            />
          </span>
          <figcaption className="type-label-small text-ink-faint">
            {String(i + 1).padStart(2, "0")}
            {picked && i === 0 && <span className="text-accent"> · SC 01</span>}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** The story's song, playing: its cover art, title and artist, and an
 * equalizer bouncing. A story with no song yet: where it would go. */
function SongCard({ story }: { story: FeaturedStory | null }) {
  const song = story?.song;
  return (
    <div className="flex items-center gap-4 rounded-md bg-surface p-4">
      {song?.artworkPath ? (
        <Image
          src={mediaUrl(song.artworkPath)}
          alt=""
          width={96}
          height={96}
          sizes="96px"
          className="size-24 shrink-0 rounded-sm shadow-float"
        />
      ) : (
        <span className="flex size-24 shrink-0 items-center justify-center rounded-sm bg-bg-sunken text-accent [&_svg]:size-8">
          <MusicIcon />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="type-label-small text-ink-faint">Now playing</p>
        <p className="mt-1 truncate type-ui-heading text-ink">
          {song?.title ?? "Your song"}
        </p>
        <p className="truncate type-ui-body text-ink-soft">
          {song?.artist ?? "From Spotify or Apple Music"}
        </p>
      </div>
      <span aria-hidden className="flex h-8 shrink-0 items-end gap-1">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="song-eq h-full w-1.5 rounded-full bg-accent"
            style={{ animationDelay: `${-i * 0.23}s` }}
          />
        ))}
      </span>
    </div>
  );
}

/** The phone beside the panels: a real phone screen, scaled to its frame,
 * showing the step: the first photo; a scene with its line; or that scene
 * with the song bar. Each change, a channel change (static, then bars). */
function PinnedPhone({
  story,
  step,
  cut,
}: {
  story: FeaturedStory | null;
  step: Step;
  cut: "static" | "bars" | null;
}) {
  const reduced = usePrefersReducedMotion();
  const frame = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const observer = new ResizeObserver(() =>
      setScale(el.clientWidth / SCREEN.w)
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shown = stepKey(step);

  const scenes = story?.scenes ?? [];
  const font = BEAT_FONTS[story?.beatFont ?? "newsreader"];
  /** The scene on screen: the first for the photos; the step's; the
   * script's last for the song. */
  const at = shown.startsWith("scene-")
    ? Number(shown.slice(6))
    : shown === "song"
      ? Math.min(SCRIPT, scenes.length) - 1
      : 0;
  const withWords = shown !== "photos";
  const withSong = shown === "song" && !!story?.song;

  return (
    <div className="relative shrink-0">
      <div
        aria-hidden
        className="absolute -inset-20 bg-bar-blue opacity-15 [mask-image:radial-gradient(closest-side,black_35%,transparent)]"
      />
      <div
        ref={frame}
        aria-hidden
        className="relative aspect-[390/844] h-[clamp(420px,calc(100svh-200px),640px)] overflow-hidden rounded-[9.9%/4.6%] bg-bg-sunken shadow-stage ring-6 ring-control outline-1 outline-offset-6 outline-border-strong"
      >
        <div
          data-screen="phone"
          className={`${font.variable} absolute top-0 left-0 origin-top-left overflow-hidden`}
          style={{
            width: SCREEN.w,
            height: SCREEN.h,
            transform: `scale(${scale ?? 0})`,
            visibility: scale === null ? "hidden" : undefined,
          }}
        >
          {scenes.slice(0, SCRIPT).map((s, i) => {
            const on = i === at;
            const focus = focalPosition({ x: s.focalX, y: s.focalY });
            const line = firstSentence(s.lines[0] ?? "");
            return (
              <div
                key={`${s.storagePath}-${i}`}
                className="absolute inset-0 overflow-hidden"
                style={{ opacity: on ? 1 : 0 }}
              >
                <Image
                  src={mediaUrl(s.storagePath)}
                  alt=""
                  fill
                  sizes={`${SCREEN.w}px`}
                  className="object-cover"
                  style={{
                    objectPosition: focus,
                    transformOrigin: focus,
                    transform: on && !reduced ? "scale(1.08)" : "scale(1)",
                    transition: on && !reduced ? "transform 8s linear" : "none",
                  }}
                />
                {withWords && (
                  <>
                    <Scrim
                      strength={s.scrim}
                      position={s.position}
                      screen="phone"
                    />
                    <div
                      className={textFrameClasses(s.position)}
                      // Clear of the song bar, when it shows.
                      style={withSong ? { top: SONG_BAR_ROOM } : undefined}
                    >
                      <p
                        className={`${textBlockClasses(s.position)} ${font.className} ${font.wideClassName} text-ink text-shadow-beat`}
                        style={{
                          opacity: on ? 1 : 0,
                          transform: on
                            ? "none"
                            : `translateY(${MOTION.beatRisePx}px)`,
                          transition: `opacity ${MOTION.beatInMs}ms ${MOTION.ease.out} 200ms, transform ${MOTION.beatInMs}ms ${MOTION.ease.out} 200ms`,
                        }}
                      >
                        {line}
                      </p>
                    </div>
                  </>
                )}
              </div>
            );
          })}

          {/* Progress bars once it's a story: a bar a scene. */}
          {withWords && (
            <div className="absolute top-5 right-4 left-4 flex gap-1">
              {scenes.slice(0, SCRIPT).map((s, i) => (
                <span
                  key={`${s.storagePath}-bar-${i}`}
                  className={`h-[3px] flex-1 rounded-full transition-colors duration-500 ${i <= at ? "bg-ink" : "bg-ink/30"}`}
                />
              ))}
            </div>
          )}
          {withSong && story?.song && <SongBar song={story.song} below />}

          <TvStatic on={cut === "static"} />
          {cut === "bars" && (
            <div className="absolute inset-0 flex">
              <ColorBars className="h-full!" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
