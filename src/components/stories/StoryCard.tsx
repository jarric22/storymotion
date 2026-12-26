import Image from "next/image";
import { ColorBars } from "@/components/ui/ColorBars";
import Link from "next/link";
import { PhotoIcon } from "@/components/ui/icons";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import type { StorySummary } from "@/lib/story/db";
import { StoryActions } from "./StoryActions";

/** When a story was last edited, in a few characters: "2H AGO", "DEC 3". */
export function editedLabel(at: Date, now = new Date()): string {
  const minutes = Math.floor((now.getTime() - at.getTime()) / 60_000);
  if (minutes < 1) return "JUST NOW";
  if (minutes < 60) return `${minutes}M AGO`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}H AGO`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "YESTERDAY";
  if (days < 7) return `${days}D AGO`;
  const date = at.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(at.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
  return date.toUpperCase();
}

/**
 * A story on Your stories (DESIGN-SYSTEM.md → Your stories): its title page in
 * miniature (the cover cropped at its focal point, darkened from the
 * bottom and deepest behind the title, the title in Gloock and the byline),
 * which opens the live story once it's Live, else the editor. On the photo: Live or Draft (top left) and ⋯ for
 * the story's actions (top right, beside the link, not in it). A hairline
 * border keeps dark covers off the page; it brightens on hover.
 */
export function StoryCard({
  story,
  readHref,
  pitcher,
}: {
  story: StorySummary;
  /** The reader route (`/<username>/<slug>`). */
  readHref: string;
  /** The writer can pitch stories to others: their own name, as a new
   * story's byline has it. */
  pitcher?: string;
}) {
  const live = story.status === "published";

  return (
    <li className="group relative">
      {/* A Live story opens as readers see it (edit from its ⋯); a draft
          opens the editor. */}
      <Link
        href={live ? readHref : `/edit/${story.id}`}
        aria-label={live ? `Read ${story.title}` : `Edit ${story.title}`}
        className="relative block aspect-[16/10] overflow-hidden rounded-md border border-border bg-bg-sunken transition-colors group-hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {/* No photo yet: a quiet photo mark where the cover will be. */}
        {!story.cover && (
          <span
            aria-hidden
            className="absolute inset-0 flex items-center justify-center text-ink-faint"
          >
            <PhotoIcon />
          </span>
        )}
        {story.cover && (
          <Image
            src={mediaUrl(story.cover.storagePath)}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
            quality={75}
            className="object-cover transition-transform duration-[4000ms] ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            style={{
              objectPosition: focalPosition({
                x: story.cover.focalX,
                y: story.cover.focalY,
              }),
              transformOrigin: focalPosition({
                x: story.cover.focalX,
                y: story.cover.focalY,
              }),
            }}
          />
        )}
        {/* The title page's darkening: from the bottom, and deepest in the
            bottom-left corner, where the title sits. */}
        <span
          aria-hidden
          className="absolute inset-0 bg-linear-to-t from-scrim/70 via-scrim/25 to-scrim/5"
        />
        <span
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(130% 100% at 0% 100%, color-mix(in srgb, var(--color-scrim) 70%, transparent) 0%, color-mix(in srgb, var(--color-scrim) 35%, transparent) 40%, transparent 75%)",
          }}
        />
        {/* Hover (desktop): the colour bars shoot across the bottom edge,
            left to right, and slide back out on leave. */}
        <ColorBars className="pointer-events-none absolute inset-x-0 bottom-0 z-10 [clip-path:inset(0_100%_0_0)] transition-[clip-path] duration-500 ease-out group-hover:[clip-path:inset(0)] motion-reduce:transition-none" />
        <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4 text-shadow-beat">
          <span className="line-clamp-3 descender-room type-display-title text-ink">
            {story.title}
          </span>
          <span className="type-ui-small text-ink-soft">by {story.byline}</span>
        </span>
      </Link>
      {/* On the photo, outside the link: a Live story's red dot, top left
          (a draft, the usual state, carries no mark), and the story's ⋯,
          top right. The dot alone, without its label, is this grid's one
          exception (DESIGN-SYSTEM.md → Your stories): on a small dark
          circle so it reads on any photo, its glow pulsing slowly, "Live"
          for screen readers and as a tooltip. */}
      {live && (
        <span
          title="Live"
          className="absolute top-3 left-3 flex size-7 items-center justify-center rounded-full bg-bg/70 backdrop-blur-sm"
        >
          <span className="relative flex size-2">
            <span
              aria-hidden
              className="absolute inset-0 rounded-full bg-live live-pulse"
            />
            <span
              aria-hidden
              className="relative size-2 rounded-full bg-live"
            />
          </span>
          <span className="sr-only">Live</span>
        </span>
      )}
      <span className="absolute top-2 right-2">
        <StoryActions
          id={story.id}
          title={story.title}
          live={live}
          edited={editedLabel(story.updatedAt)}
          readHref={readHref}
          previewable={!!story.cover && story.hasScenes}
          pitch={
            pitcher !== undefined
              ? { byline: story.byline, own: story.byline === pitcher }
              : undefined
          }
        />
      </span>
    </li>
  );
}
