import Image from "next/image";
import type { ReactNode } from "react";
import { InstagramMark, SubstackMark } from "@/components/import/LinkSources";
import { buttonClasses } from "@/components/ui/Button";
import { MusicIcon, PlayIcon } from "@/components/ui/icons";
import type { FeaturedScene, FeaturedSong } from "@/lib/story/featured";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";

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
 * post, the story made of it, and that story in a Note. Each has a dark bar
 * at its foot (`Bar`) with what the writer does there.
 */

/** The bar at a picture's foot. */
function Bar({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-14 w-full min-w-0 items-center gap-3 rounded-md border border-border-strong bg-bg px-3 type-ui-body text-ink shadow-float">
      {children}
    </div>
  );
}

/** Something on Substack: a pale page, running off the bottom. */
function Page({
  heading,
  children,
  bar,
}: {
  heading: ReactNode;
  children: ReactNode;
  bar: ReactNode;
}) {
  return (
    <div
      aria-hidden
      className="relative size-full overflow-hidden rounded-md bg-ink text-on-ink"
    >
      <div className="flex flex-col px-6 pt-5">
        <p className="flex h-10 items-center gap-2 border-b border-on-ink/10 pb-4 type-ui-small">
          {heading}
        </p>
        {children}
      </div>
      {/* The page fades out under the bar. */}
      <div className="absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-ink from-65% to-ink/0" />
      <div className="absolute inset-x-4 bottom-4">{bar}</div>
    </div>
  );
}

function ScenePhoto({
  scene,
  sizes = "(min-width: 768px) 380px, 90vw",
}: {
  scene: FeaturedScene;
  sizes?: string;
}) {
  return (
    <Image
      src={mediaUrl(scene.storagePath)}
      alt=""
      fill
      sizes={sizes}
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
    <Page
      heading={
        <>
          <SubstackMark className="text-[16px]" />
          Your Publication
        </>
      }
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
    </Page>
  );
}

/** 02's bar: what the writer shapes, as this story has it: a scene, its pace
 * and its song's cover art. */
export function EditBar({
  scene,
  song,
}: {
  scene: FeaturedScene;
  song: FeaturedSong | null;
}) {
  const thumb = "relative flex h-5 overflow-hidden rounded-sm bg-control";
  return (
    <Bar>
      <Setting label="Scenes">
        <span className={`${thumb} w-8`}>
          <ScenePhoto scene={scene} sizes="32px" />
        </span>
      </Setting>
      <Setting label="Pace">Typer</Setting>
      <Setting label="Song">
        <span
          className={`${thumb} w-5 items-center justify-center [&_svg]:size-3.5`}
        >
          {song?.artworkPath ? (
            <Image src={mediaUrl(song.artworkPath)} alt="" fill sizes="20px" />
          ) : (
            <MusicIcon />
          )}
        </span>
      </Setting>
    </Bar>
  );
}

function Setting({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="flex flex-1 flex-col gap-1 border-l border-border-strong pl-3 first:border-l-0 first:pl-1">
      <span className="type-label-small text-ink-faint">{label}</span>
      <span className="flex h-5 items-center type-ui-small">{children}</span>
    </span>
  );
}

const PLACES = [
  { name: "Essay", mark: <SubstackMark /> },
  { name: "Note", mark: <SubstackMark /> },
  { name: "Instagram", mark: <InstagramMark /> },
];

/** 03: the story in a Substack Note, as its cover, and where else it goes. */
export function SharePicture({ scene }: { scene: FeaturedScene }) {
  return (
    <Page
      heading={
        <>
          <span className="size-6 rounded-full bg-on-ink/15" />
          You
          <span className="ml-auto flex items-center gap-1.5 opacity-70">
            <SubstackMark /> Note
          </span>
        </>
      }
      bar={
        <Bar>
          {PLACES.map(({ name, mark }) => (
            <span
              key={name}
              className="flex flex-auto items-center justify-center gap-2 type-ui-small"
            >
              <span className="flex text-[16px]">{mark}</span>
              {name}
            </span>
          ))}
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
    </Page>
  );
}

const TOTALS = [
  ["Views", "1,284"],
  ["From shares", "214"],
  ["Clicks", "171"],
  ["Click rate", "13%"],
];
const STORIES = [
  ["Pages Worth Watching", "812", "64", "118"],
  ["Leaving in Winter", "472", "31", "53"],
];

/** The button a story ends with, over its scene, then what it brings back:
 * Readers, with made-up numbers (and labelled so). */
export function ReadersPicture({ scene }: { scene?: FeaturedScene }) {
  return (
    <div
      role="img"
      aria-label="A story’s Read on Substack button, over an example of the Readers page: 1,284 views, 214 of them from shares, 171 clicks, a 13% click rate, then each story’s own numbers"
      className="w-full overflow-hidden rounded-md border border-border bg-bg shadow-stage"
    >
      <div
        aria-hidden
        className="relative flex h-44 items-center justify-center bg-bg-sunken md:h-52"
      >
        {scene && <ScenePhoto scene={scene} sizes="600px" />}
        <div className="absolute inset-0 bg-linear-to-t from-bg to-scrim/40" />
        <span className={`relative gap-2 ${buttonClasses("primary", "page")}`}>
          <SubstackMark />
          Read on Substack
        </span>
      </div>
      <div aria-hidden className="px-4 pb-4 md:px-6 md:pb-6">
        <div className="flex items-center justify-between">
          <p className="type-display-page text-ink">Readers</p>
          <p className="type-label-small text-ink-faint">Example</p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4">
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
          <span className="w-10 md:w-12 text-right">Views</span>
          <span className="w-12 md:w-14 text-right">Shares</span>
          <span className="w-12 md:w-14 text-right">Clicks</span>
        </div>
        {STORIES.map(([title, views, shares, clicks]) => (
          <div
            key={title}
            className="flex border-b border-border py-3 type-ui-small text-ink md:type-ui-body"
          >
            <span className="min-w-0 flex-1 truncate">{title}</span>
            <span className="w-10 md:w-12 text-right tabular-nums">
              {views}
            </span>
            <span className="w-12 md:w-14 text-right tabular-nums">
              {shares}
            </span>
            <span className="w-12 md:w-14 text-right tabular-nums">
              {clicks}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
