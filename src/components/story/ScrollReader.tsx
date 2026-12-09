"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { Scrim } from "@/components/scene/Scrim";
import { SoundtrackCard } from "./SoundtrackCard";
import { StoryCover } from "./StoryCover";
import { StoryEndContent } from "./StoryEnd";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import {
  DESKTOP_BAND,
  HALF_BAND,
  PHONE_BAND,
  useScrollScenes,
  type ScrollSceneEls,
} from "@/hooks/useScrollScenes";
import { useSoundtrack } from "@/hooks/useSoundtrack";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { focalPosition } from "@/lib/story/focal";
import { getMedia } from "@/lib/story/media";
import { preloadPhoto } from "@/lib/story/preload";
import { sceneScrim } from "@/lib/story/scrim";
import { scrollColumnClasses, textBlockClasses } from "@/lib/story/text-layout";
import { sceneTextPosition, type Scene, type Story } from "@/lib/story/types";

type Phase = "cover" | "soundtrack" | "reading";

/** Scenes mounted around the one on top: one behind, two ahead. */
const BEHIND = 1;
const AHEAD = 2;

const phoneImage = (scene: Scene) =>
  scene.settings.scroll?.phoneImage ?? "full";
const isHalf = (scene: Scene) => phoneImage(scene) === "half";

/**
 * The Scroll reader: an essay that unfolds as you scroll, its paragraphs
 * passing over full-screen photos that dissolve into each other (PRD →
 * Scroll). Opens on the same cover and soundtrack page as Slide.
 */
