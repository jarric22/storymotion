"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { ScenePhoto } from "./ScenePhoto";
import { Scrim } from "./Scrim";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { getMedia } from "@/lib/story/media";
import {
  MOTION,
  slideDriftMs,
  transitionTiming,
  type TransitionTiming,
} from "@/lib/story/motion";
import { preloadPhoto } from "@/lib/story/preload";
import { sceneScrim } from "@/lib/story/scrim";
import {
  scenePace,
  sceneTextPosition,
  type Story,
  type TextPosition,
} from "@/lib/story/types";

/** How many scenes ahead (and one behind) to have loaded and decoded. */
const PRELOAD_AHEAD = 2;

export interface SceneStageHandle {
  /** Jump to the end of a running transition. A tap during a dissolve calls this. */
  finishTransition(): void;
  isTransitioning(): boolean;
}

interface SceneStageProps {
  story: Story;
  /** The scene to show. Changing it runs that scene's transition. */
  index: number;
  /**
   * Where the text sits, which shapes the scrim. Defaults to each scene's
   * own position (its override, else the story's).
   */
  textPosition?: TextPosition;
  /**
   * Hide the scenes' darkening (fading in and out), e.g. under a title page
   * that draws its own for the title.
   */
  hideScrim?: boolean;
  /** Force reduced motion on (it is also on when the system asks for it). */
  reducedMotion?: boolean;
  /** The new scene's first beat should start now (60% into the dissolve). */
  onFirstBeat?: (index: number) => void;
  /** The transition into this scene has finished. */
  onSettled?: (index: number) => void;
  /** Story text and controls, drawn above the photos and scrim. */
  children?: ReactNode;
  ref?: Ref<SceneStageHandle>;
}

interface ActiveTransition {
  id: number;
  from: number;
  to: number;
  timing: TransitionTiming;
}

/**
 * The shared scene engine for Slide (and the photo layer of Scroll): photos
 * that always drift, scene changes that dissolve and never hard-cut,
 * one scrim that blends between scenes, and photos decoded before they're
 * needed. Fills its positioned parent.
 */
