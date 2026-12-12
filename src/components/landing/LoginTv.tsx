import Image from "next/image";
import type { FeaturedStory } from "@/lib/story/featured";
import { StoryScreen } from "./StoryScreen";

/** The photo (Unsplash, Friedrich Victoria: a CRT TV by a lamp), 3:2. */
const PHOTO = { src: "/login/tv.jpg", w: 2400, h: 1600 };
/** The TV's glass in the photo, in its pixels. */
const GLASS = { x: 1102, y: 729, w: 752, h: 590 };
/** The story is laid out at this size, the glass's shape, in the reader's
 * desktop layout, then scaled to it. */
const SCREEN = { w: 1024, h: 803 };
const pct = (v: number, of: number) => `${(v / of) * 100}%`;
/** The crop's focal point, as a share of the photo: on desktop the glass's
 * centre; on phones the whole TV's (its body, dials included), so the TV
 * sits in the middle of the band. */
const FOCUS = {
  desktop: {
    x: (GLASS.x + GLASS.w / 2) / PHOTO.w,
    y: (GLASS.y + GLASS.h / 2) / PHOTO.h,
  },
  phone: { x: 0.675, y: 0.66 },
};

/**
 * The sign-in page's picture (DESIGN-SYSTEM.md → Sign in): an old TV on a
 * sideboard, playing the landing phone's story on its glass. It covers its
 * positioned parent, centred on the TV's screen (on phones the whole
 * TV) as far as the photo allows; on phones zoomed in further (`--w`, the photo's width), so the screen
 * isn't tiny in the short band.
 */
export function LoginTv({ story }: { story: FeaturedStory | null }) {
  const h = `calc(var(--w) * ${PHOTO.h / PHOTO.w})`;
  return (
    <div
      className="absolute inset-0 overflow-hidden [container-type:size] [--w:max(100cqw,150cqh,190cqw)] md:[--w:max(100cqw,150cqh)] [--fx:var(--fx-phone)] [--fy:var(--fy-phone)] md:[--fx:var(--fx-desktop)] md:[--fy:var(--fy-desktop)]"
      style={
        {
          "--fx-phone": FOCUS.phone.x,
          "--fy-phone": FOCUS.phone.y,
          "--fx-desktop": FOCUS.desktop.x,
          "--fy-desktop": FOCUS.desktop.y,
        } as React.CSSProperties
      }
    >
      <div
        className="absolute"
        style={{
          width: "var(--w)",
          height: h,
          left: `clamp(calc(100cqw - var(--w)), calc(50cqw - var(--w) * var(--fx)), 0px)`,
          top: `clamp(calc(100cqh - ${h}), calc(50cqh - ${h} * var(--fy)), 0px)`,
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
          <StoryScreen story={story} screen={SCREEN} layout="desktop" />
          {/* The tube's dark edges. */}
          <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_24px_6px_var(--color-scrim)]" />
        </div>
      </div>
    </div>
  );
}