export function ScrollReader({ story }: { story: Story }) {
  const reduced = usePrefersReducedMotion();
  const isDesktop = useIsDesktop();
  const soundtrack = useSoundtrack(story);
  const [phase, setPhase] = useState<Phase>("cover");
  const [current, setCurrent] = useState(0);
  /** The highest fully opaque scene: layers from here up stay mounted. */
  const [floor, setFloor] = useState(0);
  const article = useRef<HTMLElement>(null);
  const overlay = useRef<HTMLDivElement>(null);

  // Elements the scroll engine reads and writes, collected by ref callbacks.
  const els = useRef<ScrollSceneEls>({
    sections: new Map(),
    photos: new Map(),
    drifts: new Map(),
    beats: new Map(),
    end: null,
    endShade: null,
    hint: null,
    scrimIn: null,
    scrimOut: null,
  });

  const onScene = useCallback(
    (index: number, opaque: number) => {
      setCurrent(index);
      setFloor(opaque);
      for (let k = 1; k <= AHEAD + 1; k++) {
        const scene = story.scenes[index + k];
        if (scene) preloadPhoto(getMedia(story, scene.mediaId));
      }
    },
    [story]
  );

  const refresh = useScrollScenes(els, {
    enabled: phase === "reading",
    reducedMotion: reduced,
    parallax: !isDesktop,
    desktop: isDesktop,
    onScene,
  });

  // New scene layers mount as the reader moves: place them before paint.
  useLayoutEffect(() => {
    refresh();
  }, [current, refresh]);

  // The page only scrolls once reading begins.
  useEffect(() => {
    const root = document.documentElement;
    root.style.overflow = phase === "reading" ? "" : "hidden";
    return () => {
      root.style.overflow = "";
    };
  }, [phase]);

  // Keep keyboard and screen-reader focus with what's on screen: the
  // soundtrack page's first choice, then the essay.
  useEffect(() => {
    if (phase === "soundtrack") {
      overlay.current?.querySelector<HTMLElement>("a, button")?.focus();
    } else if (phase === "reading") {
      article.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const begin = useCallback(() => {
    window.scrollTo(0, 0);
    setPhase("reading");
  }, []);

  const leaveCover = useCallback(() => {
    if (soundtrack.song) setPhase("soundtrack");
    else begin();
  }, [soundtrack.song, begin]);

  // Cover: Space or Enter begins. Reading uses the browser's own keys.
  useEffect(() => {
    if (phase !== "cover") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        leaveCover();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, leaveCover]);

  const backToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }, [reduced]);

  const font = BEAT_FONTS[story.settings.beatFont];
  const coverIsFirstPhoto = story.scenes[0].mediaId === story.coverMediaId;
  const coverMedia = getMedia(story, story.coverMediaId);
  const align = story.settings.textAlign;
  const topScene = story.scenes[current];
  const prevScene = current > 0 ? story.scenes[current - 1] : null;

  /** The darkening for a scene on this screen. */
  const scrimFor = (scene: Scene) => {
    const media = getMedia(story, scene.mediaId);
    const photoAtTop = !isDesktop && isHalf(scene);
    const adjust = Math.min(1, Math.max(0, scene.settings.scrimAdjust ?? 0));
    return {
      strength: photoAtTop
        ? {
            base: TOP_PHOTO_SCRIM.base,
            // The writer's "darken more" applies here too.
            text: Math.min(0.92, TOP_PHOTO_SCRIM.text + adjust),
          }
        : sceneScrim(media, scene),
      position: sceneTextPosition(story, scene),
      phoneShape: photoAtTop ? ("lower" as const) : undefined,
    };
  };
  const scrimKey = (scene: Scene) => JSON.stringify(scrimFor(scene));
  const crossfade =
    prevScene !== null && scrimKey(prevScene) !== scrimKey(topScene);
  /** Phone changes to or from a top photo (half screen) only dissolve. */
  const stillBefore = (i: number) =>
    !isDesktop &&
    i > 0 &&
    (phoneImage(story.scenes[i]) !== "full" ||
      phoneImage(story.scenes[i - 1]) !== "full");

  // Mount from the opaque floor (never unmount the photo that's covering
  // the background), at least one scene behind the top.
  const first = Math.max(0, Math.min(floor, current - BEHIND));
  const last = current + AHEAD;

  /** Register a beat with the band it fades within. */
  const beatRef = (scene: Scene) => (el: HTMLElement | null) => {
    if (!el) return;
    els.current.beats.set(el, (onDesktop) =>
      onDesktop ? DESKTOP_BAND : isHalf(scene) ? HALF_BAND : PHONE_BAND
    );
    return () => {
      els.current.beats.delete(el);
    };
  };

  return (
    <main
      className={`${font.variable} relative bg-bg-sunken`}
      aria-roledescription="story"
      aria-label={story.title}
    >
      {/* The photos: pinned behind the text, dissolving with the scroll.
          Full-screen layers reach 20svh past each edge so the parallax
          (15% of the viewport, MOTION.scrollParallax) never reveals an
          edge, even when a phone's toolbar collapses (lvh ≈ 1.14 svh). */}
      <div aria-hidden className="fixed inset-0 overflow-hidden bg-bg-sunken">
        {story.scenes.map((scene, i) => {
          if (i < first || i > last) return null;
          const media = getMedia(story, scene.mediaId);
          const half = isHalf(scene);
          return (
            <div
              key={scene.id}
              ref={(el) => {
                if (!el) return;
                els.current.photos.set(i, el);
                return () => {
                  els.current.photos.delete(i);
                };
              }}
              className={`absolute overflow-hidden ${half ? "inset-x-0 top-0 h-[55svh] md:-inset-y-[20svh] md:h-auto" : "inset-x-0 -inset-y-[20svh]"}`}
              style={{ opacity: i === 0 ? 1 : 0 }}
            >
              <div
                ref={(el) => {
                  if (!el) return;
                  els.current.drifts.set(i, el);
                  return () => {
                    els.current.drifts.delete(i);
                  };
                }}
                className="absolute inset-0"
                style={{ transformOrigin: focalPosition(media.focal) }}
              >
                <ScenePhoto media={media} drift={{ kind: "none" }} />
              </div>
              {half && (
                // Half screen: the photo band fades into the page below.
                <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-b from-transparent to-bg-sunken md:hidden" />
              )}
            </div>
          );
        })}
        {/* The scrim, fixed to the screen above every photo, so the darkening
            behind the text holds steady while photos slide and dissolve
            underneath (PRD → Text over images). When the next scene's
            darkening differs in shape or strength, it fades in with its
            photo over the old one, which holds at full until it's covered:
            never lighter mid-change, never a jump. */}
        {crossfade && prevScene && (
          <div
            ref={(el) => {
              els.current.scrimOut = el;
            }}
            className="absolute inset-0"
          >
            <Scrim {...scrimFor(prevScene)} />
          </div>
        )}
        <div
          ref={(el) => {
            els.current.scrimIn = el;
          }}
          data-scene={current}
          data-crossfade={crossfade ? "1" : undefined}
          className="absolute inset-0"
        >
          <Scrim {...scrimFor(topScene)} />
        </div>
        {/* Darkens the last photo as the closing card arrives. */}
        <div
          ref={(el) => {
            els.current.endShade = el;
          }}
          className="absolute inset-0 bg-scrim"
          style={{ opacity: 0 }}
        />
      </div>

      {/* The essay, scrolling over the photos. */}
      <article
        ref={article}
        tabIndex={-1}
        aria-label={story.title}
        className="relative outline-none"
        aria-hidden={phase !== "reading"}
        style={{ visibility: phase === "reading" ? "visible" : "hidden" }}
      >
        <div className="flex h-[85svh] items-end justify-center pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
          <p
            ref={(el) => {
              els.current.hint = el;
            }}
            className="type-label text-ink text-shadow-beat"
          >
            Scroll
          </p>
        </div>
        {story.scenes.map((scene, i) => {
          const scenePosition = sceneTextPosition(story, scene);
          return (
            <section
              key={scene.id}
              ref={(el) => {
                if (!el) return;
                els.current.sections.set(i, el);
                return () => {
                  els.current.sections.delete(i);
                };
              }}
              // A photo at the top of a phone screen doesn't slide.
              data-still={stillBefore(i) ? "1" : undefined}

              // Phones break between scenes; desktop reads as one continuous essay.
              className={i === 0 ? "pt-[10svh]" : "pt-[50svh] md:pt-0"}
            >
              <div className={scrollColumnClasses(scenePosition)}>
                <div className={textBlockClasses(scenePosition, align)}>
                  {scene.beats.map((beat) => (
                    <p
                      key={beat.id}
                      ref={beatRef(scene)}
                      className={`whitespace-pre-line text-ink text-shadow-beat ${
                        beat.settings.style === "heading"
                          ? "mt-4 mb-6 type-display-section md:mt-[70svh] md:mb-8 md:type-display-section-wide"
                          : `mb-6 ${font.family} type-essay md:type-essay-wide`
                      }`}
                      style={{ opacity: 0 }}
                    >
                      {beat.text}
                    </p>
                  ))}
                </div>
              </div>
            </section>
          );
        })}
        <section
          ref={(el) => {
            els.current.end = el;
          }}
          className="flex min-h-svh items-center justify-center px-6 pt-[40svh] pb-24"
        >
          <StoryEndContent
            story={story}
            actionLabel="Back to top"
            onAction={backToTop}
          />
        </section>
      </article>

      {/* Cover and soundtrack page, over the first photo. They fade out
          when reading begins. */}
      {
        <div
          ref={overlay}
          // Once reading begins the overlay is gone for everyone: no pointer,
          // keyboard or screen-reader access to the faded cover.
          aria-hidden={phase === "reading"}
          inert={phase === "reading"}
          className={`fixed inset-0 ${phase === "reading" ? "pointer-events-none" : ""}`}
        >
          <StoryCover
            story={story}
            visible={phase === "cover"}
            coverMedia={coverIsFirstPhoto ? undefined : coverMedia}
            reducedMotion={reduced}
          />
          {phase === "cover" && (
            <button
              type="button"
              aria-label="Begin"
              onClick={leaveCover}
              className="absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
            />
          )}
          {soundtrack.song && (
            <SoundtrackCard
              song={soundtrack.song}
              visible={phase === "soundtrack"}
              ready={soundtrack.ready}
              preferred={soundtrack.preferred}
              onPutItOn={soundtrack.putItOn}
              onChangeApp={soundtrack.changeApp}
              onBegin={begin}
            />
          )}
        </div>
      }
    </main>
  );
}

/**
 * Half-screen scenes put the photo at the top and the text in the lower half,
 * over the page. So no dim over the photo, and the text darkening only in the
 * lower half (plus any "darken more" the writer set).
 */
const TOP_PHOTO_SCRIM = { base: 0, text: 0.55 };
