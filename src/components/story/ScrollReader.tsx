"use client";

import {
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { Scrim } from "@/components/scene/Scrim";
import { CloseIcon } from "@/components/ui/icons";
import { AutoPlayButton } from "./AutoPlayButton";
import { type Speed, SpeedButton } from "./SpeedButton";
import { SongInline, SoundtrackCard } from "./SoundtrackCard";
import { InlineText } from "./InlineText";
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
import { useScrollAutoPlay } from "@/hooks/useScrollAutoPlay";
import { useSoundtrack } from "@/hooks/useSoundtrack";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { focalPosition } from "@/lib/story/focal";
import { getCover, getMedia } from "@/lib/story/media";
import { breatherMs, MOTION } from "@/lib/story/motion";
import { preloadPhoto, scenePhotoProps } from "@/lib/story/preload";
import {
  desktopScrimShape,
  phoneScrimShape,
  sceneScrim,
} from "@/lib/story/scrim";
import {
  scrollBlockClasses,
  scrollColumnClasses,
} from "@/lib/story/text-layout";
import { countWords } from "@/lib/story/words";
import {
  autoPlays,
  sceneKind,
  sceneTextPosition,
  type Media,
  type Scene,
  type Screen,
  type Story,
} from "@/lib/story/types";

type Phase = "cover" | "soundtrack" | "reading";

/**
 * What fades, line by line, inside each paragraph, heading, section title
 * and song card: a box reaching 16px past it on every side (its padding
 * keeps the text exactly in place), so the fade's mask never cuts off the
 * text's shadow (a 12px blur). Its parent is a flow-root, so the negative
 * margins never merge with the parent's own.
 */
const BLEED = "-m-4 block p-4";
/** Until the scroll engine places it. */
const HIDDEN = { opacity: 0 };

/** A phone photo's edges, feathered: the top in the sliver above the
 * screen (seen only while it rises in), the bottom into its fill (below
 * the screen, but for the parallax). */
const FEATHER = {
  "--feather": `linear-gradient(to bottom, transparent, black calc(6 * var(--sh, 1svh)), black calc(100% - 4 * var(--sh, 1svh)), transparent)`,
} as React.CSSProperties;

/**
 * The photo layers' classes. Phones: the layer reaches the screen's bottom
 * with the toolbar collapsed (lvh; in a frame, its screen); the photo
 * (the rise) a sliver above it and past its bottom, its edges feathered;
 * the fill in the bottom part only, where the leaving photo's edge rises.
 * Desktop: the photo fills the screen, no fill. On the page, the screen
 * picks from the first frame (`desktop:`); in a frame, the frame's kind.
 */
const PHONE_LAYERS = {
  layer:
    "absolute inset-x-0 top-0 h-[calc(100*var(--sh,1lvh))] overflow-hidden",
  rise: "absolute inset-x-0 -top-[calc(6*var(--sh,1svh))] h-[calc(10*var(--sh,1svh)_+_100*var(--sh,1lvh))] [mask-image:var(--feather)] [-webkit-mask-image:var(--feather)]",
  fill: "absolute inset-x-0 bottom-0 h-[45%] overflow-hidden",
};
const DESKTOP_LAYERS = {
  layer: "absolute inset-0 overflow-hidden",
  rise: "absolute inset-0",
  fill: "hidden",
};
const PAGE_LAYERS = {
  layer: `${PHONE_LAYERS.layer} desktop:bottom-0 desktop:h-auto`,
  rise: `${PHONE_LAYERS.rise} desktop:top-0 desktop:h-full desktop:[mask-image:none] desktop:[-webkit-mask-image:none]`,
  fill: `${PHONE_LAYERS.fill} desktop:hidden`,
};

/** Scenes mounted around the one on top: one behind, two ahead. */
const BEHIND = 1;
const AHEAD = 2;

/**
 * The Scroll reader: an essay that unfolds as you scroll, its paragraphs
 * passing over full-screen photos that dissolve into each other
 * (DESIGN-SYSTEM.md → Story reader (Scroll)). Opens on the same title page as Slide, then a song page if the
 * story starts with one. Later sections open with their title over their
 * photo; later songs sit inline in the essay.
 */
export function ScrollReader({
  story,
  start,
  onExit,
  exitLabel = "Close preview",
  credit,
  sharePath,
  box,
}: {
  story: Story;
  /**
   * Begin at this page (an index into the story's sequence) instead of the
   * title page: the editor's Preview. The opening song page shows as
   * itself; any other page opens the essay scrolled to it.
   */
  start?: { scene: number };
  /**
   * Shows a close button (top left) that calls this, as Escape does (the
   * editor's Preview; the embed, for the page around it).
   */
  onExit?: () => void;
  /** The close button's spoken label (the embed: "Close"). */
  exitLabel?: string;
  /** "Made with Antenna" on the end card (the embed, on other sites). */
  credit?: boolean;
  /** The story's own address, on its own page while Live: the end card
   * offers Share. */
  sharePath?: string;
  /**
   * Inside a `DeviceFrame` (Choose Mode's preview, the editor's phone
   * frame): the reader scrolls a box of its own, not the window, and lays
   * itself out for this screen, whatever the window's width. Its fixed
   * layers pin to the frame (its transform holds them), and its heights
   * follow the frame's `--sh`.
   */
  box?: { screen: Screen };
}) {
  const reduced = usePrefersReducedMotion();
  const wide = useIsDesktop();
  const isDesktop = box ? box.screen === "desktop" : wide;
  const layers = box
    ? isDesktop
      ? DESKTOP_LAYERS
      : PHONE_LAYERS
    : PAGE_LAYERS;
  /** The box that scrolls, in a frame. */
  const scroller = useRef<HTMLDivElement>(null);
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
    rises: new Map(),
    drifts: new Map(),
    beats: new Map(),
    end: null,
    endShade: null,
    hint: null,
    scrimIn: null,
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
    container: box ? scroller : undefined,
  });

  /** The reader's auto-play speed, for the visit. */
  const [speed, setSpeed] = useState<Speed>(1);
  // Auto-play: the essay drifts up on its own unless the author turned it
  // off. Not in a box that's a preview on a page (Choose Mode), which stays
  // still. Reduced motion: it waits for play.
  const autoPlay = useScrollAutoPlay({
    enabled: phase === "reading" && autoPlays(story) && (!box || !!onExit),
    autoStart: !reduced,
    desktop: isDesktop,
    article,
    container: box ? scroller : undefined,
    onMove: refresh,
    speed,
  });

  // The page (or the box) only scrolls once reading begins.
  useEffect(() => {
    const root = box ? scroller.current : document.documentElement;
    if (!root) return;
    const scroll = box ? "auto" : "";
    root.style.overflowY = phase === "reading" ? scroll : "hidden";
    return () => {
      root.style.overflowY = scroll;
    };
  }, [phase, box]);

  // Keep keyboard and screen-reader focus with what's on screen: the
  // soundtrack page's first choice, then the essay. Not in a box that's a
  // preview on a page (Choose Mode: no close of its own), where focus
  // stays with the page's controls.
  const takesFocus = !box || !!onExit;
  useEffect(() => {
    if (!takesFocus) return;
    if (phase === "soundtrack") {
      overlay.current?.querySelector<HTMLElement>("a, button")?.focus();
    } else if (phase === "reading") {
      article.current?.focus({ preventScroll: true });
    }
  }, [phase, takesFocus]);

  const begin = useCallback(() => {
    (scroller.current ?? window).scrollTo(0, 0);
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
    if (section && scroller.current) {
      // In a box: the section's place in the essay (the article starts at
      // the box's top), unaffected by the frame's scale.
      scroller.current.scrollTo(0, section.offsetTop);
    } else if (section) {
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
    (scroller.current ?? window).scrollTo({
      top: 0,
      behavior: reduced ? "auto" : "smooth",
    });
  }, [reduced]);

  const font = BEAT_FONTS[story.settings.beatFont];
  const coverIsFirstPhoto = scenes[0]?.mediaId === story.coverMediaId;
  const coverMedia = getCover(story);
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
  /** The gradient's shape on this screen. */
  const shapeOf = (scene: Scene) => {
    const position = sceneTextPosition(story, scene);
    return isDesktop
      ? desktopScrimShape(position.desktop)
      : phoneScrimShape(position.phone);
  };
  const topScrim = scrimFor(topScene).strength;

  // New scene layers mount as the reader moves, and a scene's darkening
  // can change while the page is still (the editor's preview): place them
  // before paint.
  const scrimsKey = `${isDesktop}:${scenes.map(scrimKey).join("|")}`;
  useLayoutEffect(() => {
    refresh();
  }, [current, refresh, scrimsKey]);

  // Mount from the opaque floor (never unmount the photo that's covering
  // the background), at least one scene behind the top.
  const first = Math.max(0, Math.min(floor, current - BEHIND));
  const last = current + AHEAD;

  /** Register a beat with the band it fades within. The same function
   * every render, so React doesn't unregister and register every beat
   * again each time the reader re-renders. */
  const beatRef = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const beats = els.current.beats;
    beats.set(el, (onDesktop) => (onDesktop ? DESKTOP_BAND : PHONE_BAND));
    return () => {
      beats.delete(el);
    };
  }, []);

  return (
    <main
      className={`${font.variable} relative bg-bg-sunken ${box ? "h-full overflow-hidden" : ""}`}
      aria-roledescription="story"
      aria-label={story.title}
    >
      {/* The photos: pinned behind the text, dissolving with the scroll,
          each filling the screen (as in the editor) but for a sliver above
          it. On phones, the parallax (MOTION.scrollParallax) moves the
          photo in its layer: arriving, its top edge (feathered, in that
          sliver at rest) rises through the old photo; leaving, its bottom
          edge (feathered) rises off a soft fill, a tiny copy of it,
          stretched. The layer reaches 14svh below the screen: the fill
          under a collapsed toolbar (lvh ≈ 1.14 svh). */}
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
              className={layers.layer}
              style={{ opacity: i === 0 ? 1 : 0 }}
              // Its darkening, for the scroll engine to blend from.
              data-scrim-base={scrimFor(scene).strength.base}
              data-scrim-text={scrimFor(scene).strength.text}
              data-scrim-shape={shapeOf(scene)}
            >
              {layers !== DESKTOP_LAYERS && (
                <div className={layers.fill}>
                  <PhotoFill media={media} />
                </div>
              )}
              <div
                ref={(el) => {
                  if (!el) return;
                  els.current.rises.set(i, el);
                  return () => {
                    els.current.rises.delete(i);
                  };
                }}
                className={layers.rise}
                style={layers === DESKTOP_LAYERS ? undefined : FEATHER}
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
            </div>
          );
        })}
        {/* The scrim, fixed to the screen above every photo, so the darkening
            behind the text holds steady while photos slide and dissolve
            underneath (DESIGN-SYSTEM.md → Text over photos). When the next scene's
            darkening differs, its strength blends from the old one's as its
            photo dissolves in (the scroll engine sets `--scrim-base` and
            `--scrim-text`): one layer, so never a jump. */}
        {/* Hidden under the title page, which darkens for the title. */}
        <div
          className="absolute inset-0"
          style={{
            opacity: phase === "cover" ? 0 : 1,
            transition: `opacity ${MOTION.beatOutMs}ms ${MOTION.ease.inOut}`,
          }}
        >
          {/* Only while the text's place changes (desktop): the old
              gradient, fading out as the new one fades in. */}
          {crossfade &&
            prevScene &&
            shapeOf(prevScene) !== shapeOf(topScene) && (
              <div className="absolute inset-0">
                <Scrim
                  {...scrimFor(prevScene)}
                  live={{ base: "0", text: "var(--scrim-text-out, 0)" }}
                />
              </div>
            )}
          <div
            ref={(el) => {
              els.current.scrimIn = el;
            }}
            className="absolute inset-0"
          >
            <Scrim
              {...scrimFor(topScene)}
              live={{
                base: `var(--scrim-base, ${topScrim.base})`,
                text: `var(--scrim-text, ${topScrim.text})`,
              }}
            />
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

      {/* The essay, scrolling over the photos: the window scrolls it, or
          in a frame, a box of its own over the photos. */}
      <ScrollBox box={!!box} scroller={scroller}>
        <article
          ref={article}
          tabIndex={-1}
          aria-label={story.title}
          className="relative outline-none"
          aria-hidden={phase !== "reading"}
          // The essay fades in over the photo as reading begins (auto-play
          // places its first lines meanwhile).
          style={{
            visibility: phase === "reading" ? "visible" : "hidden",
            opacity: phase === "reading" ? 1 : 0,
            transition: `opacity ${MOTION.essayInMs}ms ${MOTION.ease.out}`,
          }}
        >
          <div className="flex h-[calc(85*var(--sh,1svh))] items-end justify-center pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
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

                // A scene with no text holds a while when auto-playing.
                data-breather={
                  kind === "scene" && !scene.beats.length
                    ? breatherMs(scene.settings.breather)
                    : undefined
                }
                // Phones break between scenes; desktop reads as one continuous essay.
                className={
                  i === 0
                    ? "pt-[calc(10*var(--sh,1svh))]"
                    : "pt-[calc(50*var(--sh,1svh))] desktop:pt-0"
                }
              >
                <div className={scrollColumnClasses(scenePosition)}>
                  <div className={scrollBlockClasses(scenePosition)}>
                    {kind === "section" && (
                      // A section opens with its title over its photo.
                      <div
                        data-auto="section"
                        // Desktop: room for the photo before a section, but
                        // not at the opening (the photo has had the hint's
                        // screen already).
                        className={`mb-6 flow-root text-shadow-beat ${i === 0 ? "" : "desktop:mt-[calc(70*var(--sh,1svh))]"}`}
                      >
                        <div ref={beatRef} className={BLEED} style={HIDDEN}>
                          {scene.settings.section?.label && (
                            <p className="mb-3 type-label text-ink-soft">
                              {scene.settings.section.label}
                            </p>
                          )}
                          <h2 className="type-display-cover text-ink desktop:type-display-cover-wide">
                            {scene.settings.section?.title}
                          </h2>
                        </div>
                      </div>
                    )}
                    {kind === "song" && scene.settings.song && (
                      <div data-auto="song" className="mb-6 flow-root">
                        <div ref={beatRef} className={BLEED} style={HIDDEN}>
                          <SongInline
                            storySlug={story.slug}
                            pageId={scene.id}
                            song={scene.settings.song}
                          />
                        </div>
                      </div>
                    )}
                    {scene.beats.map((beat, j) => (
                      <p
                        key={beat.id}
                        data-auto={
                          beat.settings.style === "heading"
                            ? "heading"
                            : "paragraph"
                        }
                        data-words={countWords(beat.text)}
                        className={`flow-root whitespace-pre-line text-ink text-shadow-beat ${
                          beat.settings.style === "heading"
                            ? // Desktop: room for the photo before a heading,
                              // but not when it opens the story (the photo
                              // has had the hint's screen already).
                              `mt-4 mb-6 type-display-section desktop:mb-8 desktop:type-display-section-wide ${
                                i === 0 && j === 0 && kind === "scene"
                                  ? ""
                                  : "desktop:mt-[calc(70*var(--sh,1svh))]"
                              }`
                            : `mb-6 ${font.family} type-essay desktop:type-essay-wide`
                        }`}
                      >
                        <span ref={beatRef} className={BLEED} style={HIDDEN}>
                          {/* A heading is Gloock: no italic or bold. */}
                          <InlineText
                            text={beat.text}
                            italic={
                              beat.settings.style !== "heading" && font.italic
                            }
                            bold={
                              beat.settings.style !== "heading" && font.bold
                            }
                          />
                        </span>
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
            className="flex min-h-[calc(100*var(--sh,1svh))] items-center justify-center px-6 pt-[calc(40*var(--sh,1svh))] pb-24"
          >
            <StoryEndContent
              story={story}
              actionLabel="Back to top"
              onAction={backToTop}
              credit={credit}
              sharePath={sharePath}
            />
          </section>
        </article>
      </ScrollBox>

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
      {autoPlay.enabled && autoPlay.state !== "ended" && (
        <div className="fixed inset-x-0 top-0 z-20">
          <SpeedButton speed={speed} onChange={setSpeed} />
          <AutoPlayButton
            playing={autoPlay.state === "playing" || autoPlay.state === "held"}
            visible
            onToggle={autoPlay.toggle}
          />
        </div>
      )}
      {onExit && (
        <button
          type="button"
          onClick={onExit}
          aria-label={exitLabel}
          className="fixed top-[calc(env(safe-area-inset-top)+1.5rem)] left-3 z-20 flex size-11 cursor-pointer items-center justify-center rounded-sm bg-bg/50 text-ink backdrop-blur-sm transition-colors hover:bg-bg/70 focus-visible:outline-2 focus-visible:outline-accent desktop:top-8 desktop:left-6"
        >
          <CloseIcon />
        </button>
      )}
    </main>
  );
}

/**
 * Behind a phone photo: a tiny copy of it, stretched and blurred, sized
 * as the whole layer (so it lines up with the photo) though only its
 * bottom part shows, where the parallax lifts the leaving photo's edge.
 * Lazy: never fetched where it's hidden (desktop).
 */
function PhotoFill({ media }: { media: Media }) {
  return (
    <div className="absolute inset-x-0 bottom-0 h-[calc(100*var(--sh,1lvh))]">
      <Image
        {...scenePhotoProps(media)}
        alt=""
        sizes="32px"
        loading="lazy"
        draggable={false}
        className="scale-110 object-cover blur-xl select-none"
        style={{ objectPosition: focalPosition(media.focal) }}
      />
    </div>
  );
}

/**
 * The essay's scroller: the window as it is, or in a frame a box of its
 * own (the frame's full screen, scrolling, its scrollbar hidden like a
 * phone's).
 */
function ScrollBox({
  box,
  scroller,
  children,
}: {
  box: boolean;
  scroller: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  if (!box) return children;
  return (
    <div
      ref={scroller}
      className="absolute inset-0 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {children}
    </div>
  );
}
