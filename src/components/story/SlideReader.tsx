"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  SceneStage,
  type SceneStageHandle,
} from "@/components/scene/SceneStage";
import { CloseIcon } from "@/components/ui/icons";
import { AutoPlayButton } from "./AutoPlayButton";
import { BeatOverlay } from "./BeatOverlay";
import { SectionPage } from "./SectionPage";
import { StoryCover } from "./StoryCover";
import { StoryEnd } from "./StoryEnd";
import { type AutoPlayFill, StoryProgress } from "./StoryProgress";
import { SoundtrackCard } from "./SoundtrackCard";
import { plainText } from "@/lib/story/inline";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useNoOverscroll } from "@/hooks/useNoOverscroll";
import { useSoundtrack } from "@/hooks/useSoundtrack";
import { useTyper } from "@/hooks/useTyper";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { getCover } from "@/lib/story/media";
import { beatHoldMs, breatherMs, MOTION } from "@/lib/story/motion";
import {
  autoPlays,
  type Beat,
  sceneKind,
  scenePace,
  sceneTextPosition,
  type Story,
} from "@/lib/story/types";

type Phase = "cover" | "reading" | "end";

interface Place {
  scene: number;
  beat: number;
}

/** The beat on screen, which lags `place` while beats and scenes change. */
interface Shown extends Place {
  visible: boolean;
  /** Revisited by going back: shown whole, rising in, never re-typed. */
  revisit: boolean;
}

function subscribeVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

/**
 * The Slide reader: a story as a sequence of beats over scene photos, moved
 * through Instagram-Stories style. Tap the right side to go forward (a tap
 * finishes typing first, and completes a dissolve), the left side to go
 * back. Opens on a cover and closes on an end card. A story auto-plays
 * unless its author turned that off: each beat holds once it is fully shown
 * (typed out, or faded in and given time to read), then the next follows;
 * taps still work, and the reader can pause.
 */
