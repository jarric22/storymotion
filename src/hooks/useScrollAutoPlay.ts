"use client";

import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { MOTION } from "@/lib/story/motion";
import {
  type Breather,
  type Glide,
  type Mark,
  type MarkKind,
  type Segment,
  glideAt,
  rate,
  scrollTimeline,
  segmentAt,
} from "@/lib/story/scroll-autoplay";

/**
 * playing: scrolling on its own. held: the reader has it (a finger or the
 * mouse down, or scrolling themselves); it carries on once they let go.
 * paused: the reader pressed pause; only play resumes. ended: the end card
 * is in.
 */
export type AutoPlayState = "playing" | "held" | "paused" | "ended";

/** Keys that scroll the page: pressing one hands it to the reader. */
const SCROLL_KEYS = new Set([
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  "Home",
  "End",
  " ",
]);

/** The page has stopped once no scroll has come for this long (ms). */
const STILL_MS = 90;
/** After scrolling back (or a drag let go of), how long the page stays
 * still before it carries on (ms): time to re-read. */
const RESUME_MS = 500;
/** Carrying on after a flick forward: at most this × reading speed. */
const CARRY = 3;
/** The longest step one frame may take (s): a hidden tab never jumps. */
const MAX_STEP = 0.05;

interface Options {
  /** Reading, and the story auto-plays. */
  enabled: boolean;
  /** Start as soon as it's enabled (off with reduced motion). */
  autoStart: boolean;
  desktop: boolean;
  /** The essay, whose paragraphs (`data-auto`) set the timing. */
  article: RefObject<HTMLElement | null>;
  /** The box that scrolls, when it isn't the window (as `useScrollScenes`). */
  container?: RefObject<HTMLElement | null>;
  /** Re-apply the scroll engine (photos, fades) after each step. */
  onMove: () => void;
  /** The reader's speed: 1, or faster (1.5). Every stretch is quicker. */
  speed: number;
}

/**
 * Scroll auto-play (DESIGN-SYSTEM.md → Story reader (Scroll)): the page
 * scrolls on its own, a little each frame, each stretch at the speed its
 * timeline gives (`scrollTimeline()`): paragraphs at reading pace, open
 * stretches (a scene's break) in one smooth glide, every change eased.
 *
 * It's ordinary scrolling, so the reader can take it at any time: a finger
 * or the mouse down holds it, and dragging, the wheel or a scroll key moves
 * it. One rule brings it back: once they let go and the page stops, it
 * carries on, from the speed it was going if that was forward, else (they
 * scrolled back to re-read) after a moment, from still. Only the pause
 * button stops it.
 */
