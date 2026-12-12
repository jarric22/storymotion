import Image from "next/image";
import type { FeaturedStory } from "@/lib/story/featured";
import { StoryScreen } from "./StoryScreen";

/** The photo (Unsplash, Friedrich Victoria: a CRT TV by a lamp), 3:2. */
const PHOTO = { src: "/login/tv.jpg", w: 2400, h: 1600 };
/** The TV's glass in the photo, in its pixels. */
const GLASS = { x: 1102, y: 729, w: 752, h: 590 };
/** The story is laid out at this size, the glass's shape, then scaled to it. */
const SCREEN = { w: 640, h: 500 };
const pct = (v: number, of: number) => `${(v / of) * 100}%`;
/** The glass's centre, as a share of the photo, to frame the crop on. */
const CENTRE_X = (GLASS.x + GLASS.w / 2) / PHOTO.w;
const CENTRE_Y = (GLASS.y + GLASS.h / 2) / PHOTO.h;

/**
 * The sign-in page's picture (DESIGN-SYSTEM.md → Sign in): an old TV on a
 * sideboard, playing the landing phone's story on its glass. It covers its
 * positioned parent, centred on the TV's screen as far as the photo allows;
 * on phones zoomed in further (`--w`, the photo's width), so the screen
 * isn't tiny in the short band.
 */
export function LoginTv({ story }: { story: FeaturedStory | null }) {
  const h = `calc(var(--w) * ${PHOTO.h / PHOTO.w})`;
  return (
    <div className="absolute inset-0 overflow-hidden [container-type:size] [--w:max(100cqw,150cqh,190cqw)] md:[--w:max(100cqw,150cqh)]">
      <div
        className="absolute"
        style={{
          width: "var(--w)",
          height: h,
          left: `clamp(calc(100cqw - var(--w)), calc(50cqw - var(--w) * ${CENTRE_X}), 0px)`,
          top: `clamp(calc(100cqh - ${h}), calc(50cqh - ${h} * ${CENTRE_Y}), 0px)`,
        }}
      >
        <Image
          src={PHOTO.src}
          alt=""
          fill
          priority
          sizes="(min-width: 768px) 75vw, 190vw"
          quality={75}
          className="object-cover"
        />
        <div
          role="img"
          aria-label={
            story
              ? `${story.title}, playing on an old TV`
              : "An old TV by a lamp"
          }
          className="absolute overflow-hidden rounded-[7%/9%] bg-bg-sunken"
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
