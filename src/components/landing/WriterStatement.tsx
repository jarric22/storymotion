"use client";

import { useEffect, useRef, useState } from "react";
import { ColorBars } from "@/components/ui/ColorBars";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { TvStatic } from "./TvStatic";

/** When each part comes in, in ms from the section coming into view. */
const AT = {
  /** "content creator" is struck through by the colour bars. */
  strike: 900,
  /** The channel changes: a flash of static… */
  static: 1700,
  /** …then the colour bars… */
  bars: 1850,
  /** …then "You're a writer." cuts in beneath. */
  writer: 1900,
};

type Stage = "waiting" | "said" | "struck" | "static" | "bars" | "writer";

/**
 * The landing page's second screen (DESIGN-SYSTEM.md → Landing → The
 * statement): "You're not a content creator." fades in, "content creator"
 * is struck through by the seven colour bars, the channel changes (static,
 * then the bars, as on the phone) and "You're a writer." cuts in, huge.
 * Once, as it comes into view. Reduced motion: all of it at once, no
 * static.
 */
export function WriterStatement() {
  const ref = useRef<HTMLElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const [stage, setStage] = useState<Stage>("waiting");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setStage("said");
        timers.push(
          setTimeout(() => setStage("struck"), AT.strike),
          setTimeout(() => setStage("static"), AT.static),
          setTimeout(() => setStage("bars"), AT.bars),
          setTimeout(() => setStage("writer"), AT.writer)
        );
      },
      { threshold: 0.45 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      timers.forEach(clearTimeout);
    };
  }, []);

  const order: Stage[] = [
    "waiting",
    "said",
    "struck",
    "static",
    "bars",
    "writer",
  ];
  const past = (s: Stage) =>
    reduced || order.indexOf(stage) >= order.indexOf(s);

  return (
    <section
      ref={ref}
      aria-label="You're not a content creator. You're a writer."
      className="relative flex min-h-svh items-center overflow-hidden border-t border-border"
    >
      {/* A screen's scanlines and slow rolling band, as on No signal. */}
      <div aria-hidden className="no-signal-scanlines absolute inset-0" />
      <div
        aria-hidden
        className="no-signal-roll absolute inset-x-0 top-0 h-1/3"
      />

      <div className="relative mx-auto w-full max-w-[1200px] px-6 py-24 md:px-8">
        {/* A div, not a p: the colour bars inside are a div. */}
        <div
          className={`type-display-statement-lead text-ink-muted transition-[opacity,translate] duration-700 ease-out motion-reduce:transition-none ${past("said") ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
        >
          You&rsquo;re not a{" "}
          <span className="relative inline-block whitespace-nowrap">
            content creator
            {/* The colour bars strike it through, left to right. */}
            <span
              aria-hidden
              className={`absolute inset-x-[-0.04em] top-[55%] -translate-y-1/2 origin-left transition-transform duration-500 ease-out motion-reduce:transition-none ${past("struck") ? "scale-x-100" : "scale-x-0"}`}
            >
              <ColorBars className="h-[0.09em]" />
            </span>
          </span>
          .
        </div>
        <p
          className={`mt-4 type-display-statement text-ink md:mt-6 ${past("writer") ? "opacity-100" : "opacity-0"}`}
        >
          You&rsquo;re a <em>writer.</em>
        </p>
      </div>

      {/* The channel change, over the whole screen. */}
      {!reduced && (
        <>
          <TvStatic on={stage === "static"} />
          {stage === "bars" && (
            <div aria-hidden className="absolute inset-0 flex">
              <ColorBars className="h-full!" />
            </div>
          )}
        </>
      )}
    </section>
  );
}
