"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { FeaturedStory } from "@/lib/story/featured";
import { EDITOR, EditorMock } from "./EditorMock";
import { AntennaMark } from "./Wordmark";

/** The laptop's screen edge (px) and base, at the end. */
const BEZEL = 10;
const BASE_H = 16;
/** The pinned stretch, in screens: the diagram, then the TV becoming a
 * laptop, then the editor on it. */
const LENGTH_SVH = 300;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * How it works, part 2 (DESIGN-SYSTEM.md → Landing → How it works), from
 * lg: the diagram (`children`, holding the mark as `[data-tv-mark]` and its
 * screen as `[data-tv-screen]`) pinned while the page scrolls on; the
 * sources, places and wires fade, the Antenna TV's ears and lines fade
 * and its screen grows into a laptop's (white line, as the mark), a base
 * slides in under it, and the editor shows on it (`EditorMock`, the phone
 * story open). Driven by the scroll (no clock). Reduced motion: the
 * diagram, then the laptop under it, still.
 */
export function TvToLaptop({
  story,
  children,
}: {
  story: FeaturedStory | null;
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
  /** The laptop at the end (its screen's outer box), and where the TV and
   * its mark start, relative to the stage. */
  const [geo, setGeo] = useState<{
    tv: Box;
    mark: Box;
    end: Box;
  } | null>(null);

  // Where things are, on load and whenever the window changes size.
  useLayoutEffect(() => {
    if (reduced) return;
    const measure = () => {
      const s = stage.current?.getBoundingClientRect();
      const markEl = stage.current?.querySelector("[data-tv-mark]");
      const tvEl = stage.current?.querySelector("[data-tv-screen]");
      if (!s || !markEl || !tvEl) return;
      const rel = (r: DOMRect): Box => ({
        x: r.left - s.left,
        y: r.top - s.top,
        w: r.width,
        h: r.height,
      });
      const innerW = Math.min(
        1000 - 2 * BEZEL,
        s.width * 0.84,
        (s.height * 0.72 - 2 * BEZEL) * (EDITOR.w / EDITOR.h)
      );
      const w = innerW + 2 * BEZEL;
      const h = (innerW * EDITOR.h) / EDITOR.w + 2 * BEZEL;
      setGeo({
        tv: rel(tvEl.getBoundingClientRect()),
        mark: rel(markEl.getBoundingClientRect()),
        end: {
          x: (s.width - w) / 2,
          y: (s.height - h - BASE_H) / 2,
          w,
          h,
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
    const markEl = stage.current?.querySelector<HTMLElement>("[data-tv-mark]");
    if (markEl) markEl.style.visibility = "hidden";
    let raf = 0;
    const apply = () => {
      raf = 0;
      const r = wrap.current?.getBoundingClientRect();
      if (!r) return;
      const p = clamp(-r.top / (r.height - window.innerHeight));
      const fade = clamp((p - 0.1) / 0.18);
      const m = ease(clamp((p - 0.22) / 0.38));
      const { tv, end } = geo;
      // The mark's units: its viewBox is 151 tall.
      const unit = geo.mark.h / 151;
      if (layer.current) layer.current.style.opacity = String(1 - fade);
      if (frame.current) {
        const f = frame.current.style;
        f.left = `${lerp(tv.x, end.x, m)}px`;
        f.top = `${lerp(tv.y, end.y, m)}px`;
        f.width = `${lerp(tv.w, end.w, m)}px`;
        f.height = `${lerp(tv.h, end.h, m)}px`;
        f.borderWidth = `${lerp(9 * unit, BEZEL, m)}px`;
        f.borderRadius = `${lerp(18 * unit, 14, m)}px`;
      }
      if (copy.current) copy.current.style.opacity = String(1 - clamp(m / 0.2));
      if (screen.current) {
        screen.current.style.opacity = String(clamp((p - 0.45) / 0.15));
      }
      if (base.current) {
        const b = clamp((m - 0.6) / 0.4);
        base.current.style.opacity = String(b);
        base.current.style.transform = `translateX(-50%) scaleX(${lerp(0.6, 1, b)})`;
        base.current.style.top = `${lerp(tv.y + tv.h, end.y + end.h, m)}px`;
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

  // Reduced motion: the diagram, then the laptop, still.
  if (reduced) {
    return (
      <div className="mx-auto w-full max-w-[1200px] px-8 py-24">
        {children}
        {story && <StillLaptop story={story} />}
      </div>
    );
  }

  const innerW = geo ? geo.end.w - 2 * BEZEL : 0;
  return (
    <div ref={wrap} style={{ height: `${LENGTH_SVH}svh` }}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <div
          ref={stage}
          className="relative mx-auto h-full max-w-[1200px] px-8"
        >
          <div ref={layer} className="flex h-full flex-col justify-center">
            {children}
          </div>

          {geo && story && (
            <div aria-hidden className="pointer-events-none absolute inset-0">
              {/* The TV's screen, growing into the laptop's. */}
              <div
                ref={frame}
                className="absolute overflow-hidden border-ink bg-bg"
                style={{ borderStyle: "solid" }}
              >
                <div
                  ref={screen}
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                  style={{ opacity: 0 }}
                >
                  <EditorMock story={story} width={innerW} />
                </div>
              </div>
              {/* The mark itself, over the screen at the start: its ears
                  and lines fade as the screen grows. */}
              <div
                ref={copy}
                className="absolute flex text-ink"
                style={{
                  left: geo.mark.x,
                  top: geo.mark.y,
                  fontSize: geo.mark.h / 1.87,
                }}
              >
                <AntennaMark />
              </div>
              {/* The laptop's base. */}
              <div
                ref={base}
                className="absolute left-1/2 rounded-b-[10px] bg-ink"
                style={{
                  width: geo.end.w * 1.16,
                  height: BASE_H,
                  opacity: 0,
                }}
              />
            </div>
          )}
        </div>
      </div>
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
        className="overflow-hidden rounded-[10px] border-[6px] border-ink bg-bg md:border-[10px] md:rounded-[14px]"
      >
        {width > 0 && <EditorMock story={story} width={width} />}
      </div>
      <div className="relative left-1/2 h-2.5 w-[116%] -translate-x-1/2 rounded-b-[8px] bg-ink md:h-4" />
    </div>
  );
}
