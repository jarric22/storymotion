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
  type Mark,
  type MarkKind,
  type Glide,
  type Segment,
  glideAt,
  rate,
  scrollTimeline,
  segmentAt,
} from "@/lib/story/scroll-autoplay";

/**
 * playing: drifting. held: a finger (or the mouse) is down, and lifting it
 * carries on. paused: the reader paused, or took over by scrolling; play
 * resumes. ended: the end card is in.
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

/** A held finger that moves this far (px) is scrolling, not holding. */
const SLOP = 10;
/** The longest step one frame may take (s): a hidden tab never jumps. */
const MAX_STEP = 0.05;

interface Options {
  /** Reading, and the story auto-plays. */
  enabled: boolean;
  /** Start drifting as soon as it's enabled (off with reduced motion). */
  autoStart: boolean;
  desktop: boolean;
  /** The essay, which slides up while playing. */
  article: RefObject<HTMLElement | null>;
  /** The box that scrolls, when it isn't the window (as `useScrollScenes`). */
  container?: RefObject<HTMLElement | null>;
  /** How far the essay is slid up past the scroll position, kept current. */
  shift: RefObject<number>;
  /** Re-apply the scroll engine (photos, fades) after each move. */
  onMove: () => void;
}

/**
 * Scroll auto-play (DESIGN-SYSTEM.md → Story reader (Scroll)): the essay
 * drifts up on its own, each stretch at the speed its timeline gives
 * (`scrollTimeline()`), every change of speed eased, never a stop.
 *
 * While playing the page doesn't scroll: the essay slides up with a
 * sub-pixel transform, once per frame, and the scroll engine follows (it
 * measures with the transform). Scroll positions snap to whole pixels on
 * some browsers, which at reading speed shows as a judder; a transform
 * never does. The moment it stops (a hold, a pause, the end) the slide is
 * handed back as a real scroll position, so native scrolling carries on
 * from exactly there.
 *
 * Anything that really scrolls the page while it drifts is the reader:
 * a drag, the wheel, a scroll key. That pauses it; a finger that doesn't
 * move only holds it.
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

    /** Scroll position when the slide began, and the slide past it. */
    let base = 0;
    let offset = 0;
    /** Speed (px/s), eased toward the timeline's. */
    let speed = 0;
    let frame = 0;
    let last = 0;
    let segments: Segment[] = [];
    let measured = false;
    let end = 0;
    /** Crossing an open stretch: one eased move, `t` seconds in. */
    let glide: (Glide & { t: number }) | null = null;
    /** Where a held finger went down. */
    let down: { x: number; y: number } | null = null;

    const scrollPos = () => (box ? box.scrollTop : window.scrollY);
    const scrollTo = (y: number) => {
      if (box) box.scrollTop = y;
      else window.scrollTo(0, y);
    };
    const viewport = () => (box ? box.clientHeight : window.innerHeight);

    const slide = (y: number) => {
      offset = y;
      opts.current.shift.current = y;
      el.style.transform = y ? `translate3d(0, ${-y}px, 0)` : "";
      opts.current.onMove();
    };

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
      // The essay's top in the scroll content, the slide undone.
      const top = (rect.top - origin) / ratio + offset + scrollPos();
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
      const breathers: Breather[] = [];
      for (const node of el.querySelectorAll<HTMLElement>("[data-breather]")) {
        breathers.push({ at: at(node), ms: Number(node.dataset.breather) });
      }
      const scrollHeight = box
        ? box.scrollHeight
        : document.documentElement.scrollHeight;
      end = Math.max(0, scrollHeight - vh);
      segments = scrollTimeline({ marks, breathers, end, vh });
    };

    /** Stop sliding: the slide becomes the real scroll position. */
    const handBack = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      speed = 0;
      glide = null;
      if (offset) {
        const y = base + offset;
        slide(0);
        scrollTo(y);
      }
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = last ? Math.min(MAX_STEP, (now - last) / 1000) : 0;
      last = now;
      if (!measured) measure();
      const p = base + offset;
      // Reaching an open stretch: cross it in one glide, from the speed
      // the page has to the next paragraph's (to a stop at the end card).
      if (!glide) {
        const seg = segmentAt(segments, p);
        if (seg?.glide && seg.to - p > 1) {
          const next = segments[segments.indexOf(seg) + 1];
          glide = {
            p0: p,
            p1: seg.to,
            v0: speed,
            v1: next ? rate(next) : 0,
            // Joined partway (a resume): the time that's left of it.
            T: ((seg.ms / 1000) * (seg.to - p)) / (seg.to - seg.from),
            t: 0,
          };
        }
      }
      let y: number;
      if (glide) {
        glide.t += dt;
        const at = glideAt(glide, glide.t);
        speed = at.v;
        y = at.p - base;
        if (glide.t >= glide.T) glide = null;
      } else {
        // Through paragraphs, each at its own speed, changes eased. Look
        // ahead by the easing's lag, so the page slows into a slower
        // paragraph rather than past it; a glide ahead takes care of
        // itself.
        const tau = MOTION.scrollAutoPlay.easeMs / 3000;
        const here = segmentAt(segments, p);
        const ahead = segmentAt(segments, p + speed * tau);
        const target =
          ahead && !ahead.glide ? rate(ahead) : here ? rate(here) : 0;
        speed += (target - speed) * (1 - Math.exp(-dt / tau));
        y = offset + speed * dt;
      }
      slide(Math.max(0, Math.min(end - base, y)));
      if (base + offset >= end - 0.5) {
        handBack();
        set("ended");
      }
    };

    const play = () => {
      base = scrollPos();
      speed = 0;
      last = 0;
      set("playing");
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const stop = (next: AutoPlayState) => {
      handBack();
      set(next);
    };

    // ---- The reader.
    const onPointerDown = (e: PointerEvent) => {
      if (mode !== "playing" || !e.isPrimary) return;
      down = { x: e.clientX, y: e.clientY };
      stop("held");
    };
    const onPointerMove = (e: PointerEvent) => {
      if (mode !== "held" || !down || !e.isPrimary) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > SLOP) {
        down = null;
        set("paused");
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!e.isPrimary) return;
      down = null;
      if (mode === "held") play();
    };
    // The browser took the touch for a scroll of its own.
    const onPointerCancel = () => {
      down = null;
      if (mode === "held") set("paused");
    };
    const onWheel = () => {
      if (mode === "playing" || mode === "held") stop("paused");
    };
    const onKey = (e: KeyboardEvent) => {
      if (!SCROLL_KEYS.has(e.key)) return;
      // Space on a button presses it (the pause button among them).
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a, input, textarea, select")) return;
      if (mode === "playing" || mode === "held") stop("paused");
    };
    // Auto-play never scrolls while it drifts, so a scroll then is the
    // reader's (a scrollbar, say). At the end, scrolling back offers play.
    const onScroll = () => {
      if (mode === "playing" && Math.abs(scrollPos() - base) > 1) {
        cancelAnimationFrame(frame);
        frame = 0;
        slide(0);
        set("paused");
      } else if (mode === "held" && !down) {
        set("paused");
      } else if (mode === "ended" && scrollPos() < end - 1) {
        set("paused");
      }
    };
    const onResize = () => {
      measured = false;
    };

    const scroller: HTMLElement | Window = box ?? window;
    const input: HTMLElement | Window = box ?? window;
    input.addEventListener("pointerdown", onPointerDown as EventListener, {
      passive: true,
    });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerCancel);
    input.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    // Fonts arriving, a photo's card, a rotation: the timeline moves.
    const observer = new ResizeObserver(onResize);
    observer.observe(el);

    control.current = {
      toggle: () => {
        if (mode === "playing" || mode === "held") stop("paused");
        else if (mode === "paused") play();
      },
    };
    if (opts.current.autoStart) play();
    else set("paused");

    return () => {
      control.current = null;
      cancelAnimationFrame(frame);
      slide(0);
      input.removeEventListener("pointerdown", onPointerDown as EventListener);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      input.removeEventListener("wheel", onWheel);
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
