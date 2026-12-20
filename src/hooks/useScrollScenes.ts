"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type RefObject,
} from "react";
import { MOTION } from "@/lib/story/motion";

/** Where text may show, as fractions of the viewport height from the top. */
export interface ReadableBand {
  top: number;
  bottom: number;
  /**
   * How far below `top` lines start fading out (fraction of viewport
   * height): each is gone by `top`.
   */
  fadeOut: number;
}

/**
 * Phone, full-screen photo: the lower part, where the bottom scrim is
 * darkest. Lines fade out gently from 55% down the screen, gone at 40%:
 * above the middle they'd sit over the photo's lighter part.
 */
export const PHONE_BAND: ReadableBand = {
  top: 0.4,
  bottom: 0.94,
  fadeOut: 0.15,
};
/** Desktop: the side column, darkened its full height. */
export const DESKTOP_BAND: ReadableBand = {
  top: 0.12,
  bottom: 0.9,
  fadeOut: 0.1,
};

/**
 * Desktop timing (one continuous essay, no breaks): a scene's photo starts
 * dissolving once its first line has risen 30% up the screen (its top at
 * 0.7 of the viewport) and is fully in at 60% up (top at 0.4).
 */
const DESKTOP_START = 0.7;
const DESKTOP_END = 0.4;

/** How far (fraction of viewport height) a beat takes to fade in at the band's bottom. */
const EDGE = 0.1;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export interface ScrollSceneEls {
  /** Each scene's text section, by scene index. */
  sections: Map<number, HTMLElement>;
  /** Each mounted scene's photo layer, by scene index. */
  photos: Map<number, HTMLElement>;
  /** Each mounted scene's zooming photo wrapper, by scene index. */
  drifts: Map<number, HTMLElement>;
  /** Every beat element, with the band it fades within (phone or desktop). */
  beats: Map<HTMLElement, (desktop: boolean) => ReadableBand>;
  /**
   * The scrim of the scene on top. When its shape or strength differs from
   * the scene below (marked data-crossfade), it fades in with its photo.
   * Its scene index is in data-scene.
   */
  scrimIn: HTMLElement | null;
  /** The scene below's scrim, held at full until the new one is fully in. */
  scrimOut: HTMLElement | null;
  /** The end section, which darkens the last photo as it arrives. */
  end: HTMLElement | null;
  endShade: HTMLElement | null;
  /** The "Scroll" hint, which fades as soon as the reader starts. */
  hint: HTMLElement | null;
}

interface Options {
  enabled: boolean;
  reducedMotion: boolean;
  /** Slide photos during dissolves (phones); desktop only dissolves. */
  parallax: boolean;
  /** Desktop: dissolve later, once the new section's text is established. */
  desktop: boolean;
  /**
   * Called when the scenes on screen change: `top` is the highest scene
   * showing at all, `floor` the highest that is fully opaque. Everything
   * from the floor up must stay mounted, or the background shows through.
   */
  onScene: (top: number, floor: number) => void;
  /**
   * The box that scrolls, when it isn't the window (the reader inside a
   * `DeviceFrame`: Choose Mode, the editor's phone frame). Measurements are
   * then taken against the box and undone from the frame's scale.
   */
  container?: RefObject<HTMLElement | null>;
  /**
   * How far auto-play has slid the essay up past the scroll position
   * (`useScrollAutoPlay`), so the hint reads where the page really is.
   */
  shift?: RefObject<number>;
}

/**
 * The scroll-linked scene engine for Scroll (DESIGN-SYSTEM.md → Story
 * reader (Scroll), Motion). Native scrolling only. Once per animation frame it measures
 * everything first, then sets, straight on the elements (no React renders):
 *
 * - each photo's opacity: a scene dissolves in as its first line rises
 *   (phone: from the bottom of the screen across `MOTION.scrollTransitionZone`;
 *   desktop: from 30% to 60% up), and reverses on the way back up;
 * - each photo's position on phones: during a dissolve the outgoing photo
 *   eases up and the incoming one rises into place (`MOTION.scrollParallax`);
 * - each photo's zoom, 1.00 → `MOTION.scrollDriftScale` across its scene;
 * - each beat's fade: in whole as it rises into its readable band, out
 *   line by line at the band's top (a mask fixed to the screen's heights);
 * - the scrim cross-fade when a scene's darkening changes shape.
 *
 * Only opacity, transform and the beats' masks change.
 */
