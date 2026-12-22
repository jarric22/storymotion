"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { FeaturedStory } from "@/lib/story/featured";
import { EDITOR, EditorMock } from "./EditorMock";
import { AntennaMark } from "./Wordmark";

/** The laptop's screen edge (px) and base, at full size. */
const BEZEL = 10;
const BASE_H = 16;
/** The pinned stretch, in screens: the diagram, the TV becoming a laptop
 * with the editor on it, then the laptop folding back into the TV over
 * the last call. */
const LENGTH_SVH = 420;
/** The TV at the end, this much bigger than in the diagram. */
const END_SCALE = 1.3;

/** Where each part plays, in the pinned stretch's progress (0 to 1). */
const AT = {
  /** The diagram's heading, tiles and wires fade. */
  fade: [0.06, 0.16],
  /** The TV's screen grows into the laptop's. */
  grow: [0.14, 0.38],
  /** The editor shows, holds, and goes. */
  editorIn: [0.3, 0.38],
  editorOut: [0.58, 0.63],
  /** The laptop folds back into the TV. */
  fold: [0.6, 0.8],
  /** The last call. */
  cta: [0.8, 0.9],
};

/** The diagram's mark that shows: there's one per layout, one hidden. */
function visibleMark(root: HTMLElement | null): HTMLElement | null {
  const marks = root?.querySelectorAll<HTMLElement>("[data-tv-mark]") ?? [];
  return [...marks].find((m) => m.getClientRects().length > 0) ?? null;
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const span = (p: number, [a, b]: number[]) => clamp((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const lerpBox = (a: Box, b: Box, t: number): Box => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  w: lerp(a.w, b.w, t),
  h: lerp(a.h, b.h, t),
});

export interface Cta {
  href: string;
  label: string;
}

/**
 * How it works, parts 2 and 3 (DESIGN-SYSTEM.md → Landing → How it
 * works), from lg: the diagram (`children`, holding the mark as
 * `[data-tv-mark]` and its screen as `[data-tv-screen]`) pinned while the
 * page scrolls on; the sources, places and wires fade, the Antenna TV's
 * ears and lines fade and its screen grows into a laptop's (white line,
 * as the mark), a base slides in under it, and the editor shows on it
 * (`EditorMock`, the phone story open). Then it all folds back: the
 * editor and base go, the screen shrinks back into the TV, bigger and
 * centred, its ears and lines return, and the last call comes up under
 * it (`LastCall`). Driven by the scroll (no clock). Reduced motion: the
 * diagram, the laptop, then the last call, still.
 */
export function TvToLaptop({
  story,
  cta,
  children,
}: {
  story: FeaturedStory | null;
  cta: Cta;
  children: React.ReactNode;
}) {
  const reduced = usePrefersReducedMotion();
  const wrap = useRef<HTMLDivElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const frame = useRef<HTMLDivElement | null>(null);
  const copy = useRef<HTMLDivElement | null>(null);
  const screen = useRef<HTMLDivElement | null>(null);
  const base = useRef<HTMLDivElement | null>(null);
  const last = useRef<HTMLDivElement | null>(null);
  /** Relative to the stage: the TV's screen and mark in the diagram, the
   * laptop's screen (outer box), and the TV and mark at the end. */
  const [geo, setGeo] = useState<{
    tv: Box;
    mark: Box;
    laptop: Box;
    endTv: Box;
    endMark: Box;
    /** The base's width, against the screen's: narrower on phones, to
     * stay inside the window. */
    baseScale: number;
  } | null>(null);

  // Where things are, on load and whenever the window changes size.
  useLayoutEffect(() => {
    if (reduced) return;
    const measure = () => {
      const s = stage.current?.getBoundingClientRect();
      // The mark that shows (the diagram's side-by-side or standing one).
      const markEl = visibleMark(stage.current);
      const tvEl = markEl?.querySelector("[data-tv-screen]");
      if (!s || !markEl || !tvEl) return;
      const rel = (r: DOMRect): Box => ({
        x: r.left - s.left,
        y: r.top - s.top,
        w: r.width,
        h: r.height,
      });
      const mark = rel(markEl.getBoundingClientRect());
      // The TV's outline, to its stroke's outer edge (the screen box is its
      // centre line; the stroke is 9 units, 151 to the mark's height), so
      // the growing edge sits exactly on the mark's.
      const half = (4.5 * mark.h) / 151;
      const line = rel(tvEl.getBoundingClientRect());
      const tv = {
        x: line.x - half,
        y: line.y - half,
        w: line.w + 2 * half,
        h: line.h + 2 * half,
      };
      const innerW = Math.min(
        1000 - 2 * BEZEL,
        s.width * (s.width < 640 ? 0.86 : 0.84),
        (s.height * 0.72 - 2 * BEZEL) * (EDITOR.w / EDITOR.h)
      );
      const w = innerW + 2 * BEZEL;
      const h = (innerW * EDITOR.h) / EDITOR.w + 2 * BEZEL;
      // The TV at the end: bigger, centred, in the upper part of the
      // screen, the last call under it.
      const endMark: Box = {
        w: mark.w * END_SCALE,
        h: mark.h * END_SCALE,
        x: (s.width - mark.w * END_SCALE) / 2,
        y: s.height * 0.34 - (mark.h * END_SCALE) / 2,
      };
      setGeo({
        tv,
        mark,
        laptop: { x: (s.width - w) / 2, y: (s.height - h - BASE_H) / 2, w, h },
        endMark,
        baseScale: s.width < 640 ? 1.06 : 1.16,
        endTv: {
          x: endMark.x + (tv.x - mark.x) * END_SCALE,
          y: endMark.y + (tv.y - mark.y) * END_SCALE,
          w: tv.w * END_SCALE,
          h: tv.h * END_SCALE,
        },
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (stage.current) observer.observe(stage.current);
    return () => observer.disconnect();
  }, [reduced]);

  // The scroll moves it along: written straight to the elements, a frame
  // at a time, with no re-render.
  useEffect(() => {
    if (reduced || !geo) return;
    const markEl = visibleMark(stage.current);
    if (markEl) markEl.style.visibility = "hidden";
    let raf = 0;
    const apply = () => {
      raf = 0;
      const r = wrap.current?.getBoundingClientRect();
      if (!r) return;
      const p = clamp(-r.top / (r.height - window.innerHeight));
      const grow = ease(span(p, AT.grow));
      const fold = ease(span(p, AT.fold));
      const folding = fold > 0;
      // The mark's units (its viewBox is 151 tall), at either end.
      const unit = (folding ? geo.endMark.h : geo.mark.h) / 151;
      const tv = folding ? geo.endTv : geo.tv;
      const t = folding ? 1 - fold : grow;
      const box = lerpBox(tv, geo.laptop, t);

      if (layer.current) {
        layer.current.style.opacity = String(1 - span(p, AT.fade));
      }
      if (frame.current) {
        const f = frame.current.style;
        f.left = `${box.x}px`;
        f.top = `${box.y}px`;
        f.width = `${box.w}px`;
        f.height = `${box.h}px`;
        f.borderWidth = `${lerp(9 * unit, BEZEL, t)}px`;
        f.borderRadius = `${lerp(22.5 * unit, 14, t)}px`;
        // At rest it's the mark alone (its own outline): the frame shows
        // only while the screen is growing or shrinking.
        f.opacity = t > 0.002 ? "1" : "0";
      }
      if (copy.current) {
        // The mark's ears and lines: fading out as the screen grows; back
        // at the end, over the TV as it settles.
        const m = folding ? geo.endMark : geo.mark;
        const c = copy.current.style;
        c.left = `${m.x}px`;
        c.top = `${m.y}px`;
        c.fontSize = `${m.h / 1.87}px`;
        c.opacity = String(
          folding ? clamp((fold - 0.8) / 0.2) : 1 - clamp(grow / 0.2)
        );
      }
      if (screen.current) {
        screen.current.style.opacity = String(
          span(p, AT.editorIn) * (1 - span(p, AT.editorOut))
        );
      }
      if (base.current) {
        const b = folding ? 1 - clamp(fold / 0.3) : clamp((grow - 0.6) / 0.4);
        const s = base.current.style;
        s.opacity = String(b);
        s.transform = `translateX(-50%) scaleX(${lerp(0.6, 1, b)})`;
        s.top = `${box.y + box.h}px`;
        s.width = `${box.w * geo.baseScale}px`;
      }
      if (last.current) {
        const l = span(p, AT.cta);
        const s = last.current.style;
        s.opacity = String(l);
        s.transform = `translateY(${lerp(16, 0, l)}px)`;
        // Unseen, it can't be pressed or tabbed to.
        s.visibility = l > 0 ? "visible" : "hidden";
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(raf);
      if (markEl) markEl.style.visibility = "";
    };
  }, [reduced, geo]);

  // Reduced motion: the diagram, the laptop, then the last call, still.
  if (reduced) {
    return (
      <div className="mx-auto w-full max-w-[1200px] px-6 py-24 md:px-8">
        {children}
        {story && <StillLaptop story={story} />}
        <div className="mt-24 flex flex-col items-center gap-8 text-ink">
          <AntennaMark className="text-[88px]" />
          <LastCall cta={cta} />
        </div>
      </div>
    );
  }

  const innerW = geo ? geo.laptop.w - 2 * BEZEL : 0;
  return (
    <div ref={wrap} style={{ height: `${LENGTH_SVH}svh` }}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <div
          ref={stage}
          className="relative mx-auto h-full max-w-[1200px] px-6 md:px-8"
        >
          <div ref={layer} className="flex h-full flex-col justify-center">
            {children}
          </div>

          {geo && (
            <div aria-hidden className="pointer-events-none absolute inset-0">
              {/* The TV's screen, growing into the laptop's and back. */}
              <div
                ref={frame}
                className="absolute overflow-hidden border-ink bg-bg"
                style={{ borderStyle: "solid" }}
              >
                {story && (
                  <div
                    ref={screen}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                    style={{ opacity: 0 }}
                  >
                    <EditorMock story={story} width={innerW} />
                  </div>
                )}
              </div>
              {/* The mark itself over the screen: its ears and lines. */}
              <div ref={copy} className="absolute flex text-ink">
                {/* Its screen filled, as in the diagram: the wires run
                    into the set. */}
                <span
                  className="absolute bg-bg"
                  style={{
                    left: "0.05em",
                    top: "0.84em",
                    width: "1.39em",
                    height: "0.99em",
                    borderRadius: "0.22em",
                  }}
                />
                <AntennaMark className="relative" />
              </div>
              {/* The laptop's base. */}
              <div
                ref={base}
                className="absolute left-1/2 rounded-b-[10px] bg-ink"
                style={{ height: BASE_H, opacity: 0 }}
              />
            </div>
          )}

          {geo && (
            <div
              ref={last}
              className="absolute inset-x-6 flex justify-center md:inset-x-8"
              style={{
                top: geo.endMark.y + geo.endMark.h + 32,
                opacity: 0,
                visibility: "hidden",
              }}
            >
              <LastCall cta={cta} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** The page's last call, under the TV: a line, a note and the button. */
export function LastCall({ cta }: { cta: Cta }) {
  return (
    <div className="flex flex-col items-center text-center">
      <h2 className="type-display-cover text-balance text-ink lg:type-display-cover-wide">
        Pages worth <em>watching.</em>
      </h2>
      <p className="mt-4 type-essay text-ink-soft">Free during beta.</p>
      <Link
        href={cta.href}
        className={`mt-8 ${buttonClasses("accent", "page")}`}
      >
        {cta.label}
      </Link>
    </div>
  );
}

/** The laptop with the editor on it, still: its screen fitted to its
 * width, a base under it. Phones, and reduced motion. */
export function StillLaptop({ story }: { story: FeaturedStory }) {
  const box = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="mx-auto mt-16 w-full max-w-[860px]">
      <div
        ref={box}
        className="overflow-hidden rounded-[10px] border-[6px] border-ink bg-bg md:rounded-[14px] md:border-[10px]"
      >
        {width > 0 && <EditorMock story={story} width={width} />}
      </div>
      <div className="relative left-1/2 h-2.5 w-[116%] -translate-x-1/2 rounded-b-[8px] bg-ink md:h-4" />
    </div>
  );
}
