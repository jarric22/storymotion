"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { Scrim } from "@/components/scene/Scrim";
import { CloseIcon } from "@/components/ui/icons";
import { SongInline, SoundtrackCard } from "./SoundtrackCard";
import { OpenInAntennaChip } from "./OpenInAntenna";
import { StoryCover } from "./StoryCover";
import { StoryEndContent } from "./StoryEnd";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import {
  DESKTOP_BAND,
  PHONE_BAND,
  useScrollScenes,
  type ScrollSceneEls,
} from "@/hooks/useScrollScenes";
import { useSoundtrack } from "@/hooks/useSoundtrack";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { focalPosition } from "@/lib/story/focal";
import { getMedia } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import { preloadPhoto } from "@/lib/story/preload";
import { sceneScrim } from "@/lib/story/scrim";
import {
  scrollBlockClasses,
  scrollColumnClasses,
} from "@/lib/story/text-layout";
import {
  sceneKind,
  sceneTextPosition,
  type Scene,
  type Story,
} from "@/lib/story/types";

type Phase = "cover" | "soundtrack" | "reading";

/** Scenes mounted around the one on top: one behind, two ahead. */
const BEHIND = 1;
const AHEAD = 2;

/**
 * The Scroll reader: an essay that unfolds as you scroll, its paragraphs
 * passing over full-screen photos that dissolve into each other (PRD →
 * Scroll). Opens on the same title page as Slide, then a song page if the
 * story starts with one. Later sections open with their title over their
 * photo; later songs sit inline in the essay.
 */
