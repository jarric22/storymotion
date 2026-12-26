"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { InlineText } from "@/components/story/InlineText";
import { MusicIcon } from "@/components/ui/icons";
import { useSceneChain } from "./SceneChain";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useTyper } from "@/hooks/useTyper";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import type { FeaturedScene, FeaturedStory } from "@/lib/story/featured";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";

/** The scene holds its typed paragraph this long before typing it again. */
const HOLD_MS = 3200;
/** Photos on the contact sheet. */
const SHEET = 6;

/**
 * The landing page's third part (DESIGN-SYSTEM.md → Landing → Made to
 * move), one screen: "Some stories were made to move.", then what such
 * a story has, pictured with the
 * phone story's own photos, words and song, side by side (stacked on
 * phones): Stories with photos (a contact sheet), Told in scenes (one scene, its
 * line over its photo), Scored to music (its song, playing).
 */
export function MadeToMove({ story }: { story: FeaturedStory | null }) {
  const scenes = story?.scenes ?? [];
  if (!scenes.length) return null;
  const font = BEAT_FONTS[story?.beatFont ?? "newsreader"];

  return (
    <section
      aria-labelledby="made-to-move"
      className="flex min-h-svh items-center py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-6 md:px-8">
        {/* Its label, as How it works has. */}
        <p className="type-label text-ink-faint">What it is</p>
        <h2
          id="made-to-move"
          className="mt-4 max-w-[16ch] type-display-cover text-ink lg:type-display-cover-wide"
        >
          Some stories were made to <em>move.</em>
        </h2>
        <div className="mt-14 grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-8">
          <Element number="01" title="Stories with photos.">
            <ContactSheet scenes={scenes.slice(0, SHEET)} />
          </Element>

          <Element number="02" title="Told in scenes.">
            <SceneCard scene={scenes[0]} font={font} />
          </Element>

          <Element number="03" title="Scored to music.">
            <SongCard story={story} />
          </Element>
        </div>
      </div>
    </section>
  );
}

/** One of the three: its number and title over its picture. */
function Element({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col">
      {/* The title over its picture (the three line up side by side). */}
      <div className="mb-4">
        <p className="type-label text-ink-faint">{number}</p>
        <h3 className="mt-2 type-display-page text-ink">{title}</h3>
      </div>
      {/* The three pictures share a 4:3 frame, the column's width. */}
      <div className="relative aspect-[4/3] w-full">
        {/* Pinned to the frame, so heights inside it resolve. */}
        <div className="absolute inset-0">{children}</div>
      </div>
    </div>
  );
}

/** The story's photos as a contact sheet: six frames filling the picture,
 * three by two, numbered. */
