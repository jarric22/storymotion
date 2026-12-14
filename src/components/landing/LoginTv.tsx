import Image from "next/image";
import type { CSSProperties } from "react";
import type { FeaturedStory } from "@/lib/story/featured";
import { StoryScreen } from "./StoryScreen";

/** The photo (Unsplash, Friedrich Victoria, unsplash.com/@victoria3777: a
 * vintage Suzhou TV by a lamp), 3:2. Credited on the photo, quietly. */
const PHOTO = { src: "/login/tv.jpg", w: 2400, h: 1600 };
const PHOTOGRAPHER = "Friedrich Victoria";
/** The TV's glass in the photo, in its pixels. */
const GLASS = { x: 1102, y: 729, w: 752, h: 590 };
/** The story is laid out at this size, the glass's shape, in the reader's
 * desktop layout, then scaled to it. */
const SCREEN = { w: 1024, h: 803 };
const pct = (v: number, of: number) => `${(v / of) * 100}%`;
/** The crop's focal point, as a share of the photo: the middle of the
 * whole TV (its body, dials included), so the TV sits centred. */
const FOCUS = { x: 0.675, y: 0.66 };

/**
 * The sign-in page's picture (DESIGN-SYSTEM.md → Sign in): an old TV on a
 * sideboard, playing the landing phone's story on its glass. It covers its
 * positioned parent, zoomed in (`--w`, the photo's width). Desktop: 115%
 * of covering, centred on the whole TV (`FOCUS`, `--fx`) as far as the
 * photo allows. Phones (a short band): the whole TV, its height 180% of the
 * band's, set to the right (`--fx: 1`), so the wordmark sits over the lamp,
 * not the screen.
 */
export function LoginTv({ story }: { story: FeaturedStory | null }) {
  const h = `calc(var(--w) * ${PHOTO.h / PHOTO.w})`;
  return (
    <div
      style={{ "--fx-desktop": FOCUS.x } as CSSProperties}
      className="absolute inset-0 overflow-hidden [container-type:size] [--fx:1] [--w:max(100cqw,180cqh)] md:[--fx:var(--fx-desktop)] md:[--w:calc(max(100cqw,150cqh)*1.15)]"
    >
      <div
        className="absolute"
        style={{
          width: "var(--w)",
          height: h,
          left: `clamp(calc(100cqw - var(--w)), calc(50cqw - var(--w) * var(--fx)), 0px)`,
          top: `clamp(calc(100cqh - ${h}), calc(50cqh - ${h} * ${FOCUS.y}), 0px)`,
        }}
      >
        <Image
          src={PHOTO.src}
          alt=""
          fill
          priority
          // As drawn (`--w`): desktop, 115% of covering a half-width, full-
          // height panel; phones, at most the screen's width or 180% of a
          // 28svh band (about 51vh).
          sizes="(min-width: 768px) max(57.5vw, 172.5vh), max(100vw, 51vh)"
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
      {/* The photographer, credited: barely there, desktop only (on phones
          the photo is a short band behind the wordmark). */}
      <p className="absolute bottom-3 left-4 hidden type-label-small text-ink/35 normal-case md:block">
        Photo: {PHOTOGRAPHER}
      </p>
    </div>
  );
}
