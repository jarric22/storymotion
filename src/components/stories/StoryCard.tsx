import Image from "next/image";
import Link from "next/link";
import { PhotoIcon } from "@/components/ui/icons";
import { StatusDot } from "@/components/ui/StatusDot";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import type { StorySummary } from "@/lib/story/db";
import { StoryActions } from "./StoryActions";

const MODE = { slide: "SLIDE", scroll: "SCROLL" } as const;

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
 * bottom, the title in Gloock and the byline), which opens the editor; and
 * a strip under it: Live or Draft, the mode, scenes and song, how long ago
 * it was edited, and ⋯ for the story's actions.
 */
export function StoryCard({
  story,
  readHref,
}: {
  story: StorySummary;
  /** The reader route (`/<username>/<slug>`). */
  readHref: string;
}) {
  const live = story.status === "published";
  const meta = [
    MODE[story.mode],
    `${story.sceneCount} ${story.sceneCount === 1 ? "SCENE" : "SCENES"}`,
    story.scored && "SONG",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className="flex flex-col gap-2">
      <Link
        href={`/edit/${story.id}`}
        aria-label={`Edit ${story.title}`}
        className="group relative block aspect-[16/10] overflow-hidden rounded-md bg-bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {/* No photo yet: a quiet photo mark where the cover will be. */}
        {!story.cover && (
          <span
            aria-hidden
            className="absolute inset-0 flex items-start justify-end p-4 text-ink-faint"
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
        {/* The title page's darkening, strongest under the title. */}
        <span
          aria-hidden
          className="absolute inset-0 bg-linear-to-t from-scrim/80 via-scrim/35 to-scrim/10"
        />
        <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4 text-shadow-beat">
          <span className="line-clamp-3 type-display-title text-ink">
            {story.title}
          </span>
          <span className="type-ui-small text-ink-soft">by {story.byline}</span>
        </span>
      </Link>
      <div className="flex items-center gap-3 pl-1">
        <StatusDot
          status={live ? "live" : "draft"}
          label={live ? "Live" : "Draft"}
        />
        <span className="min-w-0 flex-1 truncate type-label text-ink-faint">
          {meta} ·{" "}
          <span title={`Edited ${story.updatedAt.toLocaleString()}`}>
            {editedLabel(story.updatedAt)}
          </span>
        </span>
        <StoryActions
          id={story.id}
          title={story.title}
          live={live}
          readHref={readHref}
        />
      </div>
    </li>
  );
}
