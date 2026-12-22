"use client";

import Image from "next/image";
import { MusicIcon } from "@/components/ui/icons";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import type { FeaturedScene, FeaturedStory } from "@/lib/story/featured";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";

/** Photos on the contact sheet. */
const SHEET = 6;

/** A beat's opening sentence: a line short enough to read at a glance. */
function firstSentence(text: string) {
  const match = text.match(/^.+?[.!?](?=\s|$)/);
  return (match ? match[0] : text).trim();
}

/**
 * The landing page's third part (DESIGN-SYSTEM.md → Landing → Made to
 * move), one screen: what a story made for Antenna has, pictured with the
 * phone story's own photos, words and song, side by side (stacked on
 * phones): Shot in photos (a contact sheet), Told in scenes (one scene, its
 * line over its photo), Scored with a song (its song, playing).
 */
export function MadeToMove({ story }: { story: FeaturedStory | null }) {
  const scenes = story?.scenes ?? [];
  if (!scenes.length) return null;
  const font = BEAT_FONTS[story?.beatFont ?? "newsreader"];

  return (
    <section
      aria-label="What a story made to move has"
      className="flex min-h-svh items-center py-24"
    >
      <div className="scrolly-through mx-auto grid w-full max-w-[1200px] grid-cols-1 gap-12 px-6 md:grid-cols-3 md:gap-8 md:px-8">
        <Element
          number="01"
          title="Shot in photos."
          body="Your own photos, taken where it happened. One for every moment worth stopping on."
        >
          <ContactSheet scenes={scenes.slice(0, SHEET)} />
        </Element>

        <Element
          number="02"
          title="Told in scenes."
          body="Short paragraphs, each about one moment, so every photo gets its own lines."
        >
          <SceneCard scene={scenes[0]} font={font} />
        </Element>

        <Element
          number="03"
          title="Scored with a song."
          body="One song that belongs to it: the one you’d put on to read it again."
        >
          <SongCard story={story} />
        </Element>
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
      <div className="flex items-center md:h-[272px]">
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

/** One scene as a reader sees it: its photo, darkened at the foot, its
 * opening line over it in the story's beat type. */
function SceneCard({
  scene,
  font,
}: {
  scene: FeaturedScene;
  font: (typeof BEAT_FONTS)[keyof typeof BEAT_FONTS];
}) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-bg-sunken">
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
        className="absolute inset-0 bg-linear-to-t from-scrim/85 via-scrim/30 to-transparent"
      />
      <p
        className={`absolute inset-x-5 bottom-5 ${font.variable} ${font.family} type-beat-preview text-ink text-shadow-beat`}
      >
        {firstSentence(scene.lines[0] ?? "")}
      </p>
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
