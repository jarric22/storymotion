"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import type { FeaturedStory } from "@/lib/story/featured";
import { StoryScreen } from "./StoryScreen";

/** The picture (Unsplash, Arnab Pradhan: a rendered retro TV in a dark
 * room), 9:16. */
const PHOTO = { src: "/login/retro-tv.jpg", w: 1350, h: 2400 };
/**
 * The TV's glass in the picture, in its pixels: its corners (top left, top
 * right, bottom right, bottom left; the edges' lines, measured along the
 * glass's dark edge and run out past its rounding). The TV is turned a
 * little, so the left edge is taller than the right.
 */
const GLASS = [
  { x: 492, y: 1299 },
  { x: 945, y: 1290 },
  { x: 945, y: 1690 },
  { x: 492, y: 1735 },
];
/** The box around the glass. */
const BOX = {
  x: Math.min(...GLASS.map((p) => p.x)),
  y: Math.min(...GLASS.map((p) => p.y)),
  w: Math.max(...GLASS.map((p) => p.x)) - Math.min(...GLASS.map((p) => p.x)),
  h: Math.max(...GLASS.map((p) => p.y)) - Math.min(...GLASS.map((p) => p.y)),
};
/** The story is laid out at this size, about the glass's shape, then
 * warped onto it. */
const SCREEN = { w: 480, h: 443 };
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/**
 * The CSS matrix3d that maps a w × h rectangle onto four corners (top
 * left, top right, bottom right, bottom left), in the same units: a
 * perspective warp (the square-to-quad homography, scaled to the
 * rectangle).
 */
function warp(w: number, h: number, quad: { x: number; y: number }[]) {
  const [p0, p1, p2, p3] = quad;
  const dx1 = p1.x - p2.x;
  const dx2 = p3.x - p2.x;
  const dx3 = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y;
  const dy2 = p3.y - p2.y;
  const dy3 = p0.y - p1.y + p2.y - p3.y;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det;
  const k = (dx1 * dy3 - dx3 * dy1) / det;
  const a = p1.x - p0.x + g * p1.x;
  const b = p3.x - p0.x + k * p3.x;
  const d = p1.y - p0.y + g * p1.y;
  const e = p3.y - p0.y + k * p3.y;
  // Column-major; u = x / w, v = y / h.
  return `matrix3d(${[
    a / w,
    d / w,
    0,
    g / w,
    b / h,
    e / h,
    0,
    k / h,
    0,
    0,
    1,
    0,
    p0.x,
    p0.y,
    0,
    1,
  ].join(",")})`;
}
/** The story's screen onto the glass, in the box's picture pixels. */
const GLASS_WARP = warp(
  SCREEN.w,
  SCREEN.h,
  GLASS.map((p) => ({ x: p.x - BOX.x, y: p.y - BOX.y }))
);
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
  // The warp is in the picture's pixels; scaled to the picture as shown.
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setScale(el.clientWidth / BOX.w));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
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
          ref={boxRef}
          className="absolute"
          style={{
            left: pct(BOX.x, PHOTO.w),
            top: pct(BOX.y, PHOTO.h),
            width: pct(BOX.w, PHOTO.w),
            height: pct(BOX.h, PHOTO.h),
          }}
        >
          {/* The screen, warped onto the glass: rounded as the glass is,
              its corners turning with it. */}
          <div
            className="absolute top-0 left-0 origin-top-left overflow-hidden rounded-[56px] bg-bg-sunken"
            style={{
              width: SCREEN.w,
              height: SCREEN.h,
              transform: `scale(${scale ?? 0}) ${GLASS_WARP}`,
              visibility: scale === null ? "hidden" : undefined,
            }}
          >
            <StoryScreen story={story} screen={SCREEN} scale={1} />
            {/* The tube's dark edges. */}
            <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_36px_8px_var(--color-scrim)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