export function useScrollScenes(
  elsRef: RefObject<ScrollSceneEls>,
  options: Options
) {
  const opts = useRef(options);
  /** The current frame's update, so newly mounted layers can be set at once. */
  const updateRef = useRef<(() => void) | null>(null);
  // A layout effect, so a refresh() from the caller's layout effect in the
  // same commit already sees this render's options.
  useLayoutEffect(() => {
    opts.current = options;
  });

  useEffect(() => {
    if (!options.enabled) return;
    let frame = 0;
    let lastTop = -1;
    let lastFloor = -1;
    /** Each beat's mask as last written: only changes are written. */
    const lastMask = new WeakMap<HTMLElement, string>();

    const box = options.container?.current ?? null;

    const update = () => {
      const els = elsRef.current;
      const { desktop, reducedMotion, parallax } = opts.current;
      // The window, or the box: its top as the screen's top, its height as
      // the screen's, and its scale (a DeviceFrame shrinks it) undone, so
      // every number is in the screen's own pixels.
      const boxRect = box?.getBoundingClientRect();
      const origin = boxRect?.top ?? 0;
      const ratio =
        box && boxRect && box.clientHeight
          ? boxRect.height / box.clientHeight
          : 1;
      const at = (y: number) => (y - origin) / ratio;
      const measured = (r: DOMRect) => ({
        top: at(r.top),
        bottom: at(r.bottom),
        height: r.height / ratio,
      });
      const vh = box ? box.clientHeight : window.innerHeight;
      const zone = MOTION.scrollTransitionZone * vh;

      // ---- Read: every measurement before any write (no layout thrash).
      const sections = [...els.sections].map(([i, section]) => {
        const first = section.querySelector("p") ?? section;
        return {
          i,
          rect: measured(section.getBoundingClientRect()),
          // The first line of text, ignoring the space above a heading.
          firstTop: at(first.getBoundingClientRect().top),
        };
      });
      const beats = [...els.beats].map(([el, band]) => ({
        el,
        rect: measured(el.getBoundingClientRect()),
        band: band(desktop),
      }));
      const endTop = els.end
        ? at(els.end.getBoundingClientRect().top)
        : Infinity;
      const scrollY =
        (box ? box.scrollTop : window.scrollY) +
        (opts.current.shift?.current ?? 0);

      // ---- Compute.
      const blends: number[] = [];
      let top = 0;
      for (const { i, firstTop } of sections) {
        const blend =
          i === 0
            ? 1
            : desktop
              ? clamp01(
                  (DESKTOP_START * vh - firstTop) /
                    ((DESKTOP_START - DESKTOP_END) * vh)
                )
              : clamp01((vh - firstTop) / zone);
        blends[i] = blend;
        if (blend > 0) top = Math.max(top, i);
      }
      let floor = top;
      while (floor > 0 && (blends[floor] ?? 0) < 1) floor--;

      // ---- Write.
      for (const { i, rect } of sections) {
        const drift = els.drifts.get(i);
        if (!drift) continue;
        const progress = clamp01((vh - rect.top) / (rect.height + vh));
        const scale = reducedMotion
          ? 1
          : 1 + (MOTION.scrollDriftScale - 1) * progress;
        drift.style.transform = `scale(${scale})`;
      }

      const shift = reducedMotion || !parallax ? 0 : MOTION.scrollParallax * vh;
      for (const [i, photo] of els.photos) {
        const blend = blends[i] ?? 0;
        photo.style.opacity = String(blend);
        // Parallax: rise into place while arriving, ease up while leaving.
        const leaving = blends[i + 1] ?? 0;
        const y = (1 - blend) * shift - leaving * shift;
        photo.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
        // Layers below the opaque floor are covered and needn't paint.
        photo.style.visibility =
          i < floor || blend === 0 ? "hidden" : "visible";
      }

      if (els.scrimIn) {
        const crossfade = els.scrimIn.dataset.crossfade === "1";
        const incoming = blends[Number(els.scrimIn.dataset.scene)] ?? 1;
        els.scrimIn.style.opacity = String(crossfade ? incoming : 1);
        if (els.scrimOut) {
          els.scrimOut.style.opacity = crossfade && incoming < 1 ? "1" : "0";
        }
      }

      // Beats arrive whole: a beat fades in as its first line rises across
      // the band's bottom edge. They leave line by line: a mask whose stops
      // sit at fixed heights on the screen, so every line fades out at the
      // same place whatever the paragraph's length. A beat below the top
      // edge needs no mask; one wholly past it is simply hidden.
      const edge = EDGE * vh;
      for (const { el, rect, band } of beats) {
        const top = band.top * vh;
        const fade = band.fadeOut * vh;
        const enter = clamp01((band.bottom * vh - rect.top) / edge);
        // Rounded, as the browser keeps it, so unchanged values aren't
        // written again.
        const opacity = rect.bottom <= top ? "0" : String(+enter.toFixed(3));
        let mask = "none";
        if (opacity !== "0" && rect.top < top + fade) {
          // In the beat's own px, from its top.
          const at = (y: number) => `${(y - rect.top).toFixed(1)}px`;
          mask = `linear-gradient(to bottom, transparent ${at(top)}, #000 ${at(
            top + fade
          )})`;
        }
        if (el.style.opacity !== opacity) el.style.opacity = opacity;
        if (lastMask.get(el) !== mask) {
          lastMask.set(el, mask);
          el.style.setProperty("mask-image", mask);
          el.style.setProperty("-webkit-mask-image", mask);
        }
      }

      // The hint: gone within the first ~80px of scrolling.
      if (els.hint) {
        els.hint.style.opacity = String(1 - clamp01(scrollY / 80));
      }

      // The end: darken the last photo as the closing card rises.
      if (els.endShade) {
        els.endShade.style.opacity = String(
          0.6 * clamp01((vh - endTop) / zone)
        );
      }

      if (top !== lastTop || floor !== lastFloor) {
        lastTop = top;
        lastFloor = floor;
        opts.current.onScene(top, floor);
      }
    };

    // The frame's handle is cleared only by the frame itself, so a direct
    // update() (refresh) never loses a pending one before cleanup.
    const onFrame = () => {
      frame = 0;
      update();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(onFrame);
    };
    updateRef.current = update;
    update();
    const scroller: HTMLElement | Window = box ?? window;
    scroller.addEventListener("scroll", schedule, { passive: true });
    // A box keeps its size (a DeviceFrame only scales it, and every number
    // here is scale-free); the window can resize.
    if (!box) window.addEventListener("resize", schedule);
    return () => {
      updateRef.current = null;
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", schedule);
      if (!box) window.removeEventListener("resize", schedule);
    };
  }, [elsRef, options.enabled, options.container]);

  /**
   * Apply the current scroll position right away, e.g. after new scene
   * layers mount, so they never sit at their initial opacity for a frame.
   */
  return useCallback(() => updateRef.current?.(), []);
}
