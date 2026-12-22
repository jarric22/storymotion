"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MusicIcon } from "@/components/ui/icons";
import type { FeaturedScene, FeaturedStory } from "@/lib/story/featured";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";

/** Photos on the contact sheet. */
const SHEET = 6;
/** Scenes the script shows becoming scenes. */
const SCRIPT = 3;
/** The script's photos slot in one after another, this far apart. */
const SLOT_MS = 450;

/**
 * "Some stories were made to move." (DESIGN-SYSTEM.md → Landing → Made to
 * move): the landing page's third part, one screen: what a story made for
 * Antenna has, pictured with the phone story's own photos, words and song.
 * Its line, then the three side by side (stacked on phones): Shot in
 * photos (a contact sheet), Told in scenes (its paragraphs, their photos
 * slotting in one after another as the row comes into view), Scored with
 * a song (its song, playing).
 */
export function MadeToMove({ story }: { story: FeaturedStory | null }) {
  const scenes = story?.scenes ?? [];
  const row = useRef<HTMLDivElement | null>(null);
  /** How many of the script's paragraphs have taken their photo. */
  const [lit, setLit] = useState(0);

  // Once the row is in view, the script's photos slot in, one by one.
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        for (let i = 1; i <= SCRIPT; i++) {
          timers.push(setTimeout(() => setLit(i), i * SLOT_MS));
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, []);

  if (!scenes.length) return null;
  const sheet = scenes.slice(0, SHEET);
  const script = scenes.slice(0, SCRIPT);

  return (
    <section
      aria-labelledby="made-to-move"
      className="flex min-h-svh items-center py-24"
    >
      <div className="scrolly-through mx-auto w-full max-w-[1200px] px-6 md:px-8">
        <h2
          id="made-to-move"
          className="max-w-[16ch] type-display-cover text-ink lg:type-display-cover-wide"
        >
          Some stories were made to <em>move.</em>
        </h2>

        <div
          ref={row}
          className="mt-14 grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-8"
        >
          <Element
            number="01"
            title="Shot in photos."
            body="Your own photos, taken where it happened. One for every moment worth stopping on."
          >
            <ContactSheet scenes={sheet} />
          </Element>

          <Element
            number="02"
            title="Told in scenes."
            body="Short paragraphs, each about one moment, so every photo gets its own lines."
          >
            <ol className="flex flex-col gap-2">
              {script.map((s, i) => {
                const on = i < lit;
                return (
                  <li
                    key={`${s.storagePath}-${i}`}
                    className="flex items-start gap-3 rounded-md bg-surface p-2.5"
                  >
                    <span className="relative aspect-[3/4] w-10 shrink-0 overflow-hidden rounded-sm border border-dashed border-border-strong">
                      <Image
                        src={mediaUrl(s.storagePath)}
                        alt=""
                        fill
                        sizes="40px"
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
                      <p className="mt-0.5 line-clamp-2 type-ui-small text-ink-soft">
                        {s.lines[0]}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Element>

          <Element
            number="03"
            title="Scored with a song."
            body="One song that belongs to it: the one you’d put on to read it again."
          >
            <SongCard story={story} />
          </Element>
        </div>
      </div>
    </section>
  );
}

/** One of the three: its picture, then its number, title and line. */
function Element({
  number,
  title,
  body,
  children,
}: {
  number: string;
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col">
      {/* The pictures share a height, so the words below line up. */}
      <div className="flex items-center md:h-[248px]">
        <div className="w-full">{children}</div>
      </div>
      <p className="mt-8 type-label text-ink-faint">{number}</p>
      <h3 className="mt-2 type-display-page text-ink">{title}</h3>
      <p className="mt-2 type-ui-body text-ink-soft">{body}</p>
    </div>
  );
}

/** The story's photos as a contact sheet: film frames, numbered, drifting
 * a little as the page scrolls. */
function ContactSheet({ scenes }: { scenes: FeaturedScene[] }) {
  return (
    <div className="grid grid-cols-3 gap-2 rounded-md bg-bg-sunken p-3">
      {scenes.map((s, i) => (
        <figure key={`${s.storagePath}-${i}`} className="flex flex-col gap-1">
          <span className="relative aspect-[4/3] overflow-hidden rounded-sm">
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
          width={64}
          height={64}
          sizes="64px"
          className="size-16 shrink-0 rounded-sm shadow-float"
        />
      ) : (
        <span className="flex size-16 shrink-0 items-center justify-center rounded-sm bg-bg-sunken text-accent [&_svg]:size-6">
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