function ContactSheet({ scenes }: { scenes: FeaturedScene[] }) {
  return (
    <div className="grid size-full grid-cols-3 grid-rows-2 gap-2 rounded-md bg-bg-sunken p-3">
      {scenes.map((s, i) => (
        <figure
          key={`${s.storagePath}-${i}`}
          className="flex min-h-0 flex-col gap-1"
        >
          <span className="relative min-h-0 flex-1 overflow-hidden rounded-sm">
            <Image
              src={mediaUrl(s.storagePath)}
              alt=""
              fill
              sizes="(min-width: 768px) 120px, 30vw"
              className="object-cover"
              style={{
                objectPosition: focalPosition({ x: s.focalX, y: s.focalY }),
              }}
            />
          </span>
          <figcaption className="type-label-small text-ink-faint">
            {String(i + 1).padStart(2, "0")}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** One scene as a reader sees it: its photo, darkened, its first beat over
 * it as a paragraph, centred top to bottom and set left, in the story's
 * beat type, typed out at the reader's typer pace, held, faded and typed
 * again, on a loop, while it's in view. Reduced motion: the paragraph,
 * still. `footer`: something under the words (/substack's song bar). */
export function SceneCard({
  scene,
  font,
  footer,
}: {
  scene: FeaturedScene;
  font: (typeof BEAT_FONTS)[keyof typeof BEAT_FONTS];
  footer?: React.ReactNode;
}) {
  const reduced = usePrefersReducedMotion();
  const box = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  /** Each time round the loop: a new key types it from nothing. */
  const [round, setRound] = useState(0);
  const [fading, setFading] = useState(false);
  const text = scene.lines[0] ?? "";
  const typing = inView && !reduced;
  const typer = useTyper(text, `round-${round}`, typing);

  // In view: in a scene chain, while its scene shows (every scene is on
  // the stage, unseen ones too); else, as it comes into view.
  const chain = useSceneChain();
  useEffect(() => {
    const seen = (on: boolean) => {
      setInView(on);
      // Gone mid-fade: back in view, it types afresh rather than staying
      // faded out until the next round.
      if (!on) {
        setFading(false);
        setRound((n) => n + 1);
      }
    };
    if (chain) return chain.onShown(seen);
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) =>
      seen(entry.isIntersecting)
    );
    io.observe(el);
    return () => io.disconnect();
  }, [chain]);

  // Typed out: hold, fade it out, then type it again.
  useEffect(() => {
    if (!typing || !typer.done) return;
    const fade = setTimeout(() => setFading(true), HOLD_MS);
    const again = setTimeout(() => {
      setFading(false);
      setRound((n) => n + 1);
    }, HOLD_MS + MOTION.beatOutMs);
    return () => {
      clearTimeout(fade);
      clearTimeout(again);
    };
  }, [typing, typer.done]);

  return (
    <div
      ref={box}
      className="relative size-full overflow-hidden rounded-md bg-bg-sunken"
    >
      <Image
        src={mediaUrl(scene.storagePath)}
        alt=""
        fill
        sizes="(min-width: 768px) 380px, 90vw"
        className="object-cover"
        style={{
          objectPosition: focalPosition({ x: scene.focalX, y: scene.focalY }),
        }}
      />
      <div
        aria-hidden
        className={`absolute inset-0 bg-linear-to-t ${
          // The words sit higher over a footer, so it stays dark further up.
          footer
            ? "from-scrim/90 via-scrim/70 via-45% to-scrim/5 to-80%"
            : "from-scrim/90 via-scrim/35 via-45% to-scrim/5"
        }`}
      />
      <div
        className={`absolute inset-0 flex items-end px-6 ${footer ? "pb-24" : "pb-6"}`}
      >
        <p
          className={`max-w-[30ch] ${font.variable} ${font.family} type-beat-preview text-ink text-shadow-beat`}
          style={{
            opacity: fading ? 0 : 1,
            transition: fading
              ? `opacity ${MOTION.beatOutMs}ms ${MOTION.ease.in}`
              : "none",
          }}
        >
          {/* The rest invisible while it types, so the lines never reflow. */}
          <InlineText
            text={text}
            revealed={typing ? typer.revealed : undefined}
            italic={font.italic}
            bold={font.bold}
          />
        </p>
      </div>
      {footer && <div className="absolute inset-x-4 bottom-4">{footer}</div>}
    </div>
  );
}

/** The story's song, playing: its cover art, large, then its title and
 * artist beside an equalizer bouncing. A story with no song yet: where it
 * would go. */
function SongCard({ story }: { story: FeaturedStory | null }) {
  const song = story?.song;
  return (
    <div className="flex size-full flex-col justify-between rounded-md bg-surface p-4">
      <span className="relative flex aspect-square h-[60%] items-center self-start justify-center overflow-hidden rounded-sm bg-bg-sunken text-accent shadow-float [&_svg]:size-8">
        {song?.artworkPath ? (
          <Image
            src={mediaUrl(song.artworkPath)}
            alt=""
            fill
            sizes="160px"
            className="object-cover"
          />
        ) : (
          <MusicIcon />
        )}
      </span>
      <div className="flex items-end gap-4">
        <div className="min-w-0 flex-1">
          <p className="type-label-small text-ink-faint">Now playing</p>
          <p className="mt-1 truncate type-ui-heading text-ink">
            {song?.title ?? "Your song"}
          </p>
          <p className="truncate type-ui-body text-ink-soft">
            {song?.artist ?? "From Spotify or Apple Music"}
          </p>
        </div>
        <span
          aria-hidden
          className="mb-1 flex h-3.5 shrink-0 items-end gap-[2px]"
        >
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="song-eq h-full w-[3px] rounded-full bg-accent"
              style={{ animationDelay: `${-i * 0.27}s` }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}
