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
  DEFAULT_TRANSITION,
  sceneTextPosition,
  type SceneTransition,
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
  /** Force reduced motion on (it is also on when the system asks for it). */
  reducedMotion?: boolean;
  /** Use this transition for every change instead of each scene's own. */
  transitionOverride?: SceneTransition;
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
 * that always drift, scene changes that dissolve or dip and never hard-cut,
 * one scrim that blends between scenes, and photos decoded before they're
 * needed. Fills its positioned parent.
 */
export function SceneStage({
  story,
  index,
  textPosition,
  reducedMotion: forceReduced = false,
  transitionOverride,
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
  const nextId = useRef(0);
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

  // A new scene was asked for: finish any running transition, wait until the
  // incoming photo is decoded, then start the transition.
  useEffect(() => {
    finishTransition();
    if (index === displayed.current) return;
    const media = getMedia(story, story.scenes[index].mediaId);
    let cancelled = false;
    preloadPhoto(media).then(() => {
      if (cancelled) return;
      const from = displayed.current;
      const forward = index > from;
      // Going back reverses the cut you came through.
      const kind =
        transitionOverride ??
        story.scenes[forward ? index : from].settings.transition ??
        DEFAULT_TRANSITION;
      const next: ActiveTransition = {
        id: ++nextId.current,
        from,
        to: index,
        timing: transitionTiming(kind, reduced),
      };
      displayed.current = index;
      activeRef.current = next;
      setLayers([from, index]);
      setActive(next);
    });
    return () => {
      cancelled = true;
    };
  }, [index, story, transitionOverride, reduced, finishTransition]);

  // Run the transition once both layers are in the DOM, before paint.
  useLayoutEffect(() => {
    if (!active) return;
    const { id, from, to, timing } = active;
    const incoming = layerEls.current.get(to);
    const outgoing = layerEls.current.get(from);
    const easing = MOTION.ease.inOut;
    const running: Animation[] = [];
    if (timing.outMs > 0 && outgoing) {
      running.push(
        outgoing.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: timing.outMs,
          easing,
          fill: "forwards",
        })
      );
    }
    if (incoming) {
      running.push(
        incoming.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: timing.inMs,
          delay: timing.outMs + timing.holdMs,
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

  const scrimScene =
    story.scenes[active ? active.to : layers[layers.length - 1]];
  const scrim = sceneScrim(getMedia(story, scrimScene.mediaId), scrimScene);

  return (
    <div className="absolute inset-0 overflow-hidden bg-bg-sunken">
      {layers.map((i) => {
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
                      durationMs: slideDriftMs(scene, story.settings.pace),
                      scale: MOTION.slideDriftScale,
                    }
              }
            />
          </div>
        );
      })}
      <Scrim
        strength={scrim}
        position={textPosition ?? sceneTextPosition(story, scrimScene)}
        transitionMs={active?.timing.totalMs ?? 0}
      />
      {children}
    </div>
  );
}
