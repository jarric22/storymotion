"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { TV_TO_LAST_CALL_SVH } from "./constants";
import { useSceneChain } from "./SceneChain";
import { AntennaMark } from "./Wordmark";

/** The pinned stretch, in screens: the diagram, then the TV gliding to
 * the centre over the last call. */
const LENGTH_SVH = TV_TO_LAST_CALL_SVH;
/** The TV at the end, this much bigger than in the diagram. */
const END_SCALE = 1.3;

/** Where each part plays, in the pinned stretch's progress (0 to 1). */
const AT = {
  /** The diagram's heading, tiles and wires fade. */
  fade: [0.12, 0.38],
  /** The TV glides to the centre, growing. */
  move: [0.22, 0.68],
  /** The last call. */
  cta: [0.62, 0.84],
};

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

/** The diagram's mark that shows: there's one per layout, one hidden. */
function visibleMark(root: HTMLElement | null): HTMLElement | null {
  const marks = root?.querySelectorAll<HTMLElement>("[data-tv-mark]") ?? [];
  return [...marks].find((m) => m.getClientRects().length > 0) ?? null;
}

export interface Cta {
  href: string;
  label: string;
}

/**
 * How it works, then the last call (DESIGN-SYSTEM.md → Landing → How it
 * works): the diagram (`children`, holding its mark as `[data-tv-mark]`,
 * one per layout) pinned while the page scrolls on; the sources, places
 * and wires fade, the Antenna TV glides from the diagram to the centre of
 * the screen, growing, and the last call comes up under it (`LastCall`).
 * Driven by the scroll (no clock). Reduced motion: the diagram, then the
 * mark and the last call, still.
 */
