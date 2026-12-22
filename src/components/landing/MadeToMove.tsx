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

/**
 * "Some stories were made to move." (DESIGN-SYSTEM.md → Landing → Made to
 * move): the landing page's third part, about the stories the format
 * suits, pictured with the phone story's own photos, words and song. Its
 * line, then three panels, words beside a picture (alternating sides from
 * md): Shot in photos (a contact sheet of its photos), Told in scenes (its
 * paragraphs, each taking its photo as it comes to the middle of the
 * window), Scored with a song (its song, playing).
 */
export function MadeToMove({ story }: { story: FeaturedStory | null }) {
  const scenes = story?.scenes ?? [];
  const section = useRef<HTMLElement | null>(null);
  /** How many of the script's paragraphs have taken their photo. */
  const [lit, setLit] = useState(0);

  // A paragraph takes its photo as it comes to the middle of the window
  // (and keeps it: the ones above have theirs).
  useEffect(() => {
    const root = section.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const at = Number((entry.target as HTMLElement).dataset.scene);
          if (entry.isIntersecting) setLit((n) => Math.max(n, at + 1));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    root.querySelectorAll("[data-scene]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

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

      <div className="mx-auto w-full max-w-[1200px] px-6 md:px-8">
        <Panel
          number="01"
          title="Shot in photos."
          body="The trip you can’t stop telling people about. The season, the summer, the year it all changed. If you were there with a camera, it’s half written already."
        >
          <ContactSheet scenes={sheet} />
        </Panel>

        <Panel
          number="02"
          title="Told in scenes."
          body="Writing that moves from one moment to the next. A love letter to a ballpark, twenty-five years of surf trips, the first time your kids rode the chairlift."
          flip
        >
          <ol className="flex flex-col gap-3">
            {script.map((s, i) => {
              const on = i < lit;
              return (
                <li
                  key={`${s.storagePath}-${i}`}
                  data-scene={i}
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
          body="For the stories that already have a soundtrack in your head. The song from the drive home. The one that was playing when it happened."
        >
          <SongCard story={story} />
        </Panel>
      </div>
    </section>
  );
}

/** One idea, a screen tall: its number, title and words beside its
 * picture (from md; `flip`, the picture first), stacked on phones. */
function Panel({
  number,
  title,
  body,
  flip = false,
  children,
}: {
  number: string;
  title: string;
  body: string;
  flip?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="scrolly-through grid min-h-svh grid-cols-1 content-center items-center gap-10 py-20 md:grid-cols-2 md:gap-16">
      <div className={flip ? "md:order-2" : undefined}>
        <p className="type-label text-ink-faint">{number}</p>
        <h3 className="mt-3 type-display-cover text-ink lg:type-display-cover-wide">
          {title}
        </h3>
        <p className="mt-4 max-w-[440px] type-essay text-ink-soft">{body}</p>
      </div>
      <div className="w-full max-w-[520px]">{children}</div>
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
              sizes="(min-width: 768px) 170px, 30vw"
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
