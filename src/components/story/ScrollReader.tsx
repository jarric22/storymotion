"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { Scrim } from "@/components/scene/Scrim";
import { SoundtrackCard } from "./SoundtrackCard";
import { StoryCover } from "./StoryCover";
import { StoryEndContent } from "./StoryEnd";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import {
  DESKTOP_BAND,
  FIT_BAND,
  HALF_BAND,
  PHONE_BAND,
  useScrollScenes,
  type ScrollSceneEls,
} from "@/hooks/useScrollScenes";
import { useSoundtrack } from "@/hooks/useSoundtrack";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { focalPosition } from "@/lib/story/focal";
import { getMedia, mediaUrl } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import { preloadPhoto } from "@/lib/story/preload";
import { sceneScrim } from "@/lib/story/scrim";
import { scrollColumnClasses, textBlockClasses } from "@/lib/story/text-layout";
import {
  sceneTextPosition,
  type Media,
  type Scene,
  type Story,
} from "@/lib/story/types";

type Phase = "cover" | "soundtrack" | "reading";

/** Scenes mounted around the one on top: one behind, two ahead. */
const BEHIND = 1;
const AHEAD = 2;

const phoneImage = (scene: Scene) =>
  scene.settings.scroll?.phoneImage ?? "full";
const isHalf = (scene: Scene) => phoneImage(scene) === "half";

