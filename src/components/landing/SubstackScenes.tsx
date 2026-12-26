import Image from "next/image";
import type { ReactNode } from "react";
import { InstagramMark, SubstackMark } from "@/components/import/LinkSources";
import { buttonClasses } from "@/components/ui/Button";
import { MusicIcon, PlayIcon } from "@/components/ui/icons";
import type { FeaturedScene, FeaturedSong } from "@/lib/story/featured";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import { AntennaMark } from "./Wordmark";

/*
 * The pictures on /substack (DESIGN-SYSTEM.md → For Substack writers):
 * still, made of the product's own parts, with a made-up publication and
 * numbers. Decorative: the words beside each say what it shows.
 */

/** How a story ends, for the hero's phone: the way back to the original
 * post. Laid out for a phone 310px wide, scaled up to the 390px its screen
 * is drawn at. */
export function PhoneEnding() {
  return (
    <div className="relative w-[310px] scale-[1.26]">
      <div
        aria-hidden
        className="relative flex flex-col items-center px-5 text-center text-shadow-beat"
      >
        <p className="type-label text-ink-soft">The end</p>
        <p className="mt-3 type-display-page text-balance text-ink">
          Pages Worth Watching
        </p>
        <p className="mt-2 type-ui-small text-ink-soft">by You</p>
        <span className="mt-9 flex size-14 items-center justify-center rounded-md bg-ink text-[28px]">
          <SubstackMark />
        </span>
        <p className="mt-3 type-ui-body text-ink">Your Publication</p>
        {/* As wide as each other, as in the reader. */}
        <div className="mt-5 flex flex-col gap-3">
          <span
            className={`gap-2 text-shadow-none ${buttonClasses("primary", "tool")}`}
          >
            <SubstackMark />
            Read on Substack
          </span>
          <span className={buttonClasses("secondary", "tool")}>Read again</span>
        </div>
      </div>
    </div>
  );
}

/*
 * How it works follows one essay through three pictures the same size: the
 * post, the story made of it, and that story back in a post. Each has a dark
 * bar at its foot (`Bar`) with the one thing the writer does there.
 */

/** The bar at a picture's foot. */
export function Bar({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-14 w-full min-w-0 items-center gap-3 rounded-md border border-border-strong bg-bg px-3 type-ui-body text-ink shadow-float">
      {children}
    </div>
  );
}

/** A post on the writer's Substack: a pale page, running off the bottom. */
function Post({ children, bar }: { children: ReactNode; bar: ReactNode }) {
  return (
    <div
      aria-hidden
      className="relative size-full overflow-hidden rounded-md bg-ink text-on-ink"
    >
      <div className="flex flex-col px-6 pt-5">
        <p className="flex items-center gap-2 border-b border-on-ink/10 pb-4 type-ui-small">
          <SubstackMark className="text-[16px]" />
          Your Publication
        </p>
        {children}
      </div>
      {/* The page fades out under the bar. */}
      <div className="absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-ink from-65% to-ink/0" />
      <div className="absolute inset-x-4 bottom-4">{bar}</div>
    </div>
  );
}

function ScenePhoto({ scene }: { scene: FeaturedScene }) {
  return (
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
  );
}

const PROSE = "font-beat-newsreader text-[15px] leading-[23px]";

/** 01: the post as it is, its link in the bar. */
export function PostPicture({ scene }: { scene: FeaturedScene }) {
  return (
    <Post
      bar={
        <Bar>
          <SubstackMark className="shrink-0 text-[18px]" />
          <span className="min-w-0 flex-1 truncate text-ink-soft">
            you.substack.com
          </span>
          <span className="flex h-8 shrink-0 items-center rounded-sm bg-ink px-3 type-ui-button text-on-ink">
            Import
          </span>
        </Bar>
      }
    >
      <p className="mt-5 type-display-title">Pages Worth Watching</p>
      <div className="relative mt-4 aspect-[2/1] overflow-hidden md:aspect-[16/10] rounded-sm">
        <ScenePhoto scene={scene} />
      </div>
      <p className={`mt-4 ${PROSE}`}>{scene.lines.join(" ")}</p>
    </Post>
  );
}

