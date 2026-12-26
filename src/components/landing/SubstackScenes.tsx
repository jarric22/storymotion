import Image from "next/image";
import { InstagramMark, SubstackMark } from "@/components/import/LinkSources";
import { buttonClasses } from "@/components/ui/Button";
import type { FeaturedScene } from "@/lib/story/featured";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import { AntennaMark } from "./Wordmark";

/*
 * The pictures on /substack (DESIGN-SYSTEM.md → For Substack writers):
 * still, made of the product's own parts, with a made-up publication and
 * numbers. Decorative: the words beside each say what it shows.
 */

/** The end card's words and buttons, laid out for a phone 310px wide. */
function EndCard() {
  return (
    <div
      aria-hidden
      className="relative flex flex-col items-center px-5 text-center text-shadow-beat"
    >
      <p className="type-label text-ink-soft">The end</p>
      <p className="mt-3 type-display-page text-balance text-ink">
        Pages Worth Watching
      </p>
      <p className="mt-2 type-ui-small text-ink-soft">by You</p>
      <span className="mt-9 flex size-14 items-center justify-center rounded-md bg-ink type-display-page text-on-ink text-shadow-none">
        Y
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
  );
}

/** The end card for the hero's phone, whose screen is laid out 390px wide:
 * scaled up, so it matches `EndPhone`. */
export function PhoneEnding() {
  return (
    <div className="relative w-[310px] scale-[1.26]">
      <EndCard />
    </div>
  );
}

/** How a story ends, on a phone: the way back to the original post. */
export function EndPhone({ scene }: { scene?: FeaturedScene }) {
  return (
    <div
      role="img"
      aria-label="The end of a story on a phone: the publication’s logo and name over a Read on Substack button"
      className="relative flex aspect-[390/844] w-[270px] shrink-0 items-center justify-center overflow-hidden rounded-[9.9%/4.6%] bg-bg-sunken shadow-stage ring-6 ring-control outline-1 outline-offset-6 outline-border-strong md:w-[310px]"
    >
      {scene && (
        <Image
          src={mediaUrl(scene.storagePath)}
          alt=""
          fill
          sizes="620px"
          className="object-cover"
          style={{
            objectPosition: focalPosition({ x: scene.focalX, y: scene.focalY }),
          }}
        />
      )}
      <div className="absolute inset-0 bg-scrim opacity-60" />
      <EndCard />
    </div>
  );
}

/** A post's link in the link bar, ready to import. */
export function PastePicture() {
  return (
    <div
      aria-hidden
      className="flex size-full flex-col justify-center gap-3 rounded-md bg-surface p-5"
    >
      <span className="flex h-12 items-center gap-3 rounded-md border border-ink-faint bg-bg-sunken px-3 type-ui-body text-ink">
        <SubstackMark className="shrink-0" />
        <span className="truncate">you.substack.com/p/your-essay</span>
      </span>
      <span className={buttonClasses("primary", "tool")}>Import story</span>
    </div>
  );
}

const PLACES = [
  { mark: <SubstackMark />, name: "Substack", how: "Link it in your post" },
  { mark: <InstagramMark />, name: "Instagram", how: "Share it as a video" },
  {
    mark: <AntennaMark className="text-[0.62em]" />,
    name: "antenna.page",
    how: "Send its own link",
  },
];

/** Where a finished story goes. */
export function SharePicture() {
  return (
    <ul className="flex size-full flex-col justify-center gap-2 rounded-md bg-surface p-4">
      {PLACES.map(({ mark, name, how }) => (
        <li key={name} className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-control text-[24px] text-ink">
            {mark}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate type-ui-body text-ink">{name}</span>
            <span className="truncate type-ui-small text-ink-muted">{how}</span>
          </span>
        </li>
      ))}
    </ul>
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