export function ScrollReader({
  story,
  start,
  onExit,
  openUrl,
}: {
  story: Story;
  /**
   * Begin at this page (an index into the story's sequence) instead of the
   * title page: the editor's Preview. The opening song page shows as
   * itself; any other page opens the essay scrolled to it.
   */
  start?: { scene: number };
  /** Shows a close button (top left) that calls this (the editor's Preview). */
  onExit?: () => void;
  /**
   * The story on Antenna (the embed): an "Open in Antenna" link on the
   * title page and the end card.
   */
  openUrl?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const isDesktop = useIsDesktop();
  // A song page first in the sequence comes before the essay, as a page of
  // its own; the essay scrolls through everything after it.
  const openingSong =
    sceneKind(story.scenes[0]) === "song" && story.scenes[0].settings.song
      ? story.scenes[0]
      : null;
  const scenes = useMemo(
    () => (openingSong ? story.scenes.slice(1) : story.scenes),
    [story.scenes, openingSong]
  );
  const soundtrack = useSoundtrack(story.slug, openingSong?.id ?? null);
  const [phase, setPhase] = useState<Phase>(() =>
    !start
      ? "cover"
      : openingSong && start.scene === 0
        ? "soundtrack"
        : "reading"
  );
  // Preview: once the essay is laid out, scroll to the chosen scene.
  const startAt = start
    ? Math.max(0, start.scene - (openingSong ? 1 : 0))
    : null;
  const scrolledToStart = useRef(false);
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
        const scene = scenes[index + k];
        if (scene) preloadPhoto(getMedia(story, scene.mediaId));
      }
    },
    [story, scenes]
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
    if (openingSong) setPhase("soundtrack");
    else begin();
  }, [openingSong, begin]);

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

  useLayoutEffect(() => {
    if (startAt === null || phase !== "reading" || scrolledToStart.current) {
      return;
    }
    scrolledToStart.current = true;
    const section = els.current.sections.get(startAt);
    if (section) {
      window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY);
    }
  }, [startAt, phase]);

  // Preview: Escape closes it.
  useEffect(() => {
    if (!onExit) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onExit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  const backToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }, [reduced]);

  const font = BEAT_FONTS[story.settings.beatFont];
  const coverIsFirstPhoto = scenes[0]?.mediaId === story.coverMediaId;
  const coverMedia = getMedia(story, story.coverMediaId);
  const topScene = scenes[current];
  const prevScene = current > 0 ? scenes[current - 1] : null;

  /** The darkening for a scene on this screen. */
  const scrimFor = (scene: Scene) => {
    const media = getMedia(story, scene.mediaId);
    return {
      strength: sceneScrim(media, scene),
      position: sceneTextPosition(story, scene),
    };
  };
  const scrimKey = (scene: Scene) => JSON.stringify(scrimFor(scene));
  const crossfade =
    prevScene !== null && scrimKey(prevScene) !== scrimKey(topScene);

  // Mount from the opaque floor (never unmount the photo that's covering
  // the background), at least one scene behind the top.
  const first = Math.max(0, Math.min(floor, current - BEHIND));
  const last = current + AHEAD;

  /** Register a beat with the band it fades within. */
  const beatRef = (el: HTMLElement | null) => {
    if (!el) return;
    els.current.beats.set(el, (onDesktop) =>
      onDesktop ? DESKTOP_BAND : PHONE_BAND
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
        {scenes.map((scene, i) => {
          if (i < first || i > last) return null;
          const media = getMedia(story, scene.mediaId);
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
              className="absolute inset-x-0 -inset-y-[20svh] overflow-hidden"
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
            </div>
          );
        })}
        {/* The scrim, fixed to the screen above every photo, so the darkening
            behind the text holds steady while photos slide and dissolve
            underneath (PRD → Text over images). When the next scene's
            darkening differs in shape or strength, it fades in with its
            photo over the old one, which holds at full until it's covered:
            never lighter mid-change, never a jump. */}
        {/* Hidden under the title page, which darkens for the title. */}
        <div
          className="absolute inset-0"
          style={{
            opacity: phase === "cover" ? 0 : 1,
            transition: `opacity ${MOTION.beatOutMs}ms ${MOTION.ease.inOut}`,
          }}
        >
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
        {scenes.map((scene, i) => {
          const scenePosition = sceneTextPosition(story, scene);
          const kind = sceneKind(scene);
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

              // Phones break between scenes; desktop reads as one continuous essay.
              className={i === 0 ? "pt-[10svh]" : "pt-[50svh] desktop:pt-0"}
            >
              <div className={scrollColumnClasses(scenePosition)}>
                <div className={scrollBlockClasses(scenePosition)}>
                  {kind === "section" && (
                    // A section opens with its title over its photo.
                    <div
                      ref={beatRef}
                      // Desktop: room for the photo before a section, but
                      // not at the opening (the photo has had the hint's
                      // screen already).
                      className={`mb-6 text-shadow-beat ${i === 0 ? "" : "desktop:mt-[70svh]"}`}
                      style={{ opacity: 0 }}
                    >
                      {scene.settings.section?.label && (
                        <p className="mb-3 type-label text-ink-soft">
                          {scene.settings.section.label}
                        </p>
                      )}
                      <h2 className="type-display-cover text-ink desktop:type-display-cover-wide">
                        {scene.settings.section?.title}
                      </h2>
                    </div>
                  )}
                  {kind === "song" && scene.settings.song && (
                    <div ref={beatRef} className="mb-6" style={{ opacity: 0 }}>
                      <SongInline
                        storySlug={story.slug}
                        pageId={scene.id}
                        song={scene.settings.song}
                      />
                    </div>
                  )}
                  {scene.beats.map((beat, j) => (
                    <p
                      key={beat.id}
                      ref={beatRef}
                      className={`whitespace-pre-line text-ink text-shadow-beat ${
                        beat.settings.style === "heading"
                          ? // Desktop: room for the photo before a heading,
                            // but not when it opens the story (the photo
                            // has had the hint's screen already).
                            `mt-4 mb-6 type-display-section desktop:mb-8 desktop:type-display-section-wide ${
                              i === 0 && j === 0 && kind === "scene"
                                ? ""
                                : "desktop:mt-[70svh]"
                            }`
                          : `mb-6 ${font.family} type-essay desktop:type-essay-wide`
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
            openUrl={openUrl}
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
          {openUrl && phase === "cover" && <OpenInAntennaChip href={openUrl} />}
          {openingSong?.settings.song && (
            <SoundtrackCard
              song={openingSong.settings.song}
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
      {onExit && (
        <button
          type="button"
          onClick={onExit}
          aria-label="Close preview"
          className="fixed top-[calc(env(safe-area-inset-top)+1.5rem)] left-3 z-20 flex size-11 cursor-pointer items-center justify-center rounded-sm bg-bg/50 text-ink backdrop-blur-sm transition-colors hover:bg-bg/70 focus-visible:outline-2 focus-visible:outline-accent desktop:top-8 desktop:left-6"
        >
          <CloseIcon />
        </button>
      )}
    </main>
  );
}
