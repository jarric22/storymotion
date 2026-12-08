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
}

/** Phone, full-screen photo: the lower part, where the bottom scrim is darkest. */
export const PHONE_BAND: ReadableBand = { top: 0.3, bottom: 0.94 };
/** Phone, half-screen photo: below the photo band, on plain background. */
export const HALF_BAND: ReadableBand = { top: 0.52, bottom: 0.94 };
/** Desktop: the side column, darkened its full height. */
export const DESKTOP_BAND: ReadableBand = { top: 0.12, bottom: 0.9 };

/**
 * Desktop timing (one continuous essay, no breaks): a scene's photo starts
 * dissolving once its first line has risen 30% up the screen (its top at
 * 0.7 of the viewport) and is fully in at 60% up (top at 0.4).
 */
const DESKTOP_START = 0.7;
const DESKTOP_END = 0.4;

/** How far (fraction of viewport height) a beat takes to fade at a band edge. */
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
}

/**
 * The scroll-linked scene engine for Scroll (PRD → Scroll: scroll-linked
 * scenes). Native scrolling only. Once per animation frame it measures
 * everything first, then sets, straight on the elements (no React renders):
 *
 * - each photo's opacity: a scene dissolves in as its first line rises
 *   (phone: from the bottom of the screen across `MOTION.scrollTransitionZone`;
 *   desktop: from 30% to 60% up), and reverses on the way back up;
 * - each photo's position on phones: during a dissolve the outgoing photo
 *   eases up and the incoming one rises into place (`MOTION.scrollParallax`);
 * - each photo's zoom, 1.00 → `MOTION.scrollDriftScale` across its scene;
 * - each beat's opacity: whole inside its readable band, fading at the edges;
 * - the scrim cross-fade when a scene's darkening changes shape.
 *
 * Only opacity and transform change.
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

    const update = () => {
      frame = 0;
      const els = elsRef.current;
      const { desktop, reducedMotion, parallax } = opts.current;
      const vh = window.innerHeight;
      const zone = MOTION.scrollTransitionZone * vh;

      // ---- Read: every measurement before any write (no layout thrash).
      const sections = [...els.sections].map(([i, section]) => {
        const first = section.querySelector("p") ?? section;
        return {
          i,
          rect: section.getBoundingClientRect(),
          // The first line of text, ignoring the space above a heading.
          firstTop: first.getBoundingClientRect().top,
          still: section.dataset.still === "1",
        };
      });
      const beats = [...els.beats].map(([el, band]) => ({
        el,
        rect: el.getBoundingClientRect(),
        band: band(desktop),
      }));
      const endTop = els.end?.getBoundingClientRect().top ?? Infinity;
      const scrollY = window.scrollY;

      // ---- Compute.
      const blends: number[] = [];
      const stills: boolean[] = [];
      let top = 0;
      for (const { i, firstTop, still } of sections) {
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
        stills[i] = still;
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
        // Changes to or from a photo at the top of a phone screen (data-still)
        // plainly dissolve.
        const leaving = blends[i + 1] ?? 0;
        const y =
          (stills[i] ? 0 : (1 - blend) * shift) -
          (stills[i + 1] ? 0 : leaving * shift);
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

      for (const { el, rect, band } of beats) {
        const enter = clamp01((band.bottom * vh - rect.top) / (EDGE * vh));
        const leave = clamp01((rect.bottom - band.top * vh) / (EDGE * vh));
        el.style.opacity = String(Math.min(enter, leave));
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

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    updateRef.current = update;
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      updateRef.current = null;
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [elsRef, options.enabled]);

  /**
   * Apply the current scroll position right away, e.g. after new scene
   * layers mount, so they never sit at their initial opacity for a frame.
   */
  return useCallback(() => updateRef.current?.(), []);
}