/** 02's bar: the story's song, playing. */
export function SongBar({ song }: { song: FeaturedSong | null }) {
  return (
    <Bar>
      <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-control">
        {song?.artworkPath ? (
          <Image src={mediaUrl(song.artworkPath)} alt="" fill sizes="36px" />
        ) : (
          <MusicIcon />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{song?.title ?? "Your song"}</span>
        <span className="truncate type-ui-small text-ink-muted">
          {song?.artist ?? "From Spotify or Apple Music"}
        </span>
      </span>
      <span className="flex h-3.5 shrink-0 items-end gap-[2px]">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="song-eq h-full w-[3px] rounded-full bg-accent"
            style={{ animationDelay: `${-i * 0.27}s` }}
          />
        ))}
      </span>
    </Bar>
  );
}

/** 03: the story's link in a new post, as its cover, and where else it goes. */
export function SharePicture({ scene }: { scene: FeaturedScene }) {
  return (
    <Post
      bar={
        <Bar>
          <span className="flex-1">Share</span>
          <span className="flex items-center gap-4 text-[22px]">
            <SubstackMark />
            <InstagramMark />
            <AntennaMark className="text-[0.62em]" />
          </span>
        </Bar>
      }
    >
      <p className={`mt-5 ${PROSE}`}>I made my essay a music video.</p>
      <div className="mt-4 overflow-hidden rounded-sm border border-on-ink/15">
        <div className="relative flex aspect-[16/10] flex-col items-center justify-center gap-3 text-ink">
          <ScenePhoto scene={scene} />
          <div className="absolute inset-0 bg-scrim opacity-40" />
          <p className="relative px-4 text-center type-display-page text-balance text-shadow-beat">
            Pages Worth Watching
          </p>
          <span className="relative flex size-12 items-center justify-center rounded-full bg-ink text-on-ink [&_svg]:size-5">
            <PlayIcon />
          </span>
        </div>
        <p className="px-3 py-2 type-ui-small">antenna.page</p>
      </div>
      <p className={`mt-4 ${PROSE}`}>{scene.lines[0]}</p>
    </Post>
  );
}

const TOTALS = [
  ["Views", "1,284"],
  ["Clicks", "171"],
  ["Click rate", "13%"],
];
const STORIES = [
  ["Pages Worth Watching", "812", "118"],
  ["Leaving in Winter", "472", "53"],
];

/** Readers, with made-up numbers (and labelled so). */
export function ReadersPicture() {
  return (
    <div
      role="img"
      aria-label="An example of the Readers page: 1,284 views, 171 clicks, a 13% click rate, then each story’s own numbers"
      className="w-full rounded-md border border-border bg-bg p-4 shadow-stage md:p-6"
    >
      <div aria-hidden>
        <div className="flex items-center justify-between">
          <p className="type-display-page text-ink">Readers</p>
          <p className="type-label-small text-ink-faint">Example</p>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2 md:gap-3">
          {TOTALS.map(([label, value]) => (
            <div
              key={label}
              className="flex min-w-0 flex-col gap-1 rounded-md border border-border bg-surface p-3 md:p-4"
            >
              <p className="truncate type-label-small text-ink-muted">
                {label}
              </p>
              <p className="type-display-page text-ink">{value}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 flex border-b border-border-strong pb-2 type-label-small text-ink-muted">
          <span className="flex-1">Story</span>
          <span className="w-14 text-right">Views</span>
          <span className="w-16 text-right">Clicks</span>
        </div>
        {STORIES.map(([title, views, clicks]) => (
          <div
            key={title}
            className="flex border-b border-border py-3 type-ui-body text-ink"
          >
            <span className="min-w-0 flex-1 truncate">{title}</span>
            <span className="w-14 text-right tabular-nums">{views}</span>
            <span className="w-16 text-right tabular-nums">{clicks}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