export function useScrollAutoPlay(options: Options) {
  const opts = useRef(options);
  useEffect(() => {
    opts.current = options;
  });
  const [state, setState] = useState<AutoPlayState>("paused");
  /** The running engine's controls. */
  const control = useRef<{ toggle: () => void } | null>(null);

  const { enabled, article, container } = options;
  useEffect(() => {
    const el = article.current;
    if (!enabled || !el) return;
    const box = container?.current ?? null;

    let mode: AutoPlayState = "paused";
    const set = (next: AutoPlayState) => {
      mode = next;
      setState(next);
    };

    /** Where auto-play has the page: kept to the fraction, as the browser
     * may round the scroll position it's given. */
    let pos = 0;
    /** Speed (px/s), eased toward the timeline's. */
    let speed = 0;
    let frame = 0;
    let last = 0;
    let segments: Segment[] = [];
    let breathers: Breather[] = [];
    let measured = false;
    let end = 0;
    /** Crossing an open stretch: one eased move, `t` seconds in. */
    let glide: (Glide & { t: number }) | null = null;
    /** The speed the current glide was set at. */
    let factor = opts.current.speed;
    /** When it last started from still: it eases in over `startMs`. */
    let rampFrom = 0;
    /** Opening: the first lines rise to the reading line at the first
     * paragraph's own pace (no glide) until the page reaches here. */
    let settleTo = 0;
    /** A finger or the mouse is down. */
    let down = false;
    /** The reader's own scrolling: the last position, and its speed. */
    let lastScroll = { y: 0, t: 0 };
    let flick = 0;
    /** Carries on once the page has stopped. */
    let resume = 0;

    const scrollPos = () => (box ? box.scrollTop : window.scrollY);
    const scrollTo = (y: number) => (box ?? window).scrollTo(0, y);
    const viewport = () => (box ? box.clientHeight : window.innerHeight);

    /** The timeline, from where everything sits now. */
    const measure = () => {
      measured = true;
      // Things moved: a glide under way starts again from where it is.
      glide = null;
      const vh = viewport();
      const rect = el.getBoundingClientRect();
      // Undo a DeviceFrame's scale: every number in the screen's own px.
      const ratio = el.offsetHeight ? rect.height / el.offsetHeight : 1;
      const origin = box?.getBoundingClientRect().top ?? 0;
      // The essay's top in the scroll content.
      const top = (rect.top - origin) / ratio + scrollPos();
      const line =
        vh *
        (opts.current.desktop
          ? MOTION.scrollAutoPlay.lineDesktop
          : MOTION.scrollAutoPlay.linePhone);
      const at = (node: Element) =>
        top + (node.getBoundingClientRect().top - rect.top) / ratio - line;
      const marks: Mark[] = [];
      for (const node of el.querySelectorAll<HTMLElement>("[data-auto]")) {
        marks.push({
          at: at(node),
          height: node.getBoundingClientRect().height / ratio,
          kind: node.dataset.auto as MarkKind,
          words: Number(node.dataset.words ?? 0),
        });
      }
      breathers = [];
      for (const node of el.querySelectorAll<HTMLElement>("[data-breather]")) {
        breathers.push({ at: at(node), ms: Number(node.dataset.breather) });
      }
      const scrollHeight = box
        ? box.scrollHeight
        : document.documentElement.scrollHeight;
      end = Math.max(0, scrollHeight - vh);
      segments = scrollTimeline({ marks, breathers, end, vh });
    };

    /** The reading speed (px/s) where the page is, at the reader's speed. */
    const readingSpeed = () => {
      const seg = segmentAt(segments, scrollPos());
      return (seg ? rate(seg) : 0) * opts.current.speed;
    };

    const halt = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      glide = null;
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = last ? Math.min(MAX_STEP, (now - last) / 1000) : 0;
      last = now;
      if (!measured) measure();
      const f = opts.current.speed;
      // A new speed mid-glide: glide again from here, at the new speed.
      if (f !== factor) {
        factor = f;
        glide = null;
      }
      if (settleTo && pos >= settleTo) settleTo = 0;
      // Reaching an open stretch: cross it in one glide, from the speed
      // the page has to the next paragraph's (to a stop at the end card).
      if (!glide && !settleTo) {
        const seg = segmentAt(segments, pos);
        if (seg?.glide && seg.to - pos > 1) {
          const next = segments[segments.indexOf(seg) + 1];
          const d = seg.to - pos;
          // Joined partway (carrying on): the time that's left of it.
          let T = ((seg.ms / 1000 / f) * d) / (seg.to - seg.from);
          // Speeds the curve can meet without overshooting (and pausing at
          // the far end): coming in fast (a flick carried on), it crosses
          // sooner; arriving, no faster than it can slow to.
          if (speed * T > 3 * d) T = (3 * d) / speed;
          glide = {
            p0: pos,
            p1: seg.to,
            v0: speed,
            v1: Math.min(next ? rate(next) * f : 0, (3 * d) / T),
            T,
            t: 0,
          };
        }
      }
      if (glide) {
        glide.t += dt;
        const at = glideAt(glide, glide.t);
        speed = at.v;
        pos = at.p;
        if (glide.t >= glide.T) glide = null;
      } else {
        // Through paragraphs, each at its own speed, changes eased. Look
        // ahead by the easing's lag, so the page slows into a slower
        // paragraph rather than past it. Settling in at the opening: the
        // first paragraph's pace.
        const tau = MOTION.scrollAutoPlay.easeMs / 3000;
        const here = segmentAt(segments, settleTo || pos);
        const ahead = settleTo ? here : segmentAt(segments, pos + speed * tau);
        const target =
          (ahead && !ahead.glide ? rate(ahead) : here ? rate(here) : 0) * f;
        speed += (target - speed) * (1 - Math.exp(-dt / tau));
        // From still, it eases in: slow, then reading pace.
        const ramp = rampFrom
          ? Math.min(1, (now - rampFrom) / MOTION.scrollAutoPlay.startMs)
          : 1;
        if (ramp >= 1) rampFrom = 0;
        pos += speed * dt * ramp * ramp * (3 - 2 * ramp);
      }
      pos = Math.min(end, pos);
      scrollTo(pos);
      opts.current.onMove();
      if (pos >= end - 0.5) {
        halt();
        set("ended");
      }
    };

    /** Scroll on its own from where the page is, at `from` px/s (a flick's
     * speed, carried on; else from still, easing in). */
    const play = (from = 0) => {
      clearTimeout(resume);
      pos = scrollPos();
      speed = from;
      rampFrom = from ? 0 : performance.now();
      last = 0;
      set("playing");
      if (!frame) frame = requestAnimationFrame(tick);
    };

    // ---- The reader.
    /** The reader takes the page: a finger down, the wheel, a key. */
    const take = () => {
      if (mode === "playing") {
        halt();
        set("held");
      }
    };
    /**
     * The one rule for carrying on, once the reader has let go and the page
     * has stopped (no scroll for `STILL_MS`): going forward right up to the
     * stop, straight away, at the speed it was going (at most `CARRY` ×
     * reading speed), easing back to reading pace; otherwise (scrolled back
     * to re-read, a drag held still) after `RESUME_MS`, from still.
     */
    const settle = () => {
      clearTimeout(resume);
      resume = window.setTimeout(() => {
        if (mode !== "held" || down) return;
        const fresh = performance.now() - lastScroll.t < STILL_MS + 80;
        if (fresh && flick > 2) {
          play(Math.min(flick, Math.max(60, readingSpeed() * CARRY)));
          return;
        }
        resume = window.setTimeout(() => {
          if (mode === "held" && !down) play();
        }, RESUME_MS - STILL_MS);
      }, STILL_MS);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!e.isPrimary || (mode !== "playing" && mode !== "held")) return;
      // Pressing a button (speed, a song's link) isn't taking the page.
      if ((e.target as Element | null)?.closest?.("button, a")) return;
      take();
      down = true;
      clearTimeout(resume);
    };
    const letGo = () => {
      if (!down) return;
      down = false;
      if (mode === "held") settle();
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.isPrimary) letGo();
    };
    // The mouse or a pen cancelled (dragging selected text, say) never
    // comes up. A touch is cancelled when the browser takes it for a
    // scroll, the finger still down: its touchend says when it lifts.
    const onPointerCancel = (e: PointerEvent) => {
      if (e.isPrimary && e.pointerType !== "touch") letGo();
    };
    // A touch the browser takes for a scroll sends no pointerup: the
    // touch's own end says the finger has lifted.
    const onTouchEnd = (e: TouchEvent) => {
      if (!e.touches.length) letGo();
    };
    const onWheel = () => {
      if (mode !== "playing" && mode !== "held") return;
      take();
      if (!down) settle();
    };
    const onKey = (e: KeyboardEvent) => {
      if (!SCROLL_KEYS.has(e.key)) return;
      // Space on a button presses it (the pause button among them).
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a, input, textarea, select")) return;
      onWheel();
    };
    const onScroll = () => {
      // The reader's scrolling speed, smoothed over the last few events.
      const now = performance.now();
      const y = scrollPos();
      const dt = now - lastScroll.t;
      if (dt > 0 && dt < 100) {
        const inst = ((y - lastScroll.y) / dt) * 1000;
        flick = flick ? flick * 0.5 + inst * 0.5 : inst;
      } else {
        flick = 0;
      }
      lastScroll = { y, t: now };
      // Auto-play's own scrolling lands where it put the page (give or
      // take the browser's rounding); anything else is the reader's (a
      // scrollbar, say).
      if (mode === "playing" && Math.abs(y - pos) > 2) {
        take();
        if (!down) settle();
      } else if (mode === "held") {
        if (!down) settle();
      } else if (mode === "ended" && y < end - 1) {
        // Back from the end card: play is offered, not forced.
        set("paused");
      }
    };
    const onResize = () => {
      measured = false;
      // The browser keeps the reader's place when things above it change
      // size (fonts arriving, a song's card): carry on from there, rather
      // than take its move for the reader's.
      if (mode === "playing") pos = scrollPos();
    };

    const scroller: HTMLElement | Window = box ?? window;
    scroller.addEventListener("pointerdown", onPointerDown as EventListener, {
      passive: true,
    });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerCancel, {
      passive: true,
    });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    scroller.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    // Fonts arriving, a photo's card, a rotation: the timeline moves.
    const observer = new ResizeObserver(onResize);
    observer.observe(el);

    control.current = {
      toggle: () => {
        clearTimeout(resume);
        if (mode === "playing" || mode === "held") {
          halt();
          set("paused");
        } else if (mode === "paused") play();
      },
    };
    if (opts.current.autoStart) {
      // A story just opening: the first lines start low on the screen (the
      // essay is fading in over the photo, so the move isn't seen), not a
      // screen below, and rise to the reading line at the first
      // paragraph's pace while the reader takes in the photo. The first
      // motion is the slow one, never a run up.
      measure();
      const first = segments.find((s) => !s.glide);
      // A photo-only first scene: no jump past it; the opening glides
      // there, with its hold.
      const photoFirst = first && breathers.some((b) => b.at < first.from);
      if (first && !photoFirst && scrollPos() < first.from - 1) {
        const a = MOTION.scrollAutoPlay;
        const below = opts.current.desktop
          ? a.startDesktop - a.lineDesktop
          : a.startPhone - a.linePhone;
        scrollTo(Math.max(scrollPos(), first.from - below * viewport()));
        settleTo = first.from;
      }
      play();
    } else set("paused");

    return () => {
      control.current = null;
      cancelAnimationFrame(frame);
      clearTimeout(resume);
      scroller.removeEventListener(
        "pointerdown",
        onPointerDown as EventListener
      );
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      scroller.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      observer.disconnect();
    };
  }, [enabled, article, container]);

  const toggle = useCallback(() => control.current?.toggle(), []);
  return {
    enabled,
    state: enabled ? state : ("paused" as AutoPlayState),
    toggle,
  };
}
