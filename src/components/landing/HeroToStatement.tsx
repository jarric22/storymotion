"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/** In screens, from when the hero is pinned: the hero fades over… */
const HERO_OUT = [0.25, 0.75];
/** …the statement fades in over it… */
const STATEMENT_IN = [0.35, 0.9];
/** …its channel change is cued from here (`data-statement-cue`)… */
const CUE_AT = 0.85;
/** …and it holds this long after it's in, then scrolls on. */
const LENGTH = 1.4;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const span = (t: number, [a, b]: number[]) => clamp((t - a) / (b - a));

/**
 * The landing page's hero, then the statement fading in over it in the
 * same place (DESIGN-SYSTEM.md → Landing → From the hero to the
 * statement). The hero scrolls until its foot reaches the foot of the
 * window (at once on desktop, where it's a screen tall; on phones it's
 * taller), then it's pinned while the page scrolls on: it fades, the
 * statement fades in over it, its channel change is cued, and it holds
 * a while, then scrolls on. Driven by the scroll (written straight to the
 * elements, a frame at a time). Reduced motion: one after the other.
 */
export function HeroToStatement({
  hero,
  statement,
}: {
  hero: React.ReactNode;
  statement: React.ReactNode;
}) {
  const reduced = usePrefersReducedMotion();
  const wrap = useRef<HTMLDivElement | null>(null);
  const pin = useRef<HTMLDivElement | null>(null);
  const heroLayer = useRef<HTMLDivElement | null>(null);
  const over = useRef<HTMLDivElement | null>(null);
  const cue = useRef<HTMLDivElement | null>(null);
  const snap = useRef<HTMLDivElement | null>(null);
  /** The hero's height and the window's, in px. */
  const [size, setSize] = useState<{ hero: number; vh: number } | null>(null);

  useLayoutEffect(() => {
    if (reduced) return;
    const measure = () => {
      const el = heroLayer.current;
      if (el) setSize({ hero: el.offsetHeight, vh: window.innerHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (heroLayer.current) observer.observe(heroLayer.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [reduced]);

  useLayoutEffect(() => {
    if (reduced || !size) return;
    const { hero, vh } = size;
    /** When the hero's foot meets the window's, and it's pinned. */
    const pinAt = Math.max(0, hero - vh);
    if (wrap.current) wrap.current.style.height = `${hero + LENGTH * vh}px`;
    if (pin.current) pin.current.style.top = `${Math.min(0, vh - hero)}px`;
    if (cue.current) cue.current.style.top = `${pinAt + CUE_AT * vh}px`;
    if (snap.current) snap.current.style.top = `${pinAt + vh}px`;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const t = (window.scrollY - pinAt) / vh;
      if (heroLayer.current) {
        heroLayer.current.style.opacity = String(1 - span(t, HERO_OUT));
      }
      if (over.current) {
        over.current.style.opacity = String(span(t, STATEMENT_IN));
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(raf);
    };
  }, [reduced, size]);

  if (reduced) {
    return (
      <>
        {hero}
        {statement}
      </>
    );
  }

  return (
    <div ref={wrap} className="relative">
      {/* The stretch where the statement is in: its channel change plays
          as this reaches the top of the window. */}
      <div
        ref={cue}
        aria-hidden
        data-statement-cue
        className="pointer-events-none absolute inset-x-0 bottom-0"
      />
      {/* Snaps (from md) to the statement, faded in. */}
      <div
        ref={snap}
        aria-hidden
        className="pointer-events-none absolute left-0 hidden h-px w-px snap-start md:block"
      />
      <div ref={pin} className="sticky">
        <div ref={heroLayer}>{hero}</div>
        {/* Over the window while pinned (the hero's foot). */}
        <div
          ref={over}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-svh"
          style={{ opacity: 0 }}
        >
          {statement}
        </div>
      </div>
    </div>
  );
}
