import Image from "next/image";
import type { FeaturedStory } from "@/lib/story/featured";
import { StoryScreen } from "./StoryScreen";

/** The picture (Unsplash, Arnab Pradhan: a rendered retro TV in a dark
 * room), 9:16. */
const PHOTO = { src: "/login/retro-tv.jpg", w: 1350, h: 2400 };
/** The TV's glass in the picture, in its pixels. */
const GLASS = { x: 495, y: 1292, w: 449, h: 428 };
/** The story is laid out at this size, the glass's shape, then scaled to it. */
const SCREEN = { w: 480, h: 457 };
const pct = (v: number, of: number) => `${(v / of) * 100}%`;
/** The crop's focal point, as a share of the picture: the middle of the
 * whole TV, antennas to base. */
const FOCUS = { x: 0.524, y: 0.556 };

/**
 * The sign-in page's picture (DESIGN-SYSTEM.md → Sign in): an old TV on a
 * dark floor, playing the landing phone's story on its glass. It covers its
 * positioned parent, centred on the TV (`FOCUS`) as far as the picture allows;
 * on phones zoomed in (`--w`, the picture's width: 130% of the band's), so
 * the TV fills the short band.
 */
export function LoginTv({ story }: { story: FeaturedStory | null }) {
  const h = `calc(var(--w) * ${PHOTO.h / PHOTO.w})`;
  return (
    <div className="absolute inset-0 overflow-hidden [container-type:size] [--w:max(130cqw,56.25cqh)] md:[--w:max(100cqw,56.25cqh)]">
      <div
        className="absolute"
        style={{
          width: "var(--w)",
          height: h,
          left: `clamp(calc(100cqw - var(--w)), calc(50cqw - var(--w) * ${FOCUS.x}), 0px)`,
          top: `clamp(calc(100cqh - ${h}), calc(50cqh - ${h} * ${FOCUS.y}), 0px)`,
        }}
      >
        <Image
          src={PHOTO.src}
          alt=""
          fill
          priority
          sizes="(min-width: 768px) 50vw, 130vw"
          quality={75}
          className="object-cover"
        />
        <div
          role="img"
          aria-label={
            story
              ? `${story.title}, playing on an old TV`
              : "An old TV in a dark room"
          }
          className="absolute overflow-hidden rounded-[16%/17%] bg-bg-sunken"
          style={{
            left: pct(GLASS.x, PHOTO.w),
            top: pct(GLASS.y, PHOTO.h),
            width: pct(GLASS.w, PHOTO.w),
            height: pct(GLASS.h, PHOTO.h),
          }}
        >
          <StoryScreen story={story} screen={SCREEN} />
          {/* The tube's dark edges. */}
          <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_24px_6px_var(--color-scrim)]" />
        </div>
      </div>
    </div>
  );
}
