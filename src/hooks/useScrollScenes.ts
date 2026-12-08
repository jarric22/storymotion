"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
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
/** Phone, fit photo: below the photo, over its dark blur. */
export const FIT_BAND: ReadableBand = { top: 0.5, bottom: 0.94 };
/** Desktop: the side column, darkened its full height. */
export const DESKTOP_BAND: ReadableBand = { top: 0.12, bottom: 0.9 };

/**
 * Gap timing (fit scenes), as where the section's top edge is in the
 * viewport. The previous scene's last paragraph ends at that edge, and the
 * section's own text starts 60svh below it (its gap). The dissolve starts
 * once the old paragraph has left the band (edge above ~0.33) and ends
 * quickly, with the new text already rising (edge at 0.02, text at ~0.62),
 * below the photo as it appears at the top.
 */
const GAP_START = 0.33;
const GAP_END = 0.02;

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

/**
 * Where a section's first line of text is (its heading or first paragraph),
 * ignoring the space above a heading, which belongs to the chapter break.
 */
const firstLineTop = (section: HTMLElement) =>
  (section.querySelector("p") ?? section).getBoundingClientRect().top;

export interface ScrollSceneEls {
  /** Each scene's text section, by scene index. */
  sections: Map<number, HTMLElement>;
  /** Each mounted scene's photo layer, by scene index. */
  photos: Map<number, HTMLElement>;
  /** Each mounted scene's zooming photo wrapper, by scene index. */
  drifts: Map<number, HTMLElement>;
  /** Every beat element, with the band it belongs to. */
  beats: Map<HTMLElement, () => ReadableBand>;
  /** The end section, which darkens the last photo as it arrives. */
  end: HTMLElement | null;
  /** The "Scroll" hint, which fades as soon as the reader starts. */
  hint: HTMLElement | null;
  endShade: HTMLElement | null;
}

interface Options {
  enabled: boolean;
  reducedMotion: boolean;
  /** Slide photos during dissolves (phones); desktop only dissolves. */
  parallax: boolean;
  /** Desktop: dissolve later, once the new section's text is established. */
  desktop: boolean;
  /** Called when the scene on top changes (for preloading and the scrim). */
  onScene: (index: number) => void;
}

/**
 * The scroll-linked scene engine for Scroll (PRD → Scroll: scroll-linked
 * scenes). Native scrolling only. Once per animation frame it sets, straight
 * on the elements (no React renders):
 *
 * - each photo's opacity: scene i dissolves in as its text section rises
 *   across `MOTION.scrollTransitionZone` of the viewport (35%), and reverses on
 *   the way back up;
 * - each photo's position: during a dissolve the outgoing photo eases up
 *   and the incoming one rises into place (`MOTION.scrollParallax`);
 * - each photo's zoom, 1.00 → `MOTION.scrollDriftScale` across its scene;
 * - each beat's opacity: whole inside its readable band, fading at the edges.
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
  useEffect(() => {
    opts.current = options;
  });

  useEffect(() => {
    if (!options.enabled) return;
    let frame = 0;
    let lastScene = -1;

    const update = () => {
      frame = 0;
      const els = elsRef.current;
      const vh = window.innerHeight;
      const zone = MOTION.scrollTransitionZone * vh;

      // Photos: how far each scene's section has risen into view.
      let top = 0;
      const blends: number[] = [];
      for (const [i, section] of els.sections) {
        const rect = section.getBoundingClientRect();
        // Normally the photo dissolves as its section rises across the
        // zone. Sections marked data-gap (transitions to or from a fit
        // scene) dissolve later, in the empty gap: after the previous
        // scene's text has left and before this scene's text arrives.
        const gap = section.dataset.gap === "1";
        const blend =
          i === 0
            ? 1
            : opts.current.desktop
              ? clamp01(
                  (DESKTOP_START * vh - firstLineTop(section)) /
                    ((DESKTOP_START - DESKTOP_END) * vh)
                )
              : gap
                ? clamp01(
                    (GAP_START * vh - rect.top) / ((GAP_START - GAP_END) * vh)
                  )
                : // Phone, full screen: from the moment the scene's first line
                  // appears at the bottom of the screen.
                  clamp01((vh - firstLineTop(section)) / zone);
        blends[i] = blend;
        if (blend > 0) top = Math.max(top, i);
        const drift = els.drifts.get(i);
        if (drift) {
          const progress = clamp01((vh - rect.top) / (rect.height + vh));
          const scale = opts.current.reducedMotion
            ? 1
            : 1 + (MOTION.scrollDriftScale - 1) * progress;
          drift.style.transform = `scale(${scale})`;
        }
      }
      // A layer fully covered by an opaque one above it needn't paint.
      let covered = false;
      for (let i = blends.length - 1; i >= 0; i--) {
        const photo = els.photos.get(i);
        if (!photo) continue;
        const blend = blends[i] ?? 0;
        photo.style.opacity = String(blend);
        // Parallax: rise into place while arriving, ease up while leaving.
        const shift =
          opts.current.reducedMotion || !opts.current.parallax
            ? 0
            : MOTION.scrollParallax * vh;
        const leaving = blends[i + 1] ?? 0;
        // Sections marked data-still (changes to or from a photo that sits
        // at the top of a phone screen) plainly dissolve: no slide.
        const arrivesStill = els.sections.get(i)?.dataset.still === "1";
        const leavesStill = els.sections.get(i + 1)?.dataset.still === "1";
        const y =
          (arrivesStill ? 0 : (1 - blend) * shift) -
          (leavesStill ? 0 : leaving * shift);
        photo.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
        photo.style.visibility = covered || blend === 0 ? "hidden" : "visible";
        if (blend >= 1) covered = true;
      }

      // Beats: whole inside their band, fading over EDGE at either side.
      for (const [beat, band] of els.beats) {
        const rect = beat.getBoundingClientRect();
        const { top: bandTop, bottom: bandBottom } = band();
        const enter = clamp01((bandBottom * vh - rect.top) / (EDGE * vh));
        const leave = clamp01((rect.bottom - bandTop * vh) / (EDGE * vh));
        beat.style.opacity = String(Math.min(enter, leave));
      }

      // The hint: gone within the first ~80px of scrolling.
      if (els.hint) {
        els.hint.style.opacity = String(1 - clamp01(window.scrollY / 80));
      }

      // The end: darken the last photo as the closing card rises.
      if (els.end && els.endShade) {
        const rect = els.end.getBoundingClientRect();
        els.endShade.style.opacity = String(
          0.6 * clamp01((vh - rect.top) / zone)
        );
      }

      if (top !== lastScene) {
        lastScene = top;
        opts.current.onScene(top);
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