export function SlideReader({
  story,
  start,
  onExit,
  exitLabel = "Close preview",
  credit,
  sharePath,
}: {
  story: Story;
  /**
   * Begin here instead of the title page (the editor's Preview): this page
   * and beat show straight away, with no title page or dissolve first.
   */
  start?: Place;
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
}) {
  useNoOverscroll();
  const stage = useRef<SceneStageHandle>(null);
  const reduced = usePrefersReducedMotion();

  const [phase, setPhase] = useState<Phase>(start ? "reading" : "cover");
  const [place, setPlace] = useState<Place>(start ?? { scene: 0, beat: 0 });
  const [shown, setShown] = useState<Shown>({
    scene: start?.scene ?? 0,
    beat: start?.beat ?? 0,
    visible: !!start,
    revisit: false,
  });

  /** The beat to show when the incoming scene's first-beat cue fires. */
  const incoming = useRef<{ beat: number; revisit: boolean } | null>(null);
  const swapTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const lastScene = story.scenes.length - 1;
  const scene = story.scenes[shown.scene];
  // Undefined in a breather: a scene whose photo holds with no text.
  const beat = scene.beats[shown.beat] as Beat | undefined;
  const pace = scenePace(story, scene);
  // A heading is a chapter card: it arrives whole, never typed out.
  const heading = beat?.settings.style === "heading";
  const typing =
    !!beat && !heading && pace === "typer" && !shown.revisit && shown.visible;
  const typer = useTyper(beat?.text ?? "", beat?.id ?? scene.id, typing);

  // Auto-play: the author allows it; the reader can pause for this visit.
  const canAutoPlay = autoPlays(story);
  const [paused, setPaused] = useState(false);
  /** The place where the reader last pressed play: its hold starts again,
   * and the bar glides down from full rather than snapping. */
  const [resumedOn, setResumedOn] = useState<string | null>(null);
  const hidden = useSyncExternalStore(
    subscribeVisibility,
    () => document.hidden,
    () => false
  );
  /** The scene whose photo has finished dissolving in (breathers wait). */
  const [settled, setSettled] = useState(start?.scene ?? 0);

  const coverMedia = getCover(story);
  const coverIsFirstPhoto = story.scenes[0].mediaId === story.coverMediaId;

  // Section and song pages sit in the sequence like scenes without beats.
  const kind = sceneKind(story.scenes[place.scene]);
  const shownKind = sceneKind(scene);
  const pageVisible =
    phase === "reading" && shown.visible && shown.scene === place.scene;
  // A song page: the reader puts it on in their own app, then carries on.
  const songPage = kind === "song" ? story.scenes[place.scene] : null;
  const soundtrack = useSoundtrack(story.slug, songPage?.id ?? null);
  // "Begin" for a song before any scene; "Continue" once the story's begun.
  const firstSong = story.scenes
    .slice(0, place.scene)
    .every((s) => sceneKind(s) !== "scene");

  useEffect(
    () => () => {
      clearTimeout(swapTimer.current);
    },
    []
  );

  /** Fade the current beat out, then bring `next` in on the same photo. */
  const swapBeat = useCallback((next: Place, revisit: boolean) => {
    clearTimeout(swapTimer.current);
    setShown((s) => ({ ...s, visible: false }));
    swapTimer.current = setTimeout(
      () => setShown({ ...next, visible: true, revisit }),
      MOTION.beatOutMs
    );
  }, []);

  /** Fade the beat out and change photo; the stage cues the beat back in. */
  const changeScene = useCallback((next: Place, revisit: boolean) => {
    clearTimeout(swapTimer.current);
    incoming.current = { beat: next.beat, revisit };
    setShown((s) => ({ ...s, visible: false }));
    setPlace(next);
  }, []);

  const begin = useCallback(() => {
    setPhase("reading");
    setPlace({ scene: 0, beat: 0 });
    clearTimeout(swapTimer.current);
    // Over the same photo the first line follows the title out; over a new
    // photo it arrives 60% into the cover's dissolve.
    const delay = coverIsFirstPhoto
      ? MOTION.beatOutMs
      : MOTION.dissolveMs * MOTION.firstBeatAt;
    swapTimer.current = setTimeout(
      () => setShown({ scene: 0, beat: 0, visible: true, revisit: false }),
      delay
    );
  }, [coverIsFirstPhoto]);

  const forward = useCallback(() => {
    if (phase === "cover") return begin();
    if (phase === "end") return;
    // A scene change in flight: a tap completes it instead of queueing.
    if (incoming.current || stage.current?.isTransitioning()) {
      stage.current?.finishTransition();
      return;
    }
    // The first tap during typing shows the whole line.
    if (
      typing &&
      !typer.done &&
      shown.scene === place.scene &&
      shown.beat === place.beat
    ) {
      typer.finish();
      return;
    }
    const beats = story.scenes[place.scene].beats.length;
    if (place.beat < beats - 1) {
      const next = { scene: place.scene, beat: place.beat + 1 };
      setPlace(next);
      swapBeat(next, false);
    } else if (place.scene < lastScene) {
      changeScene({ scene: place.scene + 1, beat: 0 }, false);
    } else {
      clearTimeout(swapTimer.current);
      setShown((s) => ({ ...s, visible: false }));
      setPhase("end");
    }
  }, [
    phase,
    begin,
    typing,
    typer,
    shown,
    place,
    story,
    lastScene,
    swapBeat,
    changeScene,
  ]);

  const back = useCallback(() => {
    if (phase === "cover") return begin();
    if (phase === "end") {
      // Rereading the last line: stay on it rather than auto-play straight
      // back to the end card.
      setPaused(true);
      setPhase("reading");
      swapBeat(place, true);
      return;
    }
    if (incoming.current || stage.current?.isTransitioning()) {
      stage.current?.finishTransition();
      return;
    }
    if (place.beat > 0) {
      const prev = { scene: place.scene, beat: place.beat - 1 };
      setPlace(prev);
      swapBeat(prev, true);
    } else if (place.scene > 0) {
      const prevScene = place.scene - 1;
      changeScene(
        {
          scene: prevScene,
          beat: Math.max(0, story.scenes[prevScene].beats.length - 1),
        },
        true
      );
    } else {
      // Back from the very first line returns to the cover.
      clearTimeout(swapTimer.current);
      setShown((s) => ({ ...s, visible: false }));
      setPhase("cover");
    }
  }, [phase, begin, place, story, swapBeat, changeScene]);

  const readAgain = useCallback(() => {
    clearTimeout(swapTimer.current);
    incoming.current = null;
    setShown({ scene: 0, beat: 0, visible: false, revisit: false });
    setPlace({ scene: 0, beat: 0 });
    setPhase("cover");
  }, []);

  // Auto-play: once the beat on screen is fully shown (typed out, or arrived
  // whole), hold, then go forward. Any tap, pause or hidden tab changes the
  // inputs, so the timer starts over from the new state.
  const forwardRef = useRef(forward);
  useEffect(() => {
    forwardRef.current = forward;
  });
  const onPlace = shown.scene === place.scene && shown.beat === place.beat;
  let holdMs: number | null = null;
  if (
    canAutoPlay &&
    !paused &&
    !hidden &&
    phase === "reading" &&
    // While a scene change is in flight the beat isn't on its place yet
    // (its first-beat cue sets it), so this waits for the new scene.
    onPlace
  ) {
    if (shownKind !== "scene") {
      // Section and song pages wait for the reader.
    } else if (!beat) {
      // A breather counts from its photo being in: after its dissolve, and
      // for the first scene, once reading has begun (not under the cover).
      if (settled === place.scene && shown.visible) {
        holdMs = breatherMs(scene.settings.breather);
      }
    } else if (shown.visible) {
      if (typing) {
        if (typer.done) holdMs = beatHoldMs(beat.text, "typed");
      } else {
        // Arrives whole and rises in (a heading, a line faded in, or one
        // seen before): hold once it has landed, long enough to read it.
        holdMs =
          MOTION.beatInMs +
          beatHoldMs(
            beat.text,
            heading ? "heading" : shown.revisit ? "revisit" : "faded"
          );
      }
    }
  }
  // The progress bar while auto-playing: a beat's share of its scene fills
  // half while it types (with the typing), the rest over its hold; a line
  // that arrives whole, or a breather, fills over its hold.
  let autoPlayFill: AutoPlayFill | undefined;
  const barScene = story.scenes[place.scene];
  if (canAutoPlay && sceneKind(barScene) === "scene") {
    const count = barScene.beats.length;
    const share = count ? 1 / count : 1;
    const start = count ? place.beat * share : 0;
    // How far into the beat's typed half: the typing so far (all of it once
    // typed out); nothing for a line that arrives whole, or while the scene
    // is still changing (the bar waits at the beat's start).
    const typed =
      onPlace && typing
        ? typer.done
          ? 1
          : typer.revealed / Math.max(1, plainText(beat?.text ?? "").length)
        : 0;
    // Paused (or the tab hidden): the line on screen counts as read, as
    // when tapping, so pausing never sends the bar back.
    const waiting = paused || hidden;
    autoPlayFill = {
      fill: waiting ? start + share : start + (share / 2) * typed,
      run:
        holdMs === null
          ? undefined
          : {
              to: start + share,
              ms: holdMs,
              key: `${place.scene}:${place.beat}:${shown.revisit}:${holdMs}`,
              shown:
                resumedOn === `${place.scene}:${place.beat}`
                  ? start + share
                  : undefined,
            },
    };
  }

  useEffect(() => {
    if (holdMs === null) return;
    const timer = setTimeout(() => forwardRef.current(), holdMs);
    return () => clearTimeout(timer);
  }, [holdMs, place.scene, place.beat, shown.revisit]);

  // Keyboard (desktop): → Space Enter forward, ← back, through beats and
  // scenes. Buttons and links handle their own keys.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const onButton =
        e.target instanceof Element && e.target.closest("button, a") !== null;
      if (
        e.key === "ArrowRight" ||
        ((e.key === " " || e.key === "Enter") && !onButton)
      ) {
        e.preventDefault();
        forward();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        back();
      } else if (e.key === "Escape" && onExit) {
        onExit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [forward, back, onExit]);

  const font = story.settings.beatFont;

  return (
    <main
      className={`${BEAT_FONTS[font].variable} fixed inset-0 touch-manipulation overflow-hidden bg-bg-sunken select-none`}
      aria-roledescription="story"
      aria-label={story.title}
    >
      <SceneStage
        ref={stage}
        story={story}
        index={place.scene}
        // The title page and section pages darken for their own titles.
        hideScrim={phase === "cover" || kind === "section"}
        onSettled={setSettled}
        onFirstBeat={(i) => {
          const next = incoming.current;
          if (!next) return;
          incoming.current = null;
          setShown({
            scene: i,
            beat: next.beat,
            visible: true,
            revisit: next.revisit,
          });
        }}
      >
        {beat && (
          <BeatOverlay
            beatId={beat.id}
            text={beat.text}
            // Typer pace: letter by letter whenever it's on screen, typing,
            // fading out or revisited (the typer shows it whole when idle),
            // so a beat never changes form or spacing. Headings arrive
            // whole.
            revealed={pace === "typer" && !heading ? typer.revealed : undefined}
            visible={shown.visible && phase === "reading"}
            rise={pace === "fade" || shown.revisit || heading}
            font={font}
            heading={heading}
            position={sceneTextPosition(story, scene)}
          />
        )}
        {story.scenes.map(
          (s, i) =>
            sceneKind(s) === "section" && (
              <SectionPage
                key={s.id}
                story={story}
                scene={s}
                visible={pageVisible && i === place.scene}
              />
            )
        )}
        <StoryCover
          story={story}
          visible={phase === "cover"}
          coverMedia={coverIsFirstPhoto ? undefined : coverMedia}
          reducedMotion={reduced}
        />
      </SceneStage>

      <StoryProgress
        story={story}
        scene={place.scene}
        beat={place.beat}
        // A song page is a page of its own, like the title page.
        visible={phase === "reading" && !songPage?.settings.song}
        autoPlay={autoPlayFill}
      />

      {/* Tap zones: left ~30% back, right ~70% forward. */}
      <button
        type="button"
        aria-label={phase === "cover" ? "Begin" : "Previous"}
        onClick={back}
        // A song page has its own buttons.
        hidden={!!songPage?.settings.song && phase === "reading"}
        className="absolute inset-y-0 left-0 w-[30%] cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
      />
      <button
        type="button"
        aria-label={phase === "cover" ? "Begin" : "Next"}
        onClick={forward}
        // A song page has its own buttons.
        hidden={!!songPage?.settings.song && phase === "reading"}
        className="absolute inset-y-0 right-0 w-[70%] cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
      />

      {onExit && (
        <button
          type="button"
          onClick={onExit}
          aria-label={exitLabel}
          // Above the song and end pages, which fill the screen after it.
          className="absolute top-[calc(env(safe-area-inset-top)+1.5rem)] left-3 z-20 flex size-11 cursor-pointer items-center justify-center rounded-sm bg-bg/50 text-ink backdrop-blur-sm transition-colors hover:bg-bg/70 focus-visible:outline-2 focus-visible:outline-accent desktop:top-8 desktop:left-6"
        >
          <CloseIcon />
        </button>
      )}

      {canAutoPlay && (
        <AutoPlayButton
          playing={!paused}
          visible={phase === "reading" && !songPage?.settings.song}
          onToggle={() => {
            if (paused) setResumedOn(`${place.scene}:${place.beat}`);
            setPaused(!paused);
          }}
        />
      )}

      {/* Every song page, so each fades out as the story moves on. */}
      {story.scenes.map((s, i) => {
        const song = sceneKind(s) === "song" ? s.settings.song : undefined;
        if (!song) return null;
        const current = i === place.scene;
        return (
          <SoundtrackCard
            key={s.id}
            song={song}
            visible={pageVisible && current}
            ready={current && soundtrack.ready}
            preferred={soundtrack.preferred}
            onPutItOn={soundtrack.putItOn}
            onChangeApp={soundtrack.changeApp}
            onBegin={forward}
            first={current ? firstSong : false}
          />
        );
      })}

      <StoryEnd
        story={story}
        visible={phase === "end"}
        onReadAgain={readAgain}
        credit={credit}
        sharePath={sharePath}
      />
    </main>
  );
}
