"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  SceneStage,
  type SceneStageHandle,
} from "@/components/scene/SceneStage";
import { BeatOverlay } from "./BeatOverlay";
import { StoryCover } from "./StoryCover";
import { StoryEnd } from "./StoryEnd";
import { StoryProgress } from "./StoryProgress";
import { SoundtrackCard } from "./SoundtrackCard";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useStoredValue } from "@/hooks/useStoredValue";
import { useTyper } from "@/hooks/useTyper";
import type { MusicService } from "@/lib/music/links";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { getMedia } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import { sceneTextPosition, type Story } from "@/lib/story/types";

type Phase = "cover" | "soundtrack" | "reading" | "end";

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

/**
 * The Slide reader: a story as a sequence of beats over scene photos, moved
 * through Instagram-Stories style. Tap the right side to go forward (a tap
 * finishes typing first, and completes a dissolve), the left side to go
 * back. Opens on a cover and closes on an end card.
 */
export function SlideReader({ story }: { story: Story }) {
  const stage = useRef<SceneStageHandle>(null);
  const reduced = usePrefersReducedMotion();

  const [phase, setPhase] = useState<Phase>("cover");
  const [place, setPlace] = useState<Place>({ scene: 0, beat: 0 });
  const [shown, setShown] = useState<Shown>({
    scene: 0,
    beat: 0,
    visible: false,
    revisit: false,
  });

  /** The beat to show when the incoming scene's first-beat cue fires. */
  const incoming = useRef<{ beat: number; revisit: boolean } | null>(null);
  const swapTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const lastScene = story.scenes.length - 1;
  const scene = story.scenes[shown.scene];
  const beat = scene.beats[shown.beat];
  const pace = scene.settings.pace ?? story.settings.pace;
  const typing = pace === "typer" && !shown.revisit && shown.visible;
  const typer = useTyper(beat.text, beat.id, typing);

  const coverMedia = getMedia(story, story.coverMediaId);
  const coverIsFirstPhoto = story.scenes[0].mediaId === story.coverMediaId;

  // Song-scored: cover → soundtrack page → story. The reader puts the song
  // on in their own app, comes back, and begins. "Ready" lasts for this
  // visit; the service choice is kept across visits.
  const song =
    story.settings.scoring.kind === "song" ? story.settings.scoring : null;
  const [readyFlag, setReadyFlag] = useStoredValue(
    "session",
    `storymotion:song-ready:${story.slug}`
  );
  const [service, setService] = useStoredValue(
    "local",
    "storymotion:music-service"
  );
  const songReady = readyFlag === "1";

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

  /** Leave the cover: to the soundtrack page, or straight into the story. */
  const leaveCover = useCallback(() => {
    if (song) setPhase("soundtrack");
    else begin();
  }, [song, begin]);

  const forward = useCallback(() => {
    if (phase === "cover") return leaveCover();
    // The soundtrack page begins from its buttons; once the song is on,
    // a forward key or tap may begin too.
    if (phase === "soundtrack") return songReady ? begin() : undefined;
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
    leaveCover,
    songReady,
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
    if (phase === "cover") return leaveCover();
    if (phase === "soundtrack") return setPhase("cover");
    if (phase === "end") {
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
        { scene: prevScene, beat: story.scenes[prevScene].beats.length - 1 },
        true
      );
    } else {
      // Back from the very first line returns to the cover.
      clearTimeout(swapTimer.current);
      setShown((s) => ({ ...s, visible: false }));
      setPhase("cover");
    }
  }, [phase, leaveCover, place, story, swapBeat, changeScene]);

  const readAgain = useCallback(() => {
    clearTimeout(swapTimer.current);
    incoming.current = null;
    setShown({ scene: 0, beat: 0, visible: false, revisit: false });
    setPlace({ scene: 0, beat: 0 });
    setPhase("cover");
  }, []);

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
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [forward, back]);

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
        <BeatOverlay
          beatId={beat.id}
          text={beat.text}
          revealed={typing ? typer.revealed : undefined}
          visible={shown.visible && phase === "reading"}
          rise={pace === "fade" || shown.revisit}
          font={font}
          position={sceneTextPosition(story, scene)}
          align={story.settings.textAlign}
        />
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
        visible={phase === "reading"}
      />

      {/* Tap zones: left ~30% back, right ~70% forward. */}
      <button
        type="button"
        aria-label={phase === "cover" ? "Begin" : "Previous"}
        onClick={back}
        // The soundtrack page has its own buttons.
        hidden={phase === "soundtrack"}
        className="absolute inset-y-0 left-0 w-[30%] cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
      />
      <button
        type="button"
        aria-label={phase === "cover" ? "Begin" : "Next"}
        onClick={forward}
        // The soundtrack page has its own buttons.
        hidden={phase === "soundtrack"}
        className="absolute inset-y-0 right-0 w-[70%] cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
      />

      {song && (
        <SoundtrackCard
          song={song}
          visible={phase === "soundtrack"}
          ready={songReady}
          preferred={
            service === "apple" || service === "spotify" ? service : null
          }
          onPutItOn={(chosen: MusicService) => {
            setService(chosen);
            setReadyFlag("1");
          }}
          onChangeApp={() => setReadyFlag("0")}
          onBegin={begin}
        />
      )}

      <StoryEnd
        story={story}
        visible={phase === "end"}
        onReadAgain={readAgain}
      />
    </main>
  );
}
