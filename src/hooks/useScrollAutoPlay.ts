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
 * playing: drifting. held: the reader has it (a finger or the mouse down,
 * or scrolling themselves); it carries on once they let go and the page is
 * still. paused: the reader pressed pause; only play resumes. ended: the
 * end card is in.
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

/** How long the page must be still, once let go, before it carries on
 * (ms): a phone's momentum scroll settles first. */
const RESUME_MS = 500;
/**
 * Momentum handoff: a flick forward that has slowed to this many times
 * the reading speed is taken over at its own speed, then eased back to
 * reading pace: one motion, no stop.
 */
const HANDOFF = 1.5;
/** Never hand off above this (px/s), however fast the stretch reads. */
const HANDOFF_MIN = 30;
/** The page has stopped once no scroll has come for this long (ms). */
const STILL_MS = 90;
/** A flick that stopped short carries on at up to this × reading speed. */
const CARRY = 3;
/** After a handoff, the flick's last few pixels of momentum are part of
 * the motion, not the reader taking it again (ms). */
const ABSORB_MS = 400;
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
  /** The reader's speed: 1, or faster (1.5). Every stretch is quicker. */
  speed: number;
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
 * The reader can take it at any time: a finger or the mouse down holds it,
 * and dragging, the wheel or a scroll key moves it themselves. Once they let
 * go and the page has been still a moment, it carries on from wherever it
 * is. Only the pause button stops it.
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
    /** A finger or the mouse is down. */
    let down = false;
    /** The reader moved the page during this hold. */
    let scrolled = false;
    /** Carries on once the page is still (`RESUME_MS`). */
    let resume = 0;
    /** The speed the current timeline step was set at. */
    let factor = opts.current.speed;
    /** The reader's own scrolling: the last position and its speed (px/s). */
    let lastScroll = { y: 0, t: 0 };
    let flick = 0;
    /** Until when the end of a handed-off flick's momentum is absorbed. */
    let absorbUntil = 0;
    /** When drifting began from still: it eases in over `startMs`. */
    let rampFrom = 0;
    /**
     * Opening: the first lines start low and rise to the reading line at
     * the first paragraph's own pace (no glide) until the page reaches
     * this scroll position.
     */
    let settleTo = 0;

    const scrollPos = () => (box ? box.scrollTop : window.scrollY);
    const scrollTo = (y: number) => {
      (box ?? window).scrollTo(0, y);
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
      const f = opts.current.speed;
      // A new speed mid-glide: glide again from here, at the new speed.
      if (f !== factor) {
        factor = f;
        glide = null;
      }
      // Reaching an open stretch: cross it in one glide, from the speed
      // the page has to the next paragraph's (to a stop at the end card).
      if (settleTo && p >= settleTo) settleTo = 0;
      if (!glide && !settleTo) {
        const seg = segmentAt(segments, p);
        if (seg?.glide && seg.to - p > 1) {
          const next = segments[segments.indexOf(seg) + 1];
          glide = {
            p0: p,
            p1: seg.to,
            v0: speed,
            v1: next ? rate(next) * f : 0,
            // Joined partway (a resume): the time that's left of it.
            T: ((seg.ms / 1000 / f) * (seg.to - p)) / (seg.to - seg.from),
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
        // Settling in: the stretch up to the first paragraph's reading
        // line at that paragraph's pace.
        const here = segmentAt(segments, settleTo || p);
        const ahead = settleTo ? here : segmentAt(segments, p + speed * tau);
        const target =
          (ahead && !ahead.glide ? rate(ahead) : here ? rate(here) : 0) * f;
        speed += (target - speed) * (1 - Math.exp(-dt / tau));
        // From still, the drift eases in (slow, then reading pace), so the
        // first motion is a gentle one.
        const ramp = rampFrom
          ? Math.min(1, (now - rampFrom) / MOTION.scrollAutoPlay.startMs)
          : 1;
        if (ramp >= 1) rampFrom = 0;
        y = offset + speed * dt * ramp * ramp * (3 - 2 * ramp);
      }
      // Never above the top or past the end. (Just after a handoff the
      // slide may run backwards a little, giving back the flick's momentum.)
      slide(Math.max(-base, Math.min(end - base, y)));
      if (base + offset >= end - 0.5) {
        handBack();
        set("ended");
      }
    };

    /** Start drifting from where the page is, at `from` px/s (a flick's
     * speed, handed off; else from still). */
    const play = (from = 0) => {
      base = scrollPos();
      speed = from;
      rampFrom = from ? 0 : performance.now();
      last = 0;
      set("playing");
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const stop = (next: AutoPlayState) => {
      handBack();
      set(next);
    };

    // ---- The reader.
    /** Hand the page to the reader (a hold, their own scrolling). */
    const take = () => {
      if (mode === "playing") {
        stop("held");
        scrolled = false;
      }
    };
    /** Carry on once they've let go and the page has been still a moment. */
    /** The reading speed (px/s) where the page is, at the reader's speed. */
    const readingSpeed = () => {
      const seg = segmentAt(segments, scrollPos());
      return (seg ? rate(seg) : 0) * opts.current.speed;
    };
    /**
     * Carry on once the page has stopped. Going forward (a flick that ended
     * before it slowed enough to hand off: a mouse wheel's smooth scroll, a
     * phone's momentum cutting out), straight away, at the speed it was
     * going (at most `CARRY` × reading speed), easing back to reading pace.
     * Otherwise (scrolling back to re-read, a drag let go of), once it has
     * been still a moment, from still.
     */
    const settle = () => {
      clearTimeout(resume);
      resume = window.setTimeout(() => {
        if (mode !== "held" || down) return;
        // Moving right up to the stop (not a drag held still, then let go).
        const fresh = performance.now() - lastScroll.t < STILL_MS + 80;
        if (fresh && flick > 2) {
          play(
            Math.min(flick, Math.max(HANDOFF_MIN * 2, readingSpeed() * CARRY))
          );
          return;
        }
        resume = window.setTimeout(() => {
          if (mode === "held" && !down) play();
        }, RESUME_MS - STILL_MS);
      }, STILL_MS);
    };
    /** The reader's flick, slowed to about reading speed: take it over. */
    const handOff = () => {
      if (mode !== "held" || down || flick <= 0) return;
      if (flick > Math.max(HANDOFF_MIN, readingSpeed() * HANDOFF)) return;
      clearTimeout(resume);
      absorbUntil = performance.now() + ABSORB_MS;
      play(flick);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!e.isPrimary || (mode !== "playing" && mode !== "held")) return;
      take();
      down = true;
      clearTimeout(resume);
    };
    const letGo = () => {
      if (!down) return;
      down = false;
      if (mode !== "held") return;
      // A hold with no scrolling carries straight on.
      if (scrolled) settle();
      else play();
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.isPrimary) letGo();
    };
    // A touch the browser took for a scroll of its own sends no pointerup:
    // the touch's own end says the finger has lifted.
    const onPointerCancel = () => {
      if (mode === "held") scrolled = true;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!e.touches.length) letGo();
    };
    const onWheel = () => {
      if (mode !== "playing" && mode !== "held") return;
      // A trackpad's momentum after a handoff: part of the motion.
      if (mode === "playing" && performance.now() < absorbUntil) return;
      take();
      scrolled = true;
      if (!down) settle();
    };
    const onKey = (e: KeyboardEvent) => {
      if (!SCROLL_KEYS.has(e.key)) return;
      // Space on a button presses it (the pause button among them).
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a, input, textarea, select")) return;
      onWheel();
    };
    // Auto-play never scrolls while it drifts, so a scroll then is the
    // reader's (a scrollbar, say); while held, each scroll waits a little
    // longer (momentum). At the end, scrolling back offers play.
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
      // A flick just handed off: its last momentum is folded into the
      // drift (the slide gives back what the scroll took), so the page
      // keeps auto-play's one smooth speed, never the two added together.
      // A trackpad's can trail on a while: each event extends it.
      if (mode === "playing" && now < absorbUntil) {
        absorbUntil = now + 150;
        slide(offset - (y - base));
        base = y;
        return;
      }
      if (mode === "playing" && Math.abs(scrollPos() - base) > 1) {
        cancelAnimationFrame(frame);
        frame = 0;
        speed = 0;
        glide = null;
        slide(0);
        set("held");
        scrolled = true;
        if (!down) settle();
      } else if (mode === "held") {
        scrolled = true;
        if (!down) {
          settle();
          handOff();
        }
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
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    input.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    // Fonts arriving, a photo's card, a rotation: the timeline moves.
    const observer = new ResizeObserver(onResize);
    observer.observe(el);

    control.current = {
      toggle: () => {
        clearTimeout(resume);
        if (mode === "playing" || mode === "held") stop("paused");
        else if (mode === "paused") play();
      },
    };
    if (opts.current.autoStart) {
      // A story just opening: the first lines start low on the screen (the
      // essay is fading in over the photo, so the move isn't seen), not a
      // screen below, and rise slowly to the reading line at the first
      // paragraph's pace, while the reader takes in the photo and settles
      // in. The first motion is the slow drift itself, never a run up.
      measure();
      const first = segments.find((s) => !s.glide);
      if (first && scrollPos() < first.from - 1) {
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
      slide(0);
      input.removeEventListener("pointerdown", onPointerDown as EventListener);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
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
