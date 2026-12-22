"use client";

import { useEffect, useRef, useState } from "react";
import { ColorBars } from "@/components/ui/ColorBars";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { TvStatic } from "./TvStatic";

/** When each part comes in, in ms from the section coming into view. */
const AT = {
  /** The channel changes: a flash of static… */
  static: 1200,
  /** …then the colour bars… */
  bars: 1350,
  /** …then "You're a writer." cuts in beneath. */
  writer: 1400,
};

/** How much of the section shows before it plays. */
const SHOWING = 0.45;

type Stage = "waiting" | "said" | "static" | "bars" | "writer";
const ORDER: Stage[] = ["waiting", "said", "static", "bars", "writer"];

/**
 * The landing page's second screen (DESIGN-SYSTEM.md → Landing → The
 * statement): "You're not a content creator." fades in, the channel
 * changes (static, then the bars, as on the phone) and "You're a writer."
 * cuts in, huge. Each time it comes into view (reset once it's
 * wholly out of view). Reduced motion: all of it at
 * once, no static.
 */
export function WriterStatement() {
  const ref = useRef<HTMLElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const [stage, setStage] = useState<Stage>("waiting");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    let played = false;
    const clear = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Gone from view entirely: reset, so it plays again next time.
        if (!entry.isIntersecting) {
          if (played) {
            clear();
            played = false;
            setStage("waiting");
          }
          return;
        }
        // Mostly in view, and not already playing: play it.
        if (played || entry.intersectionRatio < SHOWING) return;
        played = true;
        setStage("said");
        timers = [
          setTimeout(() => setStage("static"), AT.static),
          setTimeout(() => setStage("bars"), AT.bars),
          setTimeout(() => setStage("writer"), AT.writer),
        ];
      },
      { threshold: [0, SHOWING] }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      clear();
    };
  }, []);

  const past = (s: Stage) =>
    reduced || ORDER.indexOf(stage) >= ORDER.indexOf(s);

  return (
    <section
      ref={ref}
      aria-label="You're not a content creator. You're a writer."
      className="relative flex min-h-svh items-center overflow-hidden"
    >
      {/* Rises into place as it scrolls in, and on up as it leaves
          (`scrolly-through`). */}
      <div className="scrolly-through relative mx-auto w-full max-w-[1200px] px-6 py-24 md:px-8">
        <p
          className={`type-statement-lead text-ink-muted transition-[opacity,translate] duration-700 ease-out motion-reduce:transition-none ${past("said") ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
        >
          You&rsquo;re not a content creator.
        </p>
        <p
          className={`mt-3 type-display-statement text-ink md:mt-5 ${past("writer") ? "opacity-100" : "opacity-0"}`}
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