export function TvToLastCall({
  cta,
  children,
}: {
  cta: Cta;
  children: React.ReactNode;
}) {
  const reduced = usePrefersReducedMotion();
  /** In a scene chain (`SceneChain`), which pins it and hands it its
   * progress; else it pins itself. */
  const chain = useSceneChain();
  const wrap = useRef<HTMLDivElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const copy = useRef<HTMLDivElement | null>(null);
  const last = useRef<HTMLDivElement | null>(null);
  /** Relative to the stage: the mark in the diagram, and at the end. */
  const [geo, setGeo] = useState<{ mark: Box; end: Box } | null>(null);
  /** The diagram and the last call fit a screen (pinned). A screen too
   * short for them (a phone on its side) gets the still layout, and the
   * window's size then: it tries again only once the window is bigger
   * (not on every resize: a phone's toolbar coming and going is one). */
  const [tooSmall, setTooSmall] = useState<{ w: number; h: number } | null>(
    null
  );
  const fits = !tooSmall;
  const still = reduced || !fits;

  // Still: try pinning again when the window has grown past where it
  // didn't fit (40px either way).
  useEffect(() => {
    if (!tooSmall) return;
    const retry = () => {
      if (
        window.innerHeight > tooSmall.h + 40 ||
        Math.abs(window.innerWidth - tooSmall.w) > 40
      ) {
        setTooSmall(null);
      }
    };
    window.addEventListener("resize", retry);
    return () => window.removeEventListener("resize", retry);
  }, [tooSmall]);

  // In a chain: no scrolling of its own while it's still.
  useEffect(() => {
    chain?.setMoving(!still);
  }, [chain, still]);

  // Where things are: on load, once the fonts are in, and whenever the
  // window or the diagram or the last call changes size.
  useLayoutEffect(() => {
    if (still) return;
    const measure = () => {
      const s = stage.current?.getBoundingClientRect();
      const markEl = visibleMark(stage.current);
      const content = layer.current?.firstElementChild as HTMLElement | null;
      const callH = last.current?.offsetHeight ?? 0;
      if (!s || !markEl || !content) return;
      const r = markEl.getBoundingClientRect();
      const mark = {
        x: r.left - s.left,
        y: r.top - s.top,
        w: r.width,
        h: r.height,
      };
      const w = mark.w * END_SCALE;
      const h = mark.h * END_SCALE;
      // The TV a third of the way down, pulled up if the last call (32px
      // under it, 24px clear of the foot) wouldn't fit under it.
      const room = s.height - 24 - callH - 32 - h;
      const y = Math.min(s.height * 0.34 - h / 2, room);
      if (content.offsetHeight > s.height || y < 16) {
        setTooSmall({ w: window.innerWidth, h: window.innerHeight });
        return;
      }
      setGeo({ mark, end: { w, h, x: (s.width - w) / 2, y } });
    };
    measure();
    let live = true;
    void document.fonts?.ready.then(() => live && measure());
    const observer = new ResizeObserver(measure);
    for (const el of [
      stage.current,
      layer.current?.firstElementChild,
      last.current,
    ]) {
      if (el) observer.observe(el);
    }
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [still]);

  // The scroll moves it along: written straight to the elements, a frame
  // at a time, with no re-render. Placed before the first paint, so the
  // TV never shows twice or out of place.
  useLayoutEffect(() => {
    if (still || !geo) return;
    const markEl = visibleMark(stage.current);
    if (markEl) markEl.style.visibility = "hidden";
    const draw = (p: number) => {
      const m = ease(span(p, AT.move));
      if (layer.current) {
        layer.current.style.opacity = String(1 - span(p, AT.fade));
      }
      if (copy.current) {
        const c = copy.current.style;
        c.left = `${lerp(geo.mark.x, geo.end.x, m)}px`;
        c.top = `${lerp(geo.mark.y, geo.end.y, m)}px`;
        c.fontSize = `${lerp(geo.mark.h, geo.end.h, m) / 1.87}px`;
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
    if (chain) {
      // Hears the scene's progress, the latest at once: a re-measure
      // never snaps it back to the start.
      const stop = chain.onProgress(draw);
      return () => {
        stop();
        if (markEl) markEl.style.visibility = "";
      };
    }
    let raf = 0;
    const apply = () => {
      raf = 0;
      const r = wrap.current?.getBoundingClientRect();
      if (!r) return;
      draw(clamp(-r.top / (r.height - window.innerHeight)));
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
  }, [still, geo, chain]);

  // Reduced motion, or a screen too short: the diagram, then the mark and
  // the last call, still.
  if (still) {
    return (
      <div className="mx-auto w-full max-w-[1200px] px-6 py-24 md:px-8">
        {children}
        <div className="mt-24 flex flex-col items-center gap-8 text-ink">
          <AntennaMark className="text-[88px]" />
          <LastCall cta={cta} />
        </div>
      </div>
    );
  }

  return (
    <div ref={wrap} style={chain ? undefined : { height: `${LENGTH_SVH}svh` }}>
      <div
        className={`h-svh overflow-hidden ${chain ? "relative" : "sticky top-0"}`}
      >
        <div
          ref={stage}
          className="relative mx-auto h-full max-w-[1200px] px-6 md:px-8"
        >
          <div ref={layer} className="flex h-full flex-col justify-center">
            {children}
          </div>

          {geo && (
            // The mark, gliding from the diagram to the centre; its screen
            // filled, as in the diagram, so the wires run into the set.
            // Starts where the diagram's mark is.
            <div
              ref={copy}
              aria-hidden
              className="pointer-events-none absolute flex text-ink"
              style={{
                left: geo.mark.x,
                top: geo.mark.y,
                fontSize: geo.mark.h / 1.87,
              }}
            >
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
          )}
          {/* The last call: always there (hidden until its turn), so its
              height is known before the TV's end is placed. */}
          <div
            ref={last}
            className="absolute inset-x-6 flex justify-center md:inset-x-8"
            style={{
              top: geo ? geo.end.y + geo.end.h + 32 : 0,
              opacity: 0,
              visibility: "hidden",
            }}
          >
            <LastCall cta={cta} />
          </div>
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