export function SceneStage({
  story,
  index,
  textPosition,
  hideScrim = false,
  reducedMotion: forceReduced = false,
  onFirstBeat,
  onSettled,
  children,
  ref,
}: SceneStageProps) {
  const systemReduced = usePrefersReducedMotion();
  const reduced = forceReduced || systemReduced;

  /** Scene indexes rendered, bottom to top: one, or two during a transition. */
  const [layers, setLayers] = useState<number[]>([index]);
  const [active, setActive] = useState<ActiveTransition | null>(null);

  const layerEls = useRef(new Map<number, HTMLDivElement>());
  const animations = useRef<Animation[]>([]);
  const activeRef = useRef<ActiveTransition | null>(null);
  /** The scene on top once any running transition ends. */
  const displayed = useRef(index);
  /**
   * The scene whose photo layer is on top. Usually the displayed scene, but
   * moving to a page with the same photo keeps the layer (and its drift).
   */
  const owner = useRef(index);
  /** The scene shown, for its darkening (it can share another's photo). */
  const [current, setCurrent] = useState(index);
  const nextId = useRef(0);
  /**
   * The scene at a remembered position, which pages removed in the editor
   * meanwhile may have left past the end: then the last one.
   */
  const sceneAt = (i: number) =>
    story.scenes[Math.min(i, story.scenes.length - 1)];
  const beatTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const beatPending = useRef<number | null>(null);

  const callbacks = useRef({ onFirstBeat, onSettled });
  useEffect(() => {
    callbacks.current = { onFirstBeat, onSettled };
  });

  const fireFirstBeat = useCallback(() => {
    clearTimeout(beatTimer.current);
    const pending = beatPending.current;
    beatPending.current = null;
    if (pending !== null) callbacks.current.onFirstBeat?.(pending);
  }, []);

  const settle = useCallback(
    (id: number) => {
      const current = activeRef.current;
      if (!current || current.id !== id) return;
      activeRef.current = null;
      fireFirstBeat();
      animations.current = [];
      setActive(null);
      setLayers([current.to]);
      callbacks.current.onSettled?.(current.to);
    },
    [fireFirstBeat]
  );

  const finishTransition = useCallback(() => {
    const current = activeRef.current;
    if (!current) return;
    for (const animation of animations.current) animation.finish();
    settle(current.id);
  }, [settle]);

  useImperativeHandle(
    ref,
    () => ({
      finishTransition,
      isTransitioning: () => activeRef.current !== null,
    }),
    [finishTransition]
  );

  // The latest story, for the effect below without it re-running on every
  // edit: the editor hands a new story each keystroke, and re-running it
  // would cut short a dissolve in progress. Only `index` starts one.
  const latestStory = useRef(story);
  useLayoutEffect(() => {
    latestStory.current = story;
  });

  // A new scene was asked for: finish any running transition, wait until the
  // incoming photo is decoded, then start the transition.
  useEffect(() => {
    finishTransition();
    if (index === displayed.current) return;
    const story = latestStory.current;
    const media = getMedia(story, story.scenes[index].mediaId);
    // The same photo: no transition at all. The photo stays (still drifting)
    // and the new scene's text can come straight in.
    const shownScene =
      story.scenes[Math.min(owner.current, story.scenes.length - 1)];
    if (shownScene.mediaId === media.id) {
      displayed.current = index;
      setCurrent(index);
      callbacks.current.onFirstBeat?.(index);
      callbacks.current.onSettled?.(index);
      return;
    }
    let cancelled = false;
    preloadPhoto(media).then(() => {
      if (cancelled) return;
      const from = owner.current;
      const next: ActiveTransition = {
        id: ++nextId.current,
        from,
        to: index,
        timing: transitionTiming(reduced),
      };
      displayed.current = index;
      owner.current = index;
      activeRef.current = next;
      setLayers([from, index]);
      setCurrent(index);
      setActive(next);
    });
    return () => {
      cancelled = true;
    };
  }, [index, reduced, finishTransition]);

  // Run the transition once both layers are in the DOM, before paint.
  useLayoutEffect(() => {
    if (!active) return;
    const { id, to, timing } = active;
    const incoming = layerEls.current.get(to);
    const easing = MOTION.ease.inOut;
    const running: Animation[] = [];
    // The new photo dissolves in over the old, which keeps drifting.
    if (incoming) {
      running.push(
        incoming.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: timing.inMs,
          easing,
          fill: "backwards",
        })
      );
    }
    animations.current = running;
    beatPending.current = to;
    beatTimer.current = setTimeout(fireFirstBeat, timing.firstBeatMs);
    Promise.all(running.map((a) => a.finished))
      .then(() => settle(id))
      .catch(() => {
        // Cancelled by unmount; nothing to settle.
      });
  }, [active, fireFirstBeat, settle]);

  // Keep the next scenes (and the one before) decoded and ready.
  useEffect(() => {
    for (let k = -1; k <= PRELOAD_AHEAD; k++) {
      const scene = story.scenes[index + k];
      if (scene) preloadPhoto(getMedia(story, scene.mediaId));
    }
  }, [index, story]);

  // Stop timers and animations when the stage goes away.
  useEffect(() => {
    const running = animations;
    return () => {
      clearTimeout(beatTimer.current);
      for (const animation of running.current) animation.cancel();
    };
  }, []);

  const scrimScene = sceneAt(active ? active.to : current);
  // Each scene once, even if two remembered positions now point at one.
  const shown = [
    ...new Set(layers.map((i) => Math.min(i, story.scenes.length - 1))),
  ];
  const scrim = sceneScrim(getMedia(story, scrimScene.mediaId), scrimScene);

  return (
    <div className="absolute inset-0 overflow-hidden bg-bg-sunken">
      {shown.map((i) => {
        const scene = story.scenes[i];
        return (
          <div
            key={scene.id}
            ref={(el) => {
              if (el) layerEls.current.set(i, el);
              else layerEls.current.delete(i);
            }}
            className="absolute inset-0"
          >
            <ScenePhoto
              media={getMedia(story, scene.mediaId)}
              drift={
                reduced
                  ? { kind: "none" }
                  : {
                      kind: "time",
                      durationMs: slideDriftMs(scene, scenePace(story, scene)),
                      scale: MOTION.slideDriftScale,
                    }
              }
            />
          </div>
        );
      })}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          opacity: hideScrim ? 0 : 1,
          transition: `opacity ${MOTION.beatOutMs}ms ${MOTION.ease.inOut}`,
        }}
      >
        <Scrim
          strength={scrim}
          position={textPosition ?? sceneTextPosition(story, scrimScene)}
          // Across a dissolve the darkening blends with it; between pages
          // on one photo it eases over a beat change.
          transitionMs={active?.timing.inMs ?? MOTION.beatOutMs}
        />
      </div>
      {children}
    </div>
  );
}
