"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { AntennaMark } from "./Wordmark";

/** The pinned stretch, in screens: the diagram, then the TV gliding to
 * the centre over the last call. */
const LENGTH_SVH = 220;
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
  const wrap = useRef<HTMLDivElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const copy = useRef<HTMLDivElement | null>(null);
  const last = useRef<HTMLDivElement | null>(null);
  /** Relative to the stage: the mark in the diagram, and at the end. */
  const [geo, setGeo] = useState<{ mark: Box; end: Box } | null>(null);

  // Where things are, on load and whenever the window changes size.
  useLayoutEffect(() => {
    if (reduced) return;
    const measure = () => {
      const s = stage.current?.getBoundingClientRect();
      const markEl = visibleMark(stage.current);
      if (!s || !markEl) return;
      const r = markEl.getBoundingClientRect();
      const mark = {
        x: r.left - s.left,
        y: r.top - s.top,
        w: r.width,
        h: r.height,
      };
      const w = mark.w * END_SCALE;
      const h = mark.h * END_SCALE;
      setGeo({
        mark,
        end: { w, h, x: (s.width - w) / 2, y: s.height * 0.34 - h / 2 },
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

  // Reduced motion: the diagram, then the mark and the last call, still.
  if (reduced) {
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
            <>
              {/* The mark, gliding from the diagram to the centre; its
                  screen filled, as in the diagram, so the wires run into
                  the set. */}
              <div
                ref={copy}
                aria-hidden
                className="pointer-events-none absolute flex text-ink"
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
              <div
                ref={last}
                className="absolute inset-x-6 flex justify-center md:inset-x-8"
                style={{
                  top: geo.end.y + geo.end.h + 32,
                  opacity: 0,
                  visibility: "hidden",
                }}
              >
                <LastCall cta={cta} />
              </div>
            </>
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
