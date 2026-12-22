"use client";

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/** In screens: each scene holds this long once it's in (and scrolled
 * through, if it's taller than the window)… */
const HOLD = 0.4;
/** …then crossfades with the next over this… */
const FADE = 0.55;
/** …and the last holds this long before the page scrolls on. */
const TAIL = 0.3;

export interface Scene {
  node: React.ReactNode;
  /** A cue for the scene (`data-{cue}-cue`): covers the top of the window
   * while the scene is in, so it can play something then. */
  cue?: string;
  /** More scrolling the scene takes while pinned, in screens, handed to it
   * as progress (`useSceneProgress`): a scene with its own motion. */
  length?: number;
}

type Listener = (progress: number) => void;
/** A scene's progress through its pinned stretch (0 to 1), for a scene
 * with its own motion (`length`). Null outside a scene chain. */
export const SceneProgress = createContext<{
  subscribe: (listener: Listener) => () => void;
} | null>(null);

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/**
 * The landing page as a chain of scenes on one pinned stage
 * (DESIGN-SYSTEM.md → Landing → Scenes): each scene, once in, scrolls
 * through if it's taller than the window, holds, then crossfades with the
 * next in the same place, like changing channel. Driven by the scroll,
 * written straight to the elements a frame at a time. The scene that
 * shows is the only one that can be pressed or tabbed to. Reduced motion:
 * the scenes one after the other.
 */
export function SceneChain({ scenes }: { scenes: Scene[] }) {
  const reduced = usePrefersReducedMotion();
  const wrap = useRef<HTMLDivElement | null>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const cues = useRef<(HTMLDivElement | null)[]>([]);
  const listeners = useRef(scenes.map(() => new Set<Listener>()));
  /** Each scene's height, and the window's, in px. */
  const [size, setSize] = useState<{ heights: number[]; vh: number } | null>(
    null
  );

  useLayoutEffect(() => {
    if (reduced) return;
    const measure = () => {
      const heights = layers.current.map((el) => el?.offsetHeight ?? 0);
      setSize({ heights, vh: window.innerHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const el of layers.current) if (el) observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [reduced]);

  /** Where each scene is fully in (`at`), how far it scrolls through
   * (`through`, its own height past the window), and how long its own
   * motion takes (`own`), in px from the chain's top. */
  const plan = useMemo(() => {
    if (!size) return null;
    const { heights, vh } = size;
    let at = 0;
    const steps = scenes.map((scene, i) => {
      const through = Math.max(0, heights[i] - vh);
      const own = (scene.length ?? 0) * vh;
      const step = { at, through, own };
      at += through + own + HOLD * vh + FADE * vh;
      return step;
    });
    const last = steps[steps.length - 1];
    const total = last.at + last.through + last.own + TAIL * vh;
    return { steps, total, vh };
  }, [size, scenes]);

  useLayoutEffect(() => {
    if (reduced || !plan) return;
    const { steps, vh, total } = plan;
    if (wrap.current) wrap.current.style.height = `${total + vh}px`;
    steps.forEach(({ at, through, own }, i) => {
      const cue = cues.current[i];
      if (cue) {
        cue.style.top = `${at - 0.1 * vh}px`;
        cue.style.height = `${through + own + (HOLD + FADE * 0.6) * vh}px`;
      }
    });
    let raf = 0;
    const apply = () => {
      raf = 0;
      const top = wrap.current?.getBoundingClientRect().top ?? 0;
      const y = -top;
      steps.forEach(({ at, through, own }, i) => {
        const el = layers.current[i];
        if (!el) return;
        const fadeIn =
          i === 0 ? 1 : clamp((y - (at - FADE * vh)) / (FADE * vh));
        const leaveAt = at + through + own + HOLD * vh;
        const fadeOut =
          i === steps.length - 1 ? 0 : clamp((y - leaveAt) / (FADE * vh));
        const shown = fadeIn * (1 - fadeOut);
        el.style.opacity = String(shown);
        // Taller than the window: scrolled through once it's in.
        el.style.transform = `translateY(${-Math.min(through, Math.max(0, y - at))}px)`;
        // Only the scene that shows can be pressed or tabbed to.
        const live = shown > 0.5;
        el.style.pointerEvents = live ? "" : "none";
        el.inert = !live;
        if (own) {
          const p = clamp((y - at - through) / own);
          listeners.current[i].forEach((listener) => listener(p));
        }
      });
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
  }, [reduced, plan]);

  const contexts = useMemo(
    () =>
      scenes.map((_, i) => ({
        subscribe: (listener: Listener) => {
          listeners.current[i].add(listener);
          return () => listeners.current[i].delete(listener);
        },
      })),
    [scenes]
  );
  const setLayer = useCallback(
    (i: number) => (el: HTMLDivElement | null) => {
      layers.current[i] = el;
    },
    []
  );
  const setCue = useCallback(
    (i: number) => (el: HTMLDivElement | null) => {
      cues.current[i] = el;
    },
    []
  );

  // Reduced motion: one after the other.
  if (reduced) {
    return (
      <>
        {scenes.map((scene, i) => (
          <div key={i}>{scene.node}</div>
        ))}
      </>
    );
  }

  return (
    <div ref={wrap} className="relative">
      {scenes.map((scene, i) =>
        scene.cue ? (
          <div
            key={`cue-${i}`}
            ref={setCue(i)}
            aria-hidden
            {...{ [`data-${scene.cue}-cue`]: "" }}
            className="pointer-events-none absolute inset-x-0"
          />
        ) : null
      )}
      <div className="sticky top-0 h-svh overflow-hidden">
        {scenes.map((scene, i) => (
          <div
            key={i}
            ref={setLayer(i)}
            className="absolute inset-x-0 top-0 min-h-svh"
            style={{ opacity: i === 0 ? 1 : 0 }}
          >
            <SceneProgress.Provider value={scene.length ? contexts[i] : null}>
              {scene.node}
            </SceneProgress.Provider>
          </div>
        ))}
      </div>
    </div>
  );
}

/** The scene chain's progress feed for this scene (its own motion), or
 * null outside a chain. */
export function useSceneChain() {
  return useContext(SceneProgress);
}
