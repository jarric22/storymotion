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
   * as progress (`useSceneChain().onProgress`): a scene with its own
   * motion. */
  length?: number;
}

/** What a scene can hear from its chain, each replaying the latest value
 * to a new listener, and tell it. */
interface SceneLink {
  /** Progress through the scene's own motion (0 to 1). */
  onProgress: (listener: (progress: number) => void) => () => void;
  /** Whether the scene is the one showing. */
  onShown: (listener: (shown: boolean) => void) => () => void;
  /** The scene's own motion is (or isn't) running: when it isn't (a
   * still layout), the chain gives it no scrolling of its own. */
  setMoving: (moving: boolean) => void;
}

const SceneContext = createContext<SceneLink | null>(null);

/** This scene's link to its chain, or null outside one. */
export function useSceneChain() {
  return useContext(SceneContext);
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** A value a scene listens to: the latest kept, replayed to newcomers. */
function feed<T>(initial: T) {
  let value = initial;
  const listeners = new Set<(value: T) => void>();
  return {
    set(next: T) {
      if (next === value) return;
      value = next;
      listeners.forEach((listener) => listener(next));
    },
    listen(listener: (value: T) => void) {
      listeners.add(listener);
      listener(value);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/**
 * The landing page as a chain of scenes on one pinned stage
 * (DESIGN-SYSTEM.md → Landing → Scenes): each scene, once in, scrolls
 * through if it's taller than the window, holds, then crossfades with the
 * next in the same place, like changing channel. Driven by the scroll,
 * written straight to the elements a frame at a time. Only the scene that
 * shows can be pressed or tabbed to, and only its animations run.
 * Reduced motion, or no script: the scenes one after the other.
 */
export function SceneChain({ scenes }: { scenes: Scene[] }) {
  const reduced = usePrefersReducedMotion();
  const wrap = useRef<HTMLDivElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const cues = useRef<(HTMLDivElement | null)[]>([]);
  const feeds = useRef(
    scenes.map(() => ({ progress: feed(0), shown: feed(false) }))
  );
  /** Each scene's height, and the stage's (a window less its bars: steady
   * while a phone's toolbar comes and goes), in px. */
  const [size, setSize] = useState<{ heights: number[]; vh: number } | null>(
    null
  );
  /** Scenes whose own motion isn't running (a still layout). */
  const [still, setStill] = useState<boolean[]>(() => scenes.map(() => false));

  useLayoutEffect(() => {
    if (reduced) return;
    const measure = () => {
      const vh = stage.current?.clientHeight ?? window.innerHeight;
      const heights = layers.current.map((el) => el?.offsetHeight ?? 0);
      setSize((was) =>
        was && was.vh === vh && was.heights.every((h, i) => h === heights[i])
          ? was
          : { heights, vh }
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (stage.current) observer.observe(stage.current);
    for (const el of layers.current) if (el) observer.observe(el);
    return () => observer.disconnect();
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
      const own = still[i] ? 0 : (scene.length ?? 0) * vh;
      const step = { at, through, own };
      at += through + own + HOLD * vh + FADE * vh;
      return step;
    });
    const last = steps[steps.length - 1];
    const total = last.at + last.through + last.own + TAIL * vh;
    return { steps, total, vh };
  }, [size, scenes, still]);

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
      const y = -(wrap.current?.getBoundingClientRect().top ?? 0);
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
        // Only the scene that shows can be pressed or tabbed to, and only
        // its animations run (`data-scene-hidden` pauses the rest).
        const live = shown > 0.5;
        el.style.pointerEvents = live ? "auto" : "none";
        el.inert = !live;
        el.toggleAttribute("data-scene-hidden", shown === 0);
        feeds.current[i].shown.set(shown > 0);
        if (own) {
          feeds.current[i].progress.set(clamp((y - at - through) / own));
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

  const links = useMemo<SceneLink[]>(
    () =>
      scenes.map((_, i) => ({
        onProgress: (listener) => feeds.current[i].progress.listen(listener),
        onShown: (listener) => feeds.current[i].shown.listen(listener),
        setMoving: (moving) =>
          setStill((was) =>
            was[i] === !moving
              ? was
              : was.map((s, k) => (k === i ? !moving : s))
          ),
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
    <div ref={wrap} className="scene-chain relative">
      {/* No script: the scenes one after the other, all there. */}
      <noscript>
        <style>
          {
            ".scene-stage{position:static!important;height:auto!important;overflow:visible!important}.scene-layer{position:relative!important;opacity:1!important;pointer-events:auto!important}"
          }
        </style>
      </noscript>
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
      <div
        ref={stage}
        className="scene-stage sticky top-0 h-svh overflow-hidden"
      >
        {scenes.map((scene, i) => (
          <div
            key={i}
            ref={setLayer(i)}
            // Before the script runs, only the first can be pressed.
            className={`scene-layer absolute inset-x-0 top-0 min-h-svh ${i === 0 ? "" : "pointer-events-none"}`}
            style={{ opacity: i === 0 ? 1 : 0 }}
          >
            <SceneContext.Provider value={links[i]}>
              {scene.node}
            </SceneContext.Provider>
          </div>
        ))}
      </div>
    </div>
  );
}