const desktop = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(min-width: 768px)").matches;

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

  // Elements the scroll engine reads and writes, collected by ref callbacks.
  const els = useRef<ScrollSceneEls>({
    sections: new Map(),
    photos: new Map(),
    drifts: new Map(),
    beats: new Map(),
    end: null,
    endShade: null,
    hint: null,
  });

  const onScene = useCallback(
    (index: number) => {
      setCurrent(index);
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
  const align = story.settings.textAlign;
  const topScene = story.scenes[current];
  const topMedia = getMedia(story, topScene.mediaId);
  const topPhotoAtTop = phoneImage(topScene) !== "full";
  /** Phone changes to or from a top photo (half or fit) only dissolve. */
  const stillBefore = (i: number) =>
    !isDesktop &&
    i > 0 &&
    (phoneImage(story.scenes[i]) !== "full" ||
      phoneImage(story.scenes[i - 1]) !== "full");

  /** Phone transitions to or from a fit scene happen in a longer gap. */
  const gapBefore = (i: number) =>
    !isDesktop &&
    i > 0 &&
    (phoneImage(story.scenes[i]) === "fit" ||
      phoneImage(story.scenes[i - 1]) === "fit");
  const first = Math.max(0, current - BEHIND);
  const last = current + AHEAD;

  /** Register a beat (or caption) with the band it fades within. */
  const beatRef = (scene: Scene) => (el: HTMLElement | null) => {
    if (!el) return;
    els.current.beats.set(el, () =>
      desktop()
        ? DESKTOP_BAND
        : phoneImage(scene) === "fit"
          ? fitBand(getMedia(story, scene.mediaId))
          : phoneImage(scene) === "half"
            ? HALF_BAND
            : PHONE_BAND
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
          Full-screen layers reach 15svh past each edge so the parallax
          (MOTION.scrollParallax) never reveals an edge. */}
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
              className={`absolute overflow-hidden ${half ? "inset-x-0 top-0 h-[55svh] md:-inset-y-[15svh] md:h-auto" : "inset-x-0 -inset-y-[15svh]"}`}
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
                {phoneImage(scene) === "fit" ? (
                  <FitPhoto media={media} />
                ) : (
                  <ScenePhoto media={media} drift={{ kind: "none" }} />
                )}
              </div>
              {half && (
                // Half screen: the photo band fades into the page below.
                <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-b from-transparent to-bg-sunken md:hidden" />
              )}
            </div>
          );
        })}
        {/* One scrim for every scene, fixed to the screen: the photos slide
            and dissolve underneath while the darkening behind the text
            holds perfectly steady (PRD → Text over images). */}
        <Scrim
          strength={
            topPhotoAtTop && !isDesktop
              ? TOP_PHOTO_SCRIM
              : sceneScrim(topMedia, topScene)
          }
          position={sceneTextPosition(story, topScene)}
          phoneShape={topPhotoAtTop ? "lower" : undefined}
          transitionMs={MOTION.dissolveMs}
        />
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
        className="relative"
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
              // Fit scenes change photo in a longer gap between scenes, on phones.

              data-gap={gapBefore(i) ? "1" : undefined}
              // A photo at the top of a phone screen doesn't slide.
              data-still={stillBefore(i) ? "1" : undefined}

              // Phones break between scenes; desktop reads as one continuous essay.
              className={
                i === 0
                  ? "pt-[10svh]"
                  : gapBefore(i)
                    ? "pt-[60svh] md:pt-0"
                    : "pt-[50svh] md:pt-0"
              }
            >
              <div className={scrollColumnClasses(scenePosition)}>
                <div className={textBlockClasses(scenePosition, align)}>
                  {scene.beats.map((beat) => (
                    <p
                      key={beat.id}
                      ref={beatRef(scene)}
                      className={`text-ink text-shadow-beat ${
                        beat.settings.style === "heading"
                          ? "mt-4 mb-6 type-display-section md:mt-[80svh] md:mb-8 md:type-display-section-wide"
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
          className={`fixed inset-0 ${phase === "reading" ? "pointer-events-none" : ""}`}
        >
          <StoryCover
            story={story}
            visible={phase === "cover"}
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

/** How much of a fit photo's width shows on a phone (the rest crops). */
const FIT_WIDTH = 0.8;
/**
 * Half and fit scenes put the photo at the top and the text in the lower
 * half, over the photo's blur or the page. So no dim over the photo, and the
 * text darkening only in the lower half.
 */
const TOP_PHOTO_SCRIM = { base: 0, text: 0.55 };

/** The share of a fit photo, from the bottom, softened into its reflection. */
const FIT_FADE = 0.2;

/** Text on a fit scene starts just below its photo, whatever its shape. */
function fitBand(media: Media) {
  // The photo starts at the top edge; text may begin where its fade does.
  const photoHeight =
    (window.innerWidth / FIT_WIDTH) * (media.height / media.width);
  return {
    top: Math.min(
      0.75,
      (photoHeight * (1 - FIT_FADE / 2)) / window.innerHeight
    ),
    bottom: FIT_BAND.bottom,
  };
}

/**
 * Phone "fit" treatment for landscape photos that crop badly full screen:
 * the photo at the top showing most of its width (cropped around its focal
 * point), over a dark, blurred fill of itself. Desktop stays full-bleed.
 */
function FitPhoto({ media }: { media: Media }) {
  const scale = 1 / FIT_WIDTH;
  // Shift so the focal point stays as central as the edges allow.
  const left = Math.min(0, Math.max(1 - scale, 0.5 - media.focal.x * scale));
  /** The photo's height, in vw (it's `scale` screens wide). */
  const photoHeightVw = scale * 100 * (media.height / media.width);
  const frame = {
    left: `${(left * 100).toFixed(2)}%`,
    width: `${(scale * 100).toFixed(2)}%`,
    aspectRatio: `${media.width} / ${media.height}`,
  };
  return (
    <>
      <div className="absolute inset-0 hidden md:block">
        <ScenePhoto media={media} drift={{ kind: "none" }} />
      </div>
      <div className="absolute inset-0 overflow-hidden md:hidden">
        {/* Base: a tiny copy, blurred and softened, so the screen is never
            empty below the reflection. */}
        <Image
          src={mediaUrl(media.storagePath)}
          alt=""
          fill
          sizes="64px"
          quality={75}
          className="scale-125 object-cover blur-2xl brightness-[0.4] saturate-[1.2]"
        />
        {/* The reflection: the photo mirrored below itself like still water,
            softly blurred and darkened, strongest at the waterline and
            fading as it goes down. The mask is drawn before the flip, so
            it's strongest at the element's bottom. */}
        <div
          className="absolute blur-sm brightness-[0.45]"
          style={{
            ...frame,
            top: `calc(15svh + ${photoHeightVw.toFixed(2)}vw)`,
            transform: "scaleY(-1)",
            maskImage:
              "linear-gradient(to top, rgb(0 0 0 / 0.6), rgb(0 0 0 / 0.25) 40%, transparent 80%)",
            WebkitMaskImage:
              "linear-gradient(to top, rgb(0 0 0 / 0.6), rgb(0 0 0 / 0.25) 40%, transparent 80%)",
          }}
        >
          <ScenePhoto media={media} drift={{ kind: "none" }} />
        </div>
        {/* The photo itself at the top edge of the screen (the layer starts
            15svh above it for the parallax), its bottom edge softened into
            the waterline. */}
        <div
          className="absolute top-[15svh]"
          style={{
            ...frame,
            maskImage: `linear-gradient(to bottom, #000 ${100 - FIT_FADE * 100}%, transparent)`,
            WebkitMaskImage: `linear-gradient(to bottom, #000 ${100 - FIT_FADE * 100}%, transparent)`,
          }}
        >
          <ScenePhoto media={media} drift={{ kind: "none" }} />
        </div>
      </div>
    </>
  );
}
