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
    // From md the statement fades in over the pinned hero: it's always "in
    // view" there, so it plays when the page's cue (the stretch where it's
    // faded in) reaches the top of the window. Else, as it comes into view.
    const cue = window.matchMedia("(min-width: 768px)").matches
      ? document.querySelector("[data-statement-cue]")
      : null;
    const needs = cue ? 0 : SHOWING;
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
        if (played || entry.intersectionRatio < needs) return;
        played = true;
        setStage("said");
        timers = [
          setTimeout(() => setStage("static"), AT.static),
          setTimeout(() => setStage("bars"), AT.bars),
          setTimeout(() => setStage("writer"), AT.writer),
        ];
      },
      cue
        ? { rootMargin: "0px 0px -99% 0px", threshold: 0 }
        : { threshold: [0, SHOWING] }
    );
    observer.observe(cue ?? el);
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
      className="flex min-h-svh snap-start items-center p-3 md:snap-align-none md:items-stretch md:p-6"
    >
      {/* A TV's screen: soft corners, a quiet edge and the tube's dark
          vignette; the channel change plays inside it. */}
      {/* On phones a landscape screen (4:3), centred; from md, the whole
          window. */}
      <div className="relative flex aspect-[4/3] w-full items-center overflow-hidden rounded-[clamp(24px,4.5vw,64px)] border border-border-strong shadow-[inset_0_0_80px_var(--color-scrim)] md:aspect-auto md:flex-1 md:shadow-[inset_0_0_160px_var(--color-scrim)]">
        {/* Rises into place as it scrolls in, and on up as it leaves
            (`scrolly-through`). */}
        <div className="scrolly-through relative mx-auto w-fit max-w-[1200px] px-6 py-8 md:px-8 md:py-24">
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
      </div>
    </section>
  );
}
